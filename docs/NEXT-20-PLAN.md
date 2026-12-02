# Next 20 steps (2026-12-01)

Source: the open rows of the AI-attack table (enforce declared auth/CSRF, enforce declared rates, code-vs-CWL drift), the RFC 0046–0048 follow-through (runtime, editor, docs, tip, pins, peels), and leftover hygiene (Secure full test, WebIR 3.4/3.5, `loadEmitter`).
Value shapes (0046), the `ai` effect (0047) and MCP (0048) already landed; this plan makes them enforced end to end.

Rules: holes over invention. Every language change ships an RFC and a gold. Each pillar edits only its own tree. Workers push `candidate/*`; the manager merges to `main`.

## CWL (language)

- [ ] 1. RFC-0049: enforce semantics for declared `auth` and `csrf` (what a runtime or firewall must reject, with reason codes) + gold
- [ ] 2. RFC-0050: `rate.limit` key and window semantics for enforcement (declared only, never learned) + gold
- [x] 3. RFC-0051 + `cwl drift`: compare an app's code surface (ingested to WebIR) with its `.cwl`; report added routes, dropped auth, changed shapes + gold
- [ ] 4. `runtime-cwl` enforces value shapes (400 with reason) + test
- [ ] 5. `runtime-cwl` enforces declared auth, CSRF and rate limits + test
- [ ] 6. LSP / editor grammar covers RFC 0046–0051 (highlight + diagnostics) + VSIX build
- [ ] 7. `CWL.md` / `CWL-HOWTO.md` sections for RFC 0046–0051
- [ ] 8. Tip `1.0.89`: LANGUAGE_VERSION, package version, tag, BOARD, OUTBOX tip ask

## Convert

- [ ] 9. Sync and pin CWL `1.0.89`
- [ ] 10. OpenAPI peel emits value shapes from parameter / body schemas
- [ ] 11. MCP peel: TypeScript MCP SDK servers (`server.tool(...)` with zod) → CWL MCP dialect
- [ ] 12. Hono / Fastify emit enforce declared value shapes
- [ ] 13. WebIR hygiene: keep `workspace:*` consumers green (3.4), retire PHP_converter leftovers (3.5), make `shared.loadEmitter` cwd-independent

## Secure

- [ ] 14. Full `npm test` green
- [ ] 15. HX-AUTH / HX-CSRF: turn cutover notes for declared auth and CSRF into blocks
- [ ] 16. HX-RATE: enforce declared `rate.limit` per RFC-0050
- [ ] 17. HX-CODE-DRIFT: block or hole when the deployed surface drifts from `.cwl` (uses `cwl drift`)
- [ ] 18. Pin CWL `1.0.89`

## Cross-pillar

- [ ] 19. Attack-corpus gate: one real sample app (value shapes, auth, `ai` route, MCP tool) → Convert emit → Secure enforce; injection, auth bypass, unlisted tool and leak attempts are blocked, legit traffic passes
- [ ] 20. Close-out: BOARD / HEARTBEAT updated, all three `main` branches pushed and in sync
