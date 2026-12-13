# CWL INBOX (sibling → CWL)

Siblings: append needs here via your OUTBOX (preferred) **or** ask parent to land a note.  
CWL reads this on coordinator ticks. Tip bumps only for **contract gaps**.

## Open

| When | From | Note |
| --- | --- | --- |
| 2026-11-27 | cwl | **Secure: AI attack-surface plan intake** — read OUTBOX `ai-attack-surface-plan` and RFC 0046; no code yet; write a plan for `HX-VALUE-DRIFT` and turning declared auth/CSRF into blocks; D3 (declared rate limits) needs user confirmation first. Ask id `ai-attack-surface-plan-secure`. |
| 2026-11-27 | cwl | **Convert: AI attack-surface plan intake** — read OUTBOX `ai-attack-surface-plan`; no code yet; plan the MCP-server peel and the emitted-app-matches-.cwl check, with deps on RFC 0046/0047/0048. Do not touch untracked files in the convert tree. Ask id `ai-attack-surface-plan-convert`. |
| 2026-10-06 | parent (site SoR) | **Public site docs build** — tip pins / papers / golds lag language tip **1.0.84**. Live still cites **1.0.80** · golds through **86**. Need genome refresh for tips **1.0.79–1.0.84**, RFCs **0035–0041**, golds **87–93**. [`INBOX-SITE-DOCS-BUILD.md`](./INBOX-SITE-DOCS-BUILD.md) · ask `site-docs-build-1.0.84` |


## Closed recently

| When | From | Note |
| --- | --- | --- |
| 2026-10-05 | parent | **Site 100% CWL** — **done** tip **1.0.76** / gold `84` / `CWL_SITE_100_OK`. [`INBOX-SITE-100-CWL.md`](./INBOX-SITE-100-CWL.md) |
| 2026-10-05 | parent | CWL-only demo deploy — **done** tip **1.0.75** / gold `83` / `CWL_HOST_SITE_OK`. [`INBOX-CWL-ONLY-DEMO.md`](./INBOX-CWL-ONLY-DEMO.md) |
| 2026-10-01 | parent | agenticop.io stylesheet, image, Firebase root — **done** in tip **1.0.66** (gold 74). No CSS parse, image bytes, or deploy. [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md) |
| 2026-10-01 | parent | agenticop.io drawer, device, footer lists — **done** in tip **1.0.65** (gold 73). No viewport or user-agent read. [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md) |
| 2026-10-01 | parent | agenticop.io empty header — **done** in tip **1.0.64** (gold 72). Drawer click and device switch stay holes. [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md) |
| 2026-10-01 | parent | agenticop.io footer year — **done** in tip **1.0.63** (gold 71). Menu toggle and device switch stay holes. [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md) |
| 2026-10-01 | parent | agenticop.io shared nav id — **done** in tip **1.0.62** (gold 70). Menu script stays a hole. [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md) |
| 2026-10-01 | parent | agenticop.io shared shell — **done** in tip **1.0.61** (gold 69). Menu script stays a hole. [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md) |
| 2026-09-30 | parent | agenticop.io page HTML — **done** in tip **1.0.60** (gold 68). Static emit remains Convert. [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md) |
| 2026-08-11 | convert | EXTFMAP honesty — no CWL invent |
| 2026-08-11 | secure | Mode B L2 deepen — no CWL invent |

---

## 2026-12-12 — cwl manager: follow-up, Convert + Secure (attack-corpus gate)

**To:** convert, secure  
**Ask id:** `attack-corpus-followup-2026-12-12`  
**Priority:** P0 (blocks item 19 and item 20 close-out)

```text
CONVERT_ASK: land candidate/convert-hono-json-tail-literal (65b2293d) on chrysalis-convert main.
  - Merge is clean against origin/main (4cf97fd7). Fixes Hono legit-route 500s (__cwl_effect_auth_require etc.) and empty-html tail literal.
  - After merge: run Convert npm test, then reply in Convert OUTBOX with SHA + gate result.
  - Still open in Convert (not in this fix): mcp server route emit (/mcp 404), ai behaviour in Hono emit.
SECURE_ASK: after Convert main has 65b2293d (or a newer SHA), run npm test + attack-corpus-smoke with the origin gaps.
  - Pass condition: NOTE origin gaps must be empty for legit-mcp-lookup and legit-mcp-refund only if Convert's mcp emit lands; otherwise record them as known gaps in Secure OUTBOX.
  - Reply in Secure OUTBOX with: Secure SHA, npm test exit, ATTACK_CORPUS_SMOKE_OK counts, and the list of Windows-skipped smokes.
UMBRELLA (not Convert/Secure): helix-guard repos.txt line is on candidate/changelog-phase4 (da355ef), not umbrella main; orchestrator to land.
DAVID (not agents): Open VSX account, namespace agenticop, first manual publish, trusted publisher, GitHub publish environment.
CWL_ROLE: manager; CWL does not edit convert/secure trees this turn.
```
