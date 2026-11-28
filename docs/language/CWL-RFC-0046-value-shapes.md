# CWL RFC 0046 — Value shapes (declared parameter constraints)

**Status:** draft (2026-11-27); parse + print landed 2026-11-28 (gold `41-value-shapes`). WebIR `shape` and enforcement still open.
**Why:** Secure (Helix) allowlists field *names* only. Machine-generated payloads hide inside allowed names. CWL must say what a value may look like so any enforcer (Helix, runtime, emit) can reject the rest.

## Syntax (extends RFC 0002/0003/0005 bindings)

```cwl
query q: string(max=80, pattern="^[\w ]+$");
query page: int(min=1, max=500) = 1;
query sort: enum("asc","desc");
body  email: string(max=254) required;
```

Kinds: `string`, `int`, `bool`, `enum(...)`. Constraints: `min`, `max` (length for string, value for int), `pattern` (regex, anchored), `required`. A binding with no shape keeps today's meaning (any string) — fully backward compatible.

## WebIR

`requestField` gains optional `shape: { kind, min?, max?, pattern?, enum?, required? }`. Absent = unconstrained.

## Rules

- Shapes are **declared only**; no inference from traffic (keeps Secure D3 intact).
- A value outside its shape is a language-level `shape-violation`; enforcers map it (Helix: `HX-VALUE-DRIFT`).
- `print(parse(x))` round-trips shapes; a shape the target cannot express emits `hole shape-<kind>;`, never silent drop.

## Verification (to land with implementation)

Gold `26-value-shapes`, parse/print round-trip, emit-hono/fastify validation, `npm run test:language`.

## Non-goals

Nested/array shapes, cross-field rules, custom validators, coercion beyond int/bool.

## Follow-on RFCs (queued)

0047 `ai` effect (model call, allowed tools, untrusted inputs, no-leak outputs) · 0048 MCP dialect (tools as routes).
