/** ESPN URL families, keyed to their host (see `HOSTS` in client.ts). */
export type EspnFamily = "site_v2" | "site_v2_alt" | "web_v3" | "core_v2" | "fitt_v3" | "cdn";

/** Which wrapper tables apply to a league (mirrors sdv-py's scope flags). */
export type Scope =
  | "universal"
  | "ncaa"
  | "football"
  | "mlb"
  | "golf"
  | "individual"
  | "mma"
  | "racing"
  | "tennis";

/**
 * A league's binding into the ESPN core: the ESPN `(sport, league)` slugs plus
 * the public `prefix` used in generated wrapper names (`espn_<prefix>_<name>`).
 * `leagueParam` leagues (soccer/cricket) accept a `league` call-param override.
 */
export interface LeagueConfig {
  prefix: string;
  sport: string;
  league: string;
  scopes: Scope[];
  leagueParam?: boolean;
  /**
   * Wrapper `short`s this league exposes, when sdv-py's leagues.yaml restricts it
   * (`endpoints:`): a league whose ESPN coverage is partial (lacrosse, golf) gets
   * only the listed in-scope wrappers. Absent means every in-scope wrapper.
   */
  endpoints?: string[];
  /**
   * League-specific v4 public shorts, keyed by wrapper `short`, where they
   * differ from the wrapper's own `publicShort` (sdv-py's curated renames and
   * collision-versioned names, e.g. `athlete_stats` -> `player_stats_v3`).
   */
  publicShorts?: Record<string, string>;
  /**
   * ESPN API families this league deprecates whole, keyed by URL family slug, each
   * mapped to the reason (sdv-py leagues.yaml `deprecated_apis`, e.g. cricket's
   * `{ core_v2: "ESPN Core v2 serves no cricket: …" }`). Every wrapper of a listed
   * family still fetches, but warns once per process first (a `DeprecationWarning`
   * with code `SDV_DEPRECATED_ENDPOINT`).
   */
  deprecatedApis?: Partial<Record<EspnFamily, string>>;
}

/**
 * A query parameter: the call-param `name` -> ESPN `queryKey`, with optional default
 * (`null` is sdv-py's `default: None`: sent only when the caller or a `transform` sets it).
 */
export interface QueryParam {
  name: string;
  queryKey: string;
  default?: string | number | boolean | null;
  /** sdv-py param transform applied to the resolved value (src/core/transforms.ts). */
  transform?: string;
  /**
   * ESPN only: the endpoint's `league_defaults` name this param for some league, so a
   * caller's explicit `null` sends nothing in every league (sdv-py `active=None`), as it
   * does where the league has its own default. Absent: `null` falls back to `default`.
   */
  nullOmits?: boolean;
}

/**
 * A `{token}` in a path template. `required` defaults to true; a missing value
 * falls back to `default`, then to the value of another param (`defaultFrom`,
 * e.g. a competition id that defaults from the event id). On a league the
 * endpoint's `leagueDefaults` name it for, that value replaces `default`.
 */
export interface PathParam {
  name: string;
  required?: boolean;
  default?: string | number;
  defaultFrom?: string;
  /** sdv-py param transform applied to the resolved value (src/core/transforms.ts). */
  transform?: string;
  /**
   * ESPN only: some league defaults this param and it sits in an optional `[...]` segment,
   * so a caller's explicit `null` leaves the segment out (sdv-py `group_id=None`).
   */
  nullOmits?: boolean;
}

/**
 * A wrapper definition (data-driven; generated from the ESPN endpoint YAML).
 * `path` is the full host-relative template, e.g. `/{sport}/{league}/scoreboard`
 * (site) or `/{sport}/leagues/{league}/seasons/{season}` (core). Optional
 * segments are bracketed and may contain literals + tokens — e.g. `[/{token}]`
 * or `[/groups/{group_id}]` — and are dropped when their token(s) don't resolve.
 *
 * "Flat API" wrappers (non-ESPN live APIs, e.g. the MLB Stats API) reuse the
 * same shape but set `flat: true` and carry an absolute `host` + the family
 * `api` stem + an optional `parser` name. For flat wrappers `family` is unused
 * (the host is absolute, not an `EspnFamily` slug) and `path` need not contain
 * `{sport}`/`{league}` — see `src/core/flat.ts` for the resolver.
 */
export interface WrapperDef {
  /** The endpoint's sdv-py short name (keys parsers, the playground proxy, overlays). */
  short: string;
  /**
   * ESPN only: the v4 public short when it differs from `short` (sdv-py's
   * convention rename, e.g. `athlete_gamelog` -> `player_gamelog`). The public
   * name is `espn_<prefix>_<cfg.publicShorts[short] ?? publicShort ?? short>`.
   */
  publicShort?: string;
  /**
   * Flat only: the v4 public snake_case name when it differs from
   * `<api>_<short>` (sdv-py's name pattern, e.g. `nhl_boxscore`).
   */
  publicName?: string;
  /**
   * Flat only: the short JS used before v4 when it differs from `short` (CBS:
   * `boxscore` for `game_boxscore`). Lookups by short (playground share links,
   * the docs proxy) accept it; code matching `FLAT_WRAPPERS[].short` should
   * match `short` or `legacyShort`.
   */
  legacyShort?: string;
  /**
   * ESPN URL family slug (keys into `HOSTS`). Present on every ESPN wrapper;
   * omitted on flat-API wrappers (`flat: true`), which carry an absolute `host`.
   */
  family?: EspnFamily;
  scope: Scope;
  /**
   * ESPN only: the league prefixes this wrapper is emitted for, on top of
   * `scope` (sdv-py `include_prefixes`, a live-probed allowlist). Absent = every
   * in-scope league.
   */
  includePrefixes?: string[];
  /**
   * ESPN only: league slugs (`LeagueConfig.league`, e.g. `usa.1`, not the prefix)
   * this wrapper is never emitted for (sdv-py `exclude_leagues`). Absent = none.
   */
  excludeLeagues?: string[];
  /**
   * sdv-py `league_query`: the query param that carries the league slug when the
   * path has no `{league}` token (golf `leaderboard` sends `?league=pga`).
   */
  leagueQuery?: string;
  /**
   * ESPN only: per-league default query- and path-param values, keyed by league prefix
   * (sdv-py `league_defaults`, e.g. `{ mbb: { groups: 50 } }`). Applied between a
   * caller's value (which wins) and the param's own `default`. An explicit `null`
   * from the caller opts out of the league default (sdv-py `groups=None`): nothing is sent for a
   * query param, or for a path param in an optional `[...]` segment, which drops. A path param
   * outside one (`season_type`) keeps the league default: its place in the URL can't be left out.
   * A `null` league default sends nothing unless the caller passes a value (sdv-py
   * `active: None` for the leagues that answer HTTP 400 to `active`).
   */
  leagueDefaults?: Record<string, Record<string, string | number | boolean | null>>;
  /**
   * ESPN only: a query param's value for a league when the caller leaves it out but sends one of `when`
   * (sdv-py `league_defaults_when`, e.g. `{ cfb: { season_type: { value: 2, when: ["week"] } } }`: ESPN's CDN
   * football pages look a week up in the current season phase unless told which). `null` and `''` count as left out.
   */
  leagueDefaultsWhen?: Record<string, Record<string, { value: string | number; when: string[] }>>;
  path: string;
  /** Flat only (sdv-py `now_variant`): path used when the `nowToggle` param is absent. */
  nowVariant?: string;
  /** Flat only: the path param whose absence selects `nowVariant`. */
  nowToggle?: string;
  pathParams: PathParam[];
  queryParams: QueryParam[];
  /**
   * Constant query params sent on every request and never exposed as arguments
   * (sdv-py `fixed_params`: per endpoint, or family-level on an ESPN family, e.g.
   * the CDN's `xhr: 1`). A caller param of the same name overrides one.
   */
  fixedParams?: Record<string, string | number | boolean>;
  /** True for non-ESPN "flat API" wrappers (see `src/core/flat.ts`). */
  flat?: boolean;
  /** Flat-API family stem, e.g. `"mlb"`. */
  api?: string;
  /** Flat-API absolute base URL, e.g. `"https://statsapi.mlb.com"`. */
  host?: string;
  /** Registered parser name (resolved via `src/parsers/_registry.ts`). */
  parser?: string;
  /**
   * Returns-schema path (docs-only metadata) for a flat-API wrapper, relative
   * to `tools/codegen/schemas/` and without the `.yaml` suffix
   * (e.g. `"native/mlb/boxscore"`). Drives the per-endpoint **Returns**
   * tables in the generated reference docs; unused at runtime.
   */
  returnsSchema?: string;
  /**
   * True for flat-API families that need a bearer token (e.g. `nfl_api`).
   * Docs metadata: the token itself is applied inside `request()` by the auth
   * provider registered (`registerFamilyDefaults`) or configured
   * (`configure({ auth })`) for that `api` stem.
   */
  auth?: boolean;
  /**
   * Set on a deprecated flat wrapper (endpoint YAML `deprecated:`): what to use
   * instead. The first call of each such wrapper emits one DeprecationWarning.
   */
  deprecated?: string;
  /**
   * ESPN only: set on a deprecated endpoint (sdv-py endpoint YAML `deprecated:`, e.g. the
   * Site v2 `team_*` routes ESPN answers with an empty object). `replacement` is the ESPN
   * `short` to use instead, named as the calling league spells it when that league emits it;
   * `note` says why. The first call of each such wrapper per league emits one
   * DeprecationWarning (code `SDV_DEPRECATED_ENDPOINT`) and still fetches.
   */
  deprecation?: { replacement?: string; note?: string };
}

/** A snake_case name as the camelCase alias the namespaces also register (`espn_nba_pbp` -> `espnNbaPbp`). */
export type SnakeToCamel<S extends string> = S extends `${infer H}_${infer C}${infer T}`
  ? `${H}${Uppercase<C>}${SnakeToCamel<T>}`
  : S;

/** `T` plus every member again under its camelCase name. */
export type WithCamelAliases<T> = T & { [K in keyof T & string as SnakeToCamel<K>]: T[K] };

/**
 * Any generated wrapper, untyped: what the runtime surface assembles (registries,
 * deprecated aliases) holds. Its `params` is `any` so that every wrapper, whatever its
 * own params type, is one; call a namespace member for the typed signature.
 */
export type WrapperFn = (params?: any) => Promise<any>;

/**
 * One parsed row (column name -> value) whose columns no verified returns schema
 * describes: the base row type of every `{ parsed: true }` return. Endpoints whose
 * returns schema the parser-parity harness verified on a real capture return a
 * generated row interface instead (`src/generated/rows/`).
 */
export type Row = Record<string, unknown>;

/** Several parsed tables keyed by name: a multi-table parser's output without `section`. */
export type ParsedTables = Record<string, Row[]>;

/**
 * A row as a parser function returns it (the `sportsdataverse/parsers` functions'
 * signatures): column name -> value, the same {@link Row} the wrappers return for an
 * endpoint without a generated row type.
 */
export type ParserRow = Row;

/**
 * Untyped wrapper params: any path / query param plus the controls `parsed`,
 * `section`, `headers` and any family control (`api_key`, ...). Every generated
 * wrapper has its own params type instead (src/generated/params/).
 */
export type WrapperParams = { [param: string]: unknown };

/** An endpoint with no params. */
export type NoParams = Record<never, never>;

/**
 * Optional params `T`: each by its snake_case name or its camelCase alias (the
 * resolvers accept either), and `null` for unset.
 */
export type OptionalParams<T> = { [K in keyof T]?: T[K] | null } & {
  [K in keyof T & string as SnakeToCamel<K>]?: T[K] | null;
};

/** A required param `K` of type `V`, under its snake_case name or its camelCase alias. */
export type RequiredParam<K extends string, V> = K extends SnakeToCamel<K>
  ? { [P in K]: V }
  : ({ [P in K]: V } & { [P in SnakeToCamel<K>]?: V }) | ({ [P in K]?: V } & { [P in SnakeToCamel<K>]: V });

/** The ESPN league slug override of a soccer / cricket wrapper (default: the namespace's league). */
export type LeagueParam = { league?: string | null };

/** A wrapper's params argument: optional exactly when every param is. */
export type ParamsArg<A> = {} extends A ? [params?: A] : [params: A];

/**
 * A generated wrapper, called with its params `A`. Without `parsed: true` it resolves
 * to the raw payload (`unknown`: narrow it yourself); with `{ parsed: true }` to the
 * endpoint parser's output `P`: rows of a generated row type for a verified endpoint,
 * else {@link Row}`[]`. An endpoint with no parser has `P = unknown` (`parsed` returns
 * the raw payload).
 */
export interface Wrapper<P = Row[], A extends object = WrapperParams> {
  /** `{ parsed: true }`: the parser's tidy output. */
  (params: A & { parsed: true }): Promise<P>;
  /** The raw payload. */
  (...params: ParamsArg<A & { parsed?: boolean }>): Promise<unknown>;
}

/**
 * A generated wrapper whose parser returns several tables (sdv-py's dict of frames):
 * as {@link Wrapper}, plus `{ parsed: true, section }`, which returns one table:
 * `S[section]` for a table the verified schema names, else {@link Row}`[]`.
 */
export interface SectionedWrapper<P = Row[], S extends object = {}, A extends object = WrapperParams> {
  /** `{ parsed: true, section }` naming a table the verified schema types. */
  <K extends keyof S & string>(params: A & { parsed: true; section: K }): Promise<S[K]>;
  /** `{ parsed: true, section }`: any other table (an unknown name throws, or is `[]` for stats.nba.com). */
  (params: A & { parsed: true; section: string }): Promise<Row[]>;
  /** `{ parsed: true }`: the parser's default output. */
  (params: A & { parsed: true }): Promise<P>;
  /** The raw payload. */
  (...params: ParamsArg<A & { parsed?: boolean; section?: string }>): Promise<unknown>;
}
