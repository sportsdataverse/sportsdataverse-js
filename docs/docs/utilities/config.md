---
title: Configuration
sidebar_label: Configuration
sidebar_position: 10
---

:::danger Breaking in Unreleased

- **An error body or bare scalar on a 2xx rejects, and ESPN's "not supported" 400 is `NoDataError`** — A 2xx body of exactly `{ code, message }` with a 4xx / 5xx `code` rejects as that status would, and a bare `null`, number, string or boolean rejects with `AssetFetchError`. An error body came back as data (except ESPN's `code: 404`), as did a bare `null`, number or boolean outside ESPN. An ESPN 400 saying the resource is "not supported" is `NoDataError` (it was `InvalidParameterError`). ([changelog](/CHANGELOG#an-error-body-or-bare-scalar-on-a-2xx-rejects-and-espns-not-supported-400-is-nodataerror))

:::

:::danger Breaking in 4.0.0

- **Integer id columns are decimal strings** — Every id column of integers (`id`, `*_id`, `game_pk`, `playerId`, …) comes back as exact decimal strings on every surface — parsers, producers, loaders, HockeyTech analytics. Compare and join ids as strings; `Number(row.game_id)` for a safe number back. ([changelog](/CHANGELOG#integer-id-columns-are-decimal-strings-everywhere))
- **400 / 422 raise `InvalidParameterError`** — For every family (it was `AssetFetchError`), never retried; the message names host, path and status with a redacted excerpt of the body. ([changelog](/CHANGELOG#a-failed-fetch-never-comes-back-as-empty-data-400--422-raise-invalidparametererror-sdv-py-696--700))
- **Typed returns — generated row types for `parsed: true`** — TypeScript only. A wrapper's raw payload resolves to `unknown` (was `any`); verified endpoints resolve to their row interfaces; the summary dispatchers to `ParsedTables`. Narrow or cast a raw payload. ([changelog](/CHANGELOG#typescript--typed-returns-generated-row-types-for-parsed-true))
- **Wrapper failures raise `NoDataError` / `AssetFetchError`** — Instead of raw axios errors. `NoDataError` = the fetch worked and there is nothing there (404, ESPN `{ code: 404 }`); `AssetFetchError` = the fetch failed (403 / 429 / 5xx after retries, network). Retries follow `DEFAULT_RETRY_STATUSES` with backoff. ([changelog](/CHANGELOG#error-vocabulary-pluggable-transport--auth))

:::

# Configuration

:::info Not data functions
These utilities never fetch a provider payload by themselves — they transform, classify, configure or look things up. The data surface (every `espn*` / native wrapper and `load*` loader) is under [ESPN Reference](/docs/reference/).
:::

Per-family transport / auth / retry / timeout configuration and the deprecation-warning codes.

| Export | kind | module |
|---|---|---|
| [`configure`](#configure) | function | `src/core/config.ts` |
| [`getConfig`](#getconfig) | function | `src/core/config.ts` |
| [`resetConfig`](#resetconfig) | function | `src/core/config.ts` |
| [`registerFamilyDefaults`](#registerfamilydefaults) | function | `src/core/config.ts` |
| [`DEFAULT_RETRY_STATUSES`](#default_retry_statuses) | const | `src/core/config.ts` |
| [`ConfigureOptions`](#configureoptions) | type | `src/core/config.ts` |
| [`SdvConfig`](#sdvconfig) | type | `src/core/config.ts` |
| [`FamilyDefaults`](#familydefaults) | type | `src/core/config.ts` |
| [`DEPRECATED_NAME_CODE`](#deprecated_name_code) | const | `src/core/config.ts` |
| [`DEPRECATED_ENDPOINT_CODE`](#deprecated_endpoint_code) | const | `src/core/config.ts` |

## `src/core/config.ts`

Per-family transport, auth, retry budget, timeout and User-Agent; family runtimes register their defaults here.

**Import:** `import { … } from 'sportsdataverse'`

### `configure`

Set the transport, auth, retries, timeout or User-Agent (per family or `default`); calls merge.

```ts
export function configure(opts: ConfigureOptions): void
```

**Example:**

```js
import { configure, bearerAuth } from 'sportsdataverse';
configure({ auth: { pff_api: bearerAuth(process.env.PFF_API_KEY) }, retries: 2 });
```

### `getConfig`

The current configuration.

```ts
export function getConfig(): SdvConfig
```

### `resetConfig`

Back to the defaults (registered family defaults stay).

```ts
export function resetConfig(): void
```

### `registerFamilyDefaults`

For family runtimes — install the transport / auth / retry statuses a family needs by default; a user `configure` entry wins.

```ts
export function registerFamilyDefaults(family: string, defaults: FamilyDefaults): void
```

### `DEFAULT_RETRY_STATUSES`

The statuses retried by default — 403, 408, 429, 500, 502, 503, 504 (sdv-py `_RETRYABLE_STATUS`).

```ts
export const DEFAULT_RETRY_STATUSES: readonly number[]
```

### `ConfigureOptions`

The argument of `configure`.

```ts
export interface ConfigureOptions
```

### `SdvConfig`

What `getConfig` returns.

```ts
export interface SdvConfig
```

### `FamilyDefaults`

What a family runtime registers.

```ts
export interface FamilyDefaults
```

### `DEPRECATED_NAME_CODE`

`code` of the DeprecationWarning a pre-v4 name emits (`SDV_DEPRECATED_NAME`), to filter on.

```ts
export const DEPRECATED_NAME_CODE
```

### `DEPRECATED_ENDPOINT_CODE`

`code` of the DeprecationWarning a deprecated endpoint emits (`SDV_DEPRECATED_ENDPOINT`).

```ts
export const DEPRECATED_ENDPOINT_CODE
```


_Generated by tools/codegen/generate.mjs from tools/codegen/utilities.yaml — see [How this library is built](/docs/architecture/hand-written)._
