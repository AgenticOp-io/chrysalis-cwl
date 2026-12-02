# CWL RFC 0049 — Enforce declared auth and CSRF

**Status:** semantics + facts export landed (2026-12-01, gold 98). No new syntax. Builds on RFC 0020 (`csrf.verify`), RFC 0007/0020 (`auth.require`), RFC 0034 (cookie purpose).

**Why:** CWL already declares `auth.require [cookie <name>]` and `csrf.verify [cookie <name>]` as route effects. This RFC says exactly what a runtime or firewall must reject for them. Declared only, never learned: a route without the effect is not checked.

## Facts

`cwlEnforcementFacts(module)` (`@chrysalis/cwl/enforce`) returns `{ kind: "chrysalis.cwl.enforce-facts", schemaVersion: 1, routes }`. One entry per route that declares any of auth/csrf/rate: `{ method, path, name, auth, csrf, rate, holes }`.

## auth.require

Enforced on every method. The request must carry the named session cookie (`cookie <name>`) with a non-empty value that the host's session store accepts as live. Otherwise reject with `auth.missing` (absent, empty, unknown or expired session; one code on purpose, so a probe learns nothing). The firewall never sees or stores the secret beyond that lookup.

## csrf.verify

Enforced only on unsafe methods: `POST PUT PATCH DELETE`. The request must carry a token (header `x-csrf-token`, or a form/body field `csrf` for urlencoded/multipart) and the named CSRF cookie (`cookie <name>`). Reject with:

- `csrf.missing` — cookie or token absent or empty.
- `csrf.mismatch` — both present, but not equal (double-submit comparison, constant-time).

On `GET HEAD OPTIONS` the effect is not enforced (fact `csrf: null`) and the hole `csrf-safe-method` is reported so the author sees the declaration does nothing.

## Order

`rate.exceeded` (RFC 0050), then `auth.missing`, then `csrf.*`. Cheap and anonymous checks run first.

## Holes (stay holes, never guessed)

- `auth-cookie-unnamed` — `auth.require` without `cookie`: the firewall cannot know which cookie is the session. The runtime may use its configured session cookie; a firewall may not.
- `csrf-cookie-unnamed` — same for `csrf.verify`.
- Module-level `use auth session|bearer` is not route-scoped and yields no fact. Bearer validation, token minting and session storage stay host concerns.
