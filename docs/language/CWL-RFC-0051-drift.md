# CWL RFC 0051 — Drift: code versus declared `.cwl`

**Status:** landed (2026-12-01, gold 100). Tooling only; no syntax change, tip version unchanged.

**Why:** AI-written or hand-edited code can add a hidden route, drop an `auth.require`/`csrf.verify`/`rate.limit`, or loosen a value shape while the `.cwl` still says otherwise. The `.cwl` is the declaration; drift is the code saying something different.

## Usage

```
npm run cwl -- drift <file.cwl> <code> [--summary]
```

`<code>` is the code surface, one of: a WebIR golden JSON (from ingest/emit), an emitted app directory (`src/webir.json`, else `routes.cwl`), or a `.cwl` file. WebIR is lifted with the existing `emitCwlFromWebirModule` and parsed by the same CWL parser; there is no second parser. `--summary` prints a human summary to stderr. Exit 0 = no drift, 1 = drift (or error).

API: `cwlDrift(declaredModule, codeModule)` and `cwlDriftSummary(report)` from `@chrysalis/cwl/drift`. Both inputs are canonical CWL modules.

## Report

`{ kind: "chrysalis.cwl.drift", schemaVersion: 1, ok, driftCount, addedRoutes, missingRoutes, auth, csrf, rate, valueShapes, holes }`

- Routes are keyed by method + path with path parameters normalised (`/u/:id` ≡ `/u/{id}`).
- `addedRoutes`: in code, not declared. `missingRoutes`: declared, not in code.
- `auth` / `csrf` / `rate`: per shared route, compared through `cwlEnforcementFacts` (RFC-0049/0050). `change` is `dropped`, `added` or `changed`.
- `valueShapes`: declared `query`/`body` shapes (RFC-0046) that differ from the code's.

## Holes (never guessed)

- Declared value shapes with none visible in the code: `value-shape-<part>-unobservable`.
- Facts the declaration itself leaves unnamed (RFC-0049/0050 holes) are repeated as `declared-<hole>`.
- A code surface that carries no effects at all will show every declared auth/csrf/rate as `dropped`; that is the code surface's statement, not a guess.

Holes do not fail the run; drift does.
