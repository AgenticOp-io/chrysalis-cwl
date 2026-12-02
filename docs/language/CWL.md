# Chrysalis Web Language (CWL)

CWL is a **web language in its own right**. The goal is to replace any web page: the page's source is CWL, and emit produces that page. The syntax maps **1:1** to **WebIR**. It encodes routes, pages, data, UI, and effects that web languages carry, including those heard from PHP, JavaScript, TypeScript, Python, Java, Go, Ruby, C#, Rust, Kotlin, Scala, Swift, and contract-first APIs.

**Named surfaces** (CWL API, CWL Pages, CWL Data, CWL UI, CWL Effects) are documented in [`docs/CWL-SURFACE-TAXONOMY.md`](./CWL-SURFACE-TAXONOMY.md).

| Surface | CWL syntax | Role |
| --- | --- | --- |
| **CWL API** | `@route` | HTTP handlers, middleware, upstream proxy |
| **CWL Pages** | `@page` | SSR/HTML page routes |
| **CWL Data** | `load { }` | Page data loaders (RFC-0013) |
| **CWL UI** | holes / future RFC | Component trees from legacy frameworks |
| **CWL Effects** | `use` / `effects` | Module middleware and side effects |

Use CWL when you want:

- A **canonical reference** for what “supported” means across all hub paths
- **Zero-loss ingest** (no regex/AST lift) for greenfield routes
- **Round-trip** authoring: CWL → WebIR → CWL, or CWL → Hono/Fastify with gold verify

---

## File extension

`.cwl` — typically `routes.cwl` or `src/routes.cwl`.

### Authoring bootstrap

For a brand-new project, scaffold a starter CWL module and preview it immediately:

```bash
chrysalis cwl init .
chrysalis cwl preview . --no-probe
pnpm exec chrysalis-cwl-serve --cwl .chrysalis/migration.cwl --port 8787
```

Hub script equivalent:

```bash
node scripts/hub-ingest/hub-cwl-preview.mjs . --bootstrap --no-probe
```

If you want a custom path instead of `.chrysalis/migration.cwl`, pass `cwlPath` through `buildCwlPreviewReport(...)` in script code.

---

## Module

```cwl
module my_app;
```

Declares the module name stored in WebIR provenance.

### Multi-file modules

See **`docs/CWL-RFC-0009-multi-file-modules.md`**.

```cwl
module api;
import "routes/health.cwl";
import "routes/items.cwl";
```

Imported fragments merge routes and module `use` presets into the entry module. Lift ingests only `routes.cwl` when multiple `.cwl` files exist in a project tree.

### Module middleware (`use` presets)

See **`docs/CWL-RFC-0001-module-use-middleware.md`**.

```cwl
module api;
use json;
use urlencoded;
```

| Directive | WebIR preset |
| --- | --- |
| `use json;` | `express.json` body parser |
| `use urlencoded;` | `express.urlencoded` form parser |

### Path parameters

See **`docs/CWL-RFC-0002-path-parameters.md`**.

```cwl
@route GET "/items/:id"
handler item_show {
  effects: none;
  param id;
  return { ok: true, id: id };
}
```

### Query parameters

See **`docs/CWL-RFC-0003-query-parameters.md`**.

```cwl
@route GET "/search"
handler search {
  effects: none;
  query q;
  return { ok: true, q: q };
}
```

### Headers and cookies

See **`docs/CWL-RFC-0004-request-context.md`**.

```cwl
@route GET "/auth"
handler auth_check {
  effects: none;
  header Authorization;
  cookie session_id;
  return { auth: Authorization, sid: session_id };
}
```

### JSON request body

See **`docs/CWL-RFC-0005-request-body.md`**.

```cwl
module api;
use json;

@route POST "/items"
handler items_create {
  effects: none;
  body title;
  return { ok: true, title: title };
}
```

### Response status

See **`docs/CWL-RFC-0006-response-status.md`**.

### Response content-type

See **`docs/CWL-RFC-0008-response-content-type.md`**.

```cwl
@route GET "/json"
handler json_ok {
  effects: none;
  content-type "application/json";
  return { ok: true };
}
```

### Auth presets and effects

See **`docs/CWL-RFC-0007-auth-effects.md`**.

```cwl
module api;
use auth session;

@route GET "/me"
handler me {
  effects: session.read;
  return { ok: true };
}
```

```cwl
@route POST "/items"
handler items_create {
  effects: none;
  status 201;
  return { ok: true };
}
```

---

## Route declaration

### API routes — **CWL API**

```cwl
@route GET "/health"
handler health {
  effects: none;
  return true;
}
```

### Page routes — **CWL Pages** (full-stack, RFC-0010)

```cwl
@page GET "/"
page home {
  effects: none;
  return html "<h1>Welcome</h1>";
}
```

Page routes default to `text/html; charset=utf-8` when using `return html`.

| Part | Meaning |
| --- | --- |
| `@route METHOD "path"` | HTTP method + path template (WebIR `web.request.route`) |
| `handler name { ... }` | Named handler body |
| `effects:` | Declared effect list (metadata; full WebIR effect edges evolve with ingest) |
| `return` | Literal response value lowered to WebIR |
| `hole reason` | Explicit unsupported region (typed hole in IR) |

### Supported methods

`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`

### Return forms

| Form | Example |
| --- | --- |
| Boolean | `return true;` |
| Integer | `return 42;` |
| String | `return "ok";` |
| Object | `return { ok: true, version: 1 };` |

Object keys must be identifiers; values must be literals (same policy as hub literal gold).

### Hole form

```cwl
@route POST "/legacy"
handler legacy_post {
  effects: io, db;
  hole legacy:invoice_create "delegate to PHP stack";
}
```

---

## Effects

`effects: none;` or comma-separated names: `io`, `db`, `session`, `mail`, etc.

Today, effects are **declarative** in CWL and recorded in handler metadata; Chrysalis core effect typing on handlers continues to deepen in `@chrysalis/ingest` for PHP and hub lifts for other origins.

---

## Pipeline

| Step | Tool |
| --- | --- |
| CWL → WebIR | `lift-to-webir.mjs --language cwl` or `cwl-ingest.mjs` |
| WebIR → Hono | `emit-from-hub.mjs --origin cwl --target hono` |
| WebIR → CWL | `emit-cwl-from-hub.mjs` |
| Gold verify | `hub-gold-verify.mjs` suite `cwl-gold-hono` |

---

## Hub matrix

| Pair | Grade (typical) |
| --- | --- |
| cwl → hono / fastify / typescript | **gold** (structural + trace replay) |
| cwl → cwl | **gold** (round-trip) |
| any → cwl | **silver** (projection; holes from source lift preserved) |
| cwl → python, java, … | **silver** / **open** (native emit as for other origins) |

---

## Relation to other languages

CWL is **not** a competitor to TypeScript or Python. It is the **IR surface language**:

| Legacy language | Path to CWL |
| --- | --- |
| PHP | ingest → WebIR → emit-cwl (holes explicit) |
| JavaScript | AST lift → WebIR → emit-cwl |
| Python | AST lift → WebIR → emit-cwl |
| OpenAPI/HAR | contract compose → WebIR → emit-cwl |

See **`docs/HUB-CROSS-LANGUAGE-SYNTHESIS.md`** for the full 575-pair map.

---

## Grammar (informal EBNF)

```text
module     ::= "module" IDENT ";"
route      ::= "@route" METHOD STRING
handler    ::= "handler" IDENT "{" stmt* "}"
stmt       ::= effects | return | hole | if_guard | foreach_bind
effects    ::= "effects:" effectList ";"
effectList ::= "none" | IDENT ("," IDENT)*
if_guard   ::= "if" cond_expr "{" (status | return)* "}"
cond_expr  ::= or_expr | opaque_ident
or_expr    ::= and_expr ("||" and_expr)*
and_expr    ::= cmp_expr ("&&" cmp_expr)*
cmp_expr   ::= IDENT ("==" | "!=") literal
opaque_ident ::= IDENT
  (* RFC-0021: projectable param==lit / || / &&; else opaque
     g_<callee> / g_member_<path> / gN for calls/members —
     no invented verify; see hub-webir-routes cwlCondOf *)
foreach_bind ::= "foreach" IDENT "as" [IDENT "=>"] IDENT "{" (return)* "}"
  (* collection binding; body chrome docs-only; parser skips *)
return     ::= "return" literal ";"
hole       ::= "hole" HOLE_ID STRING? ";"
literal    ::= bool | number | string | object
```

Early-exit guards for migration CWL (tiny-blog ST): **RFC-0021** projects simple conditions (`body == ""`, `username == "" || password == ""`, `post == null`); residual opaque `g_<callee>` (call dominates), `g_member_<path>` (stable member key chain, no call), or `gN` for session/empty/dynamic keys (no invented verify). Stmt-level `foreach` + collection binding when iterable is a param; loop body chrome is not unrolled into outer HTML. Remaining gap: dynamic leaves omitted; one chrome sample not N; non-param iterables still inline once.

## Declared constraints: value shapes, `ai`, MCP, auth, CSRF, rate, drift (RFC 0046–0051)

Everything here is **declared only**: the author writes it, an enforcer checks traffic against it, nothing is learned from traffic. Anything the language or a target cannot express stays a `hole`.

### Value shapes (RFC 0046)

```cwl
query q: string(max=80, pattern="^[\w ]+$");
query page: int(min=1, max=500) = 1;
query sort: enum("asc", "desc");
body  email: string(max=254) required;
```

Kinds `string`, `int`, `bool`, `enum(...)`; constraints `min`, `max` (length for string, value for int), `pattern` (JS `RegExp` source, anchored), `required`. A binding with no shape accepts any string. `int` accepts only canonical base-10 (`-?(0|[1-9][0-9]*)`); string length counts UTF-16 code units. A malformed shape gives hole `shape-malformed:<binding>`.

### `ai` statement (RFC 0047)

```cwl
ai model "support-bot" untrusted(message) tools(lookup_order, refund max=1) noleak(card_number, api_key);
```

Single line, inside a handler. `untrusted(...)` must name declared `query`/`body` bindings (else hole `ai-untrusted-unbound:<name>`), `tools(...)` is the closed tool allowlist (`max=N` is a per-conversation budget), `noleak(...)` names fields that must not carry model output. A malformed clause gives hole `ai-malformed`. Parse and print only; no runtime checks yet, Secure maps violations (`HX-AI-TOOL`, `HX-AI-LEAK`, proposed).

### MCP dialect (RFC 0048)

```cwl
mcp server "orders" at "/mcp/orders" {
  tool lookup_order(order_id: string(max=20) required) -> json;
  tool refund(order_id: string(max=20) required, amount: int(max=500)) -> json;
}
```

Each tool is a route-shaped declaration with RFC 0046 parameter shapes; `at` is optional (default `/mcp`, must start with `/`). Every name in an `ai tools(...)` must be a declared tool (else `ai-tool-unknown:<name>`). Holes: `mcp-malformed`, `mcp-tool-duplicate:<server>/<tool>`. Parse and print only; lowering to WebIR routes is not done.

### Auth, CSRF and rate limit (RFC 0049, 0050)

```cwl
effects: auth.require cookie sid, csrf.verify cookie csrf;
effects: rate.limit rpm 10 burst 3 key session;
```

`rate.limit rpm N [burst B] [key ip|session|header NAME]`, N and B in 1..1000000; window is a fixed 60 s, burst is the most requests in any 1 s (default `rpm`), key defaults to `ip`. `cwlEnforcementFacts(module)` (`@chrysalis/cwl/enforce`) exports these per route. Holes: `auth-cookie-unnamed`, `csrf-cookie-unnamed`, `csrf-safe-method` (CSRF is only enforced on POST/PUT/PATCH/DELETE), `rate-budget-unnamed`.

### What is enforced, and the reject codes

`@chrysalis/runtime-cwl` enforces shapes, auth, CSRF and rate; Secure (Helix) consumes the same facts. Order: rate, auth, CSRF, then value shapes per binding.

| Reject | HTTP | Cause |
| --- | --- | --- |
| `shape.required` | 400 | required binding absent |
| `shape.type` | 400 | not a canonical `int` / `bool` |
| `shape.enum` | 400 | value not in `enum(...)` |
| `shape.length` | 400 | string shorter than `min` or longer than `max` |
| `shape.pattern` | 400 | value does not match `pattern` |
| `shape.range` | 400 | `int` outside `min`..`max` |
| `auth.missing` | 401 | session cookie absent, empty, unknown or expired |
| `csrf.missing` | 403 | CSRF cookie or token (`x-csrf-token` header or `csrf` field) absent |
| `csrf.mismatch` | 403 | cookie and token both present but different |
| `rate.exceeded` | 429 | over `rpm` per key per window, or over `burst` |

`ai` and `mcp` declarations are not enforced by the runtime.

### Drift (RFC 0051)

`npm run cwl -- drift <file.cwl> <code> [--summary]` compares the declared module with a code surface (a WebIR golden JSON, an emitted app directory, or a `.cwl`) and reports added or missing routes and changed auth/CSRF/rate facts and value shapes. Exit 0 = no drift, 1 = drift. Unobservable declarations are holes, not drift. API: `cwlDrift`, `cwlDriftSummary` from `@chrysalis/cwl/drift`.

---
## Design principles (aligned with DESIGN.md)

1. **WebIR spine** — CWL is syntax for WebIR, not a parallel IR.
2. **Holes, not guesses** — use `hole`, never silent stubs.
3. **Injected ctx** — emitted TS uses `ctx.*`, not ambient nondeterminism.
4. **Oracle = spec + replay** — gold CWL routes use `hub-gold-verify` + `hub-gold-trace-replay`.

---

## Examples

Full gold fixture: `fixtures/hub-gold-cwl/routes.cwl`
