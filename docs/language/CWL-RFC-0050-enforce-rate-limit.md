# CWL RFC 0050 — Enforce declared rate limits

**Status:** parse + print + facts landed (2026-12-01, gold 99). Extends RFC 0020 `rate.limit`.

**Why:** `rate.limit rpm N` declared a budget but not whose budget it is. Enforcement needs a key, a window and a burst. Declared only, never learned (Secure D3: no behaviour or rate analytics; the limit is a number the author wrote, not a baseline measured from traffic).

## Syntax

```cwl
effects: rate.limit rpm 60;                          // key ip
effects: rate.limit rpm 10 burst 3 key session;
effects: rate.limit rpm 120 key header x-api-key;
```

`rate.limit rpm <n> [burst <b>] [key ip|session|header <name>]`. `n`, `b` in 1..1000000. Anything else (burst 0, unknown key) is dropped by the parser, as before.

## Semantics

- **Window:** fixed 60 s (the unit of `rpm`). Not configurable.
- **Count:** at most `rpm` requests per key per window.
- **Burst:** at most `burst` requests inside any 1 s; default = `rpm` (no extra limit).
- **Key:** `ip` (default; client address as the host sees it), `session` (the value of the session cookie; requests with no session fall back to `ip`), `header <name>` (value of that request header; absent header falls back to `ip`). Each route has its own counter.
- **Reject:** HTTP 429 with reason `rate.exceeded`.

## Facts

`cwlEnforcementFacts(module).routes[i].rate` = `{ rpm, windowSeconds: 60, burst, by, header, reject: "rate.exceeded" }`, or `null`.

## Holes

- Bare `rate.limit` (no `rpm`): hole `rate-budget-unnamed`, nothing enforced.
- Trusting `x-forwarded-for` or a header key is a deployment fact, not CWL; a header key chosen by the client is only as strong as that header.
