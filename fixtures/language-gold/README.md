# Language-pillar golden fixtures

**Authority:** [`docs/language/CWL-PILLAR-HOME.md`](../../docs/language/CWL-PILLAR-HOME.md)  
These are **language** golds — independent of convert hub product smokes.  
Convert may keep separate hub golds; they must not contradict this grammar.

## Suite map

| Dir | Surface / topic | RFC |
| --- | --- | --- |
| `01-literals` | API literal returns (+ `expected-webir.json` ingest gold) | core |
| `02-path-params` | Path `:id` (+ `expected-webir.json`) | 0002 |
| `03-query-params` | `query` | 0003 |
| `04-request-context` | header / cookie | 0004 |
| `05-request-body` | `body` + `use json` | 0005 |
| `06-response-status` | `status` | 0006 |
| `07-auth-effects` | `use auth` + effects | 0007 |
| `08-response-content-type` | `content-type` | 0008 |
| `09-fullstack-page` | `@page` + `return html` | 0010 |
| `10-page-load` | `load { }` | 0013 |
| `11-holes` | honest `hole` | 0012 |
| `12-multi-file` | `import` | 0009 |
| `13-middleware` | `use json` / `urlencoded` | 0001 |
| `14-defaults-headers` | defaults + `response-header` | 0002/0003 + headers |
| `15-html-interpolation` | HTML token surface | 0014 |
| `16-layout` | layout import | 0011 |
| `17-ui-v0` | UI tree + `@component` | 0017/0018 |
| `18-ui-v1` | islands + events | 0019 |
| `19-early-exit` | `if` / `foreach` | 0021 |
| `20-probes` | production readiness probe surfaces | 0015 |
| `21-form-action` | form-action catalogued hole | 0016 |
| `22-effects-middleware` | effects middleware chains | 0020 |
| `23-nested-control` | nested `if` / `foreach` stmt lists | 0021 |
| `24-dna-bridge` | CWL surface ↔ `app-dna-v1` (+ `expected-dna.json` + `expected-webir.json` + `deploy-profile.json`) | 0022/0023 |
| `25-island-kinds` | Wasm/vendor/opaque attachment holes (+ return shell) | 0024 |
| `26-nested-literals` | Nested object/array literals | 0025 |
| `27-data-v2` | Load redirect / error / cookie | 0013 |
| `28-response-cookie` | Hyphenated `Set-Cookie` response-header | headers |
| `29-transport-holes` | SSE / WebSocket / multipart catalogued holes | holes |
| `30-effects-executable` | Effects beyond session presets (executable) | 0020 |
| `31-multipart-binding` | Multipart field/file part bindings | 0026 |
| `32-stream-sse` | SSE single-shot `stream sse;` | 0027 |
| `33-ui-island-contracts` | Named client islands + form events | 0028 |
| `34-dna-bridge-surfaces` | DNA seed deepen — SSE / multipart / HEAD | 0022 |
| `35-form-urlencoded` | Urlencoded form POST + `body` bindings | 0005 + 0001 |
| `36-layout-chrome` | Layout chrome wrap (`layout` + `chrome html`) | 0029 |
| `37-html-cookie-device` | Cookie / load tokens in `return html` | 0014 |
| `38-html-page-island` | `return html` + sibling `client ui` | 0030 |
| `39-cinderpath-holes` | Host-executor holes (`html-fragment` / `credential-store` / `upstream-proxy`) | 0012 |
| `40-html-repeat` | Repeated markup per collection item (`repeat … as … html`) | 0031 |
| `41-html-repeat-fields` | Item field access in repeats (`s.user`, `s.site.city`) | 0031 |
| `42-auth-effects-v2` | Credential / session effects (`auth.verify`, `session.mint`, `session.revoke`) | 0032 |
| `43-proxy-upstream` | Declared upstream forward (`proxy upstream`) | 0033 |
| `44-host-bytes-holes` | Precise keypair / binary-render hole reasons | holes |
| `45-proxy-upstream-params` | Path params in upstream targets | 0033 |
| `46-session-cookie-name` | Named session cookie on mint/revoke | 0032 |
| `47-html-repeat-if` | Conditional markup in repeats (`if` on item field) | 0031 |
| `48-html-repeat-else` | Empty-collection markup (`else html`) | 0031 |
| `49-html-repeat-nested` | One-level nested repeat (`outerItem.field`) | 0031 |
| `50-html-repeat-nested-filter` | Nested repeat + `if`/`else` composition | 0031 |
| `51-session-cookie-attrs` | Session cookie policy attrs (httponly/secure/path/samesite) | 0032 |
| `52-cors-allow-origin` | Named CORS origin (`cors.allow origin �`) | 0020 |
| `53-rate-limit-rpm` | Named rate-limit budget (`rate.limit rpm N`) | 0020 |
| `54-csrf-verify-cookie` | CSRF cookie name (`csrf.verify cookie �`) | 0020 |
| `55-auth-require-cookie` | Auth session cookie name (`auth.require cookie �`) | 0007 |
| `56-db-table-name` | Named db.read/write table | 0020 |
| `57-mail-send-template` | Named mail.send template | 0020 |
| `58-cors-allow-methods` | Named CORS methods (+ origin composition) | 0020 |
| `59-cache-max-age` | Cache-Control max-age seconds | 0020 |
| `60-io-host` | Named io host | 0020 |
| `61-cors-allow-credentials` | CORS credentials flag | 0020 |
| `62-session-access-cookie` | session.read/write cookie name | 0020 |
| `63-cache-private` | Cache-Control private intent | 0020 |
| `64-cookie-purpose` | Session / preference cookies; tracking name is a hole | 0034 |
| `65-redirect-same-origin` | Same-site redirect; off-site target is a hole | 0006 |
| `66-cache-no-store` | Cache-Control no-store intent | 0020 |
| `67-cache-no-cache` | Cache-Control no-cache (revalidate before reuse) | 0020 |
| `68-site-document` | Multi-line HTML page and a document shell slot | 0029 |
| `69-site-shell` | Per-page head, page id, and active class on one shell | 0029 |
| `70-site-nav-id` | Shared nav id distinct from the page decl name | 0029 |
| `71-site-year` | Host calendar year token; CWL does not read the clock | 0029 |
| `72-site-nav-links` | Shared nav list fills desktop and mobile slots | 0029 |
| `73-site-shell-behavior` | Drawer script, device token, named footer list | 0029 |
| `74-site-assets` | Stylesheet, image path, Firebase public root | 0029 |
| `75-site-page` | Script file, same-site form, off-site anchor | 0029 |
| `76-site-device-below` | Named viewport cut. The device token stays | 0029 |
| `77-site-document` | Charset, viewport meta, title, description, canonical | 0029 |
| `78-site-social` | Robots, author, theme-color, Open Graph, Twitter card | 0029 |
| `79-site-head-rest` | Keywords, icon, alternate, preconnect, page style, JSON-LD | 0029 |
| `80-live-document` | Request-time HTML. Path and query fill the page. Unknown path is 404 | 0014 |
| `81-dynamic-site` | Dynamic HTML. Repeats, nested lists, and request branches | 0031 |
| `82-database` | `engine` plus bound select, insert, update, and delete | 0020 |
| `83-host-site-emit` | static Hosting emit; host fills year and device; demo deploy refuses live `agenticops` | 0029 |
| `84-site-100-contract` | 100% CWL contract: owned assets, host effects, named outsides | 0029 |
| `98-enforce-auth-csrf` | Per-route enforce facts for `auth.require` / `csrf.verify` | 0049 |
| `99-enforce-rate` | `rate.limit` burst + key (ip/session/header) | 0050 |
| `100-drift` | code vs declared `.cwl`: added route, dropped/changed auth | 0051 |

## Parseable subset notes (0.1.8)

| Dir | In gold (parser accepts) | Honest gap / elsewhere |
| --- | --- | --- |
| `11-holes` | `unsupported:php-session`, `cwl:empty-handler` — both catalogued | uncatalogued reasons still warn |
| `20-probes` | `/search` query HTML + `/blog/:slug` load HTML | runtime probe assertions (convert) |
| `21-form-action` | `hole hub-svelte:form-action` + HTML form shell | no `actions{}` syntax invented |
| `22-effects-middleware` | `auth.require` / `cors.allow` / `csrf.verify` chains | middleware helper lowering (convert) |
| `25-island-kinds` | `hole` + `return html` on same page (`attachmentHoles`) | Wasm/vendor runtime (Convert/Secure) |

## Gates

```bash
npm run test:language
npm run test:ingest                 # needs npm run link:webir
npm run smoke:cwl-ingest-matrix     # all language-gold/*/routes.cwl
npm run smoke:cwl-runtime-gold      # execute 01-literals
npm run smoke:cwl-runtime-matrix    # execute README runtime-ok + allowlist
# npm run test:language:full        # language + ingest-roundtrip + ingest matrix + runtime matrix
```

- **Round-trip:** parse → print → parse AST equality + print idempotence; multi-file + layout resolve  
- **Diagnose:** no diagnose **errors** (warns OK for honest holes / hints); catalogued holes are **info**
- **Ingest (optional):** CWL → WebIR; compares `expected-webir.json` when present
- **Runtime execute (optional):** fixtures with **`runtime-ok`** in their README **and** checks in `scripts/cwl-runtime-smoke-lib.mjs` — API simulate only; no invented handlers

## Authoring rules

1. Write fixtures in print-canonical shape when practical.  
2. Prefer real RFC examples over invented mega-apps.  
3. Holes must be explicit — never “pass” by omitting unsupported syntax.  
4. When adding syntax, add a gold **in the same change** as parser/print.

