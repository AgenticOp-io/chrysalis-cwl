# CWL RFC 0047 — `ai` effect (declared model calls)

**Status:** draft (2026-11-28). No parser/WebIR code yet. Builds on RFC 0046 value shapes.
**Why:** AI-backed routes are the new attack surface (prompt injection, tool abuse, data leaks). A handler's model use must be *declared*, so any enforcer can check traffic against it. Same rule as 0046: declared only, never learned (Secure D3).

## Syntax (inside a route, beside other effects)

```cwl
route POST /chat {
  body message: string(max=2000) required;
  ai model "support-bot"
     untrusted(message)
     tools(lookup_order, refund max=1)
     noleak(card_number, api_key);
  respond 200 json;
}
```

- `ai model "<id>"` — one model call per statement; id is opaque.
- `untrusted(<binding>...)` — request bindings (0046) whose values reach the prompt; must name declared bindings.
- `tools(<name> [max=<n>]...)` — closed allowlist of tool calls the model may make, optional per-request cap.
- `noleak(<field>...)` — response fields/patterns that must never carry model output.

## WebIR

New node `ai.call` { model, untrusted[], tools[{name,max?}], noleak[] }, child of the route. Absent = route makes no model call.

## Rules

- Every `untrusted` name must resolve to a declared binding, else diagnostic `ai-untrusted-unbound`.
- A tool call outside `tools(...)` is a language-level `ai-tool-violation`; Helix maps it (proposed `HX-AI-TOOL`).
- Output matching `noleak` is `ai-leak-violation` (proposed `HX-AI-LEAK`).
- A target that cannot express a clause emits `hole ai-<clause>;`, never silent drop.
- `print(parse(x))` must round-trip.

## Verification (to land with implementation)

Gold `42-ai-effect`, parse/print round-trip, WebIR smoke, `npm run test:language`.

## Non-goals

Prompt text, model parameters, multi-step agent plans, runtime learning of tool use.

## Next

0048 MCP dialect (tools as routes) reuses `tools(...)` as its allowlist.
