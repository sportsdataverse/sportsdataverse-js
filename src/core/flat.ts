import { toCamel } from "./espn.js";
import { applyTransform, redateDefaultSeasons } from "./transforms.js";
import type { WrapperDef } from "./types.js";

/**
 * Request resolver for the non-ESPN "flat API" wrappers (e.g. the MLB Stats
 * API). Mirrors the Python flat `_get` URL building:
 *
 *   - `url` = `host` + `path`, with simple `{token}` substitution from `params`
 *     (each token accepts the snake_case name OR a camelCase alias).
 *   - `query` = the remaining declared query params (defaults applied), with
 *     `undefined`/`null` dropped and the control key `parsed` excluded.
 *
 * Unlike the ESPN resolver there is no `{sport}`/`{league}` slug nesting and no
 * optional `[...]` segments — flat `path` templates are host-relative literals
 * with bare `{token}` path params. A `{token}` that resolves to nothing throws.
 */

/** Look a param up by its snake_case name OR a camelCase alias.
 *
 * Treats `""` the same as missing (blank UI inputs yield `""`) so a required
 * path token is never satisfied by an empty string and `cleanQuery` never emits
 * `param=` — keeping this in lockstep with the docs playground resolver. */
function lookup(params: Record<string, any>, name: string): any {
  if (params[name] !== undefined && params[name] !== null && params[name] !== "") {
    return params[name];
  }
  const camel = toCamel(name);
  if (camel !== name && params[camel] !== undefined && params[camel] !== null && params[camel] !== "") {
    return params[camel];
  }
  return undefined;
}

/** Resolve a single path token: explicit param -> declared `default`, then its `transform`. */
function resolvePathParam(
  def: WrapperDef,
  params: Record<string, any>,
  name: string
): any {
  const pp = (def.pathParams ?? []).find((p) => p.name === name);
  const v = lookup(params, name);
  return applyTransform(pp?.transform, v !== undefined && v !== null ? v : pp?.default, def, pp?.name);
}

/** Build the query map from the declared `queryParams` (+ defaults), dropping empties. */
function cleanQuery(
  def: WrapperDef,
  params: Record<string, any>
): Record<string, any> {
  const out: Record<string, any> = {};
  // sdv-py endpoint `fixed_params`: sent first, so a caller param of the same name wins.
  for (const [k, v] of Object.entries(def.fixedParams ?? {})) out[k] = lookup(params, k) ?? v;
  for (const qp of def.queryParams ?? []) {
    // sdv-py season_latest_with_data("") is "": an explicit empty season is sent as
    // `Season=` (the API's own every-season answer), never replaced by the default.
    if (qp.transform === "season_latest_with_data" && (params[qp.name] === "" || params[toCamel(qp.name)] === "")) {
      out[qp.queryKey] = "";
      continue;
    }
    const v = applyTransform(qp.transform, lookup(params, qp.name) ?? qp.default, def, qp.name);
    if (v !== undefined && v !== null && v !== "") out[qp.queryKey] = v;
  }
  redateDefaultSeasons(def, out);
  return out;
}

/**
 * Build the full request (absolute URL + query) for a flat wrapper without
 * fetching. Exported so the param resolution is unit-testable without network.
 *
 * @throws if a `{token}` in the path can't be resolved (no param, no default).
 */
export function resolveFlat(
  def: WrapperDef,
  params: Record<string, any> = {}
): { url: string; query: Record<string, any> } {
  const host = def.host;
  if (!host) {
    throw new Error(`${def.short}: flat wrapper missing host`);
  }
  // sdv-py `now_variant`: toggle param absent (py `is None`) -> the `/now` path.
  const useNow = def.nowVariant && def.nowToggle && lookup(params, def.nowToggle) === undefined;
  const path = (useNow ? def.nowVariant! : def.path).replace(/\{(\w+)\}/g, (_m, name: string) => {
    const v = resolvePathParam(def, params, name);
    if (v === undefined || v === null) {
      const pp = (def.pathParams ?? []).find((p) => p.name === name);
      if (pp?.required === false) return "";
      throw new Error(
        `${toCamel(def.publicName ?? `${def.api ?? "flat"}_${def.short}`)}: missing required path parameter "${name}"`
      );
    }
    return String(v);
  });
  return { url: `${host}${path}`, query: cleanQuery(def, params) };
}
