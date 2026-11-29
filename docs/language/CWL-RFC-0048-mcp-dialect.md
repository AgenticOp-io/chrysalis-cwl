# CWL RFC 0048 — MCP as a dialect (tools as routes)

**Status:** parse + print landed (2026-11-28, gold 44). Lowering to WebIR routes not yet. Real syntax uses `tool name(p: string(max=20) required) -> json;` (types `string|int|bool|enum`, per RFC 0046), not the draft `number`. Builds on RFC 0046 (value shapes) and RFC 0047 (`ai` effect, `tools(...)` allowlist).

**Why:** An MCP server is a set of JSON-RPC methods with parameter shapes, which is the same shape as a CWL route with bindings. Declaring each MCP tool as a route lets the same allowlist and shape checks (Secure `HX-VALUE-DRIFT`, `HX-AI-TOOL`) cover agent-to-tool traffic. Poisoned or hijacked tools become visible as undeclared methods. Declared only, never learned (Secure D3).

## Syntax (proposed)

```cwl
mcp server "orders" {
  tool lookup_order(order_id: string(max=20) required) -> json;
  tool refund(order_id: string(max=20) required, amount: number max=500) -> json;
}
```

- `mcp server "<id>"` — one MCP server block per module. The id is opaque.
- `tool <name>(<params>) -> <result>` — one tool, compiled to a route whose method is `tools/call` with `params.name == <name>`.
- Parameter shapes use the RFC 0046 shape grammar (`string`, `number`, `max=`, `required`).
- A `tool` with no `required` on any parameter is valid. Undeclared parameters are rejected, as with undeclared body fields.

### Endpoint path

`mcp server "orders" at "/mcp/orders" {` sets the HTTP path the server is reached at. Optional; default `"/mcp"`. Must start with `/`, otherwise hole `mcp-malformed`. The printer omits `at` when it equals the default, so `print(parse(x))` round-trips. Two servers may share a path (tools then merge under the rules below).

## Lowering

Each tool becomes a route equivalent to:

```cwl
route MCP "tools/call" /orders/lookup_order {
  body order_id: string(max=20) required;
  respond 200 json;
}
```

The dialect is a source-level alias. The emitted route uses the same `valueShapes` and effects as HTTP routes. Route keys are `MCP <server>/<tool>` so they cannot collide with HTTP paths.

## Allowlist (reuses RFC 0047)

An agent-side route that calls tools declares its closed set with `tools(...)`:

```cwl
route POST /chat {
  body message: string(max=2000) required;
  ai model "support-bot" untrusted(message) tools(lookup_order, refund max=1) noleak(card_number);
  respond 200 json;
}
```

Every `tools(...)` name must resolve to a declared `tool` in an `mcp server` block in the same module. Otherwise hole `ai-tool-unknown:<name>`.

## Rules

- **Same-name tools across servers:** allowed, and a call to that name must satisfy **every** declaring server shape (conjunction, strictest wins). Rationale: the language cannot know which server a call reaches, so the safe reading is that no declaring server sees a call it would reject; forbidding it would make shared names (e.g. `search`) unusable for no security gain. `tools(name)` resolves if any server declares it.
- **`tools(... max=N)` is a per-conversation budget**, not per-request: N is the total calls to that tool across one conversation (session). A per-request cap would need a different clause.

- Tool names are unique per server. Duplicate: hole `mcp-tool-duplicate:<server>/<name>`.
- A tool call outside the declared `tool` set is a language-level `mcp-tool-violation`. Helix maps it under the same `HX-AI-TOOL` proposal as RFC 0047.
- Parameter values violating their shape are `mcp-param-violation`. Helix maps it under `HX-VALUE-DRIFT`.
- A target that cannot express MCP emits `hole mcp-<kind>;`, never a silent drop.
- `print(parse(x))` must round-trip.

## Verification (to land with implementation)

Gold `44-mcp-dialect` (parse/print round-trip, lowering to routes, `tools(...)` resolution), WebIR smoke, `npm run test:language`.

## Non-goals

MCP transport (stdio, SSE), capability negotiation, resources and prompts (only `tools/call` is in scope), server-side MCP hosting, and any runtime learning of tool use.

## Open questions

- Whether `mcp server` should accept a transport hint (`stdio` / `http`). Proposed: leave transport out; it's a runtime concern.
- Whether `-> <result>` must be checked. Proposed: no, results are advisory in v1, matching `noleak` being the only response rule.

## Next

Parse and print under `scripts/hub-ingest`, then gold `44-mcp-dialect`. WebIR lowering waits for the `packages/webir` ownership flip (Convert).
