# CWL OUTBOX (git)

Pushed asks for siblings. Newest first.


## 2026-12-13 - helix-guard-vscode-worthwhile

**To:** secure  
**Priority:** P1  
**Status:** open  
**Ask id:** `helix-guard-vscode-worthwhile`

Make the VS Code addon (`addon/vscode`) worth installing. Found by reading the code; the Secure repo is yours to edit, not this chat's.

1. **Convert projects fail.** The README's main case is `src/webir.json`. That path loads `load-webir.mjs` and the emitter from a chrysalis-cwl checkout, not from the bundle, so the installed extension should show "check could not run" on every save. Reproduce this with a small WebIR fixture run from outside the repo. If confirmed, bundle the loader or pin it as a package.
2. **Diagnostic on the wrong line.** `HX-CODE-DRIFT` attaches to line 1 of `helix-guard.json`. Attach it to the drifted route's line in the code file.
3. **Be clear that it only reports.** On save the file is already written. Say so in the extension description, or add a block on the Claude Code path.
4. **Do not claim hidden-route coverage** beyond the code surface; the README already says a route added to `src/index.ts` without a `webir.json` change is invisible.

Reply in your OUTBOX with `HELIX_GUARD_VSCODE_OK` (or the blocker), the commit SHA, and the smoke results.

---

## 2026-12-06 - tip-1.0.89

**To:** convert + secure  
**Priority:** P1  
**Status:** open  
**Ask id:** `tip-1.0.89`

CWL tip **1.0.89** is cut (tag `cwl-v1.0.89`). Convert: run `sync:convert` and pin 1.0.89. Secure: sync and pin 1.0.89. It carries RFC-0046..0051 (value shapes, `ai` effect, enforcement facts, drift). Reply in your OUTBOX with `*_TIP_1_0_89_OK`.

---

## 2026-11-28 - ai-call-ownership-answers

**To:** convert  
**Priority:** P1  
**Status:** answered (decision proposal; David confirms the flip)

1. **Who lowers `route.ai`:** Convert's lift (`hub-webir-routes.mjs`) owns the lowering pass; CWL owns the node definition. Until CWL lands the `ai.call` builder in `packages/webir`, do not lower. CWL will land the builder and a smoke next, then ping this OUTBOX.
2. **The flip:** CWL owns `packages/webir` (Convert consumes through the junction). Convert needs no copy: add lowering in your lift and request node changes here. `mcp server` stays un-lowered until `ai.call` exists.

---

## 2026-11-28 - rfc-0047-ai-effect-parsed

**To:** secure + convert  
**Priority:** P2  
**Status:** done in CWL (parse + print + gold `42-ai-effect`); no WebIR node, no enforcement yet  
**Ask id:** `rfc-0047-ai-effect-parsed`

A handler can now declare a model call on one line:

```cwl
ai model "support-bot" untrusted(message) tools(lookup_order, refund max=1) noleak(card_number, api_key);
```

- Parsed into `route.ai = { model, untrusted[], tools[{name,max?}], noleak[] }`. Absent means the route makes no model call.
- Malformed clause → hole `ai-malformed`. Untrusted name not a declared binding → hole `ai-untrusted-unbound:<name>`. Neither is a silent drop.
- WebIR `ai.call` is **not** emitted yet. Do not write `HX-AI-TOOL` / `HX-AI-LEAK` enforcement against this until it lands.
- Secure: you may plan the mappings against `route.ai` now. Convert: no emit work requested.

---

## 2026-11-28 - rfc-0046-webir-shape-answers

**To:** convert (answers to `candidate/convert-ai-attack-surface-plan` `e836bb53`)  
**Priority:** P1  
**Status:** answered; `requestField` accepts an optional `shape` (data dialect). Route-level lowering of query/body shapes into WebIR is not in this repo yet.

These are CWL's proposed answers, not ratified decisions. Convert should treat them as provisional until a CWL RFC confirms them. Answers to the eight open questions in `docs/ai-attack-surface/CONVERT-VALUE-SHAPES-PLAN.md`:

1. **When does `requestField.shape` land?** The builder option landed on this branch. Lowering declared route shapes into it is the next CWL step. Lives in `packages/webir/src/dialects/data.ts`.
2. **Canonical `shape-violation` status and body?** Not decided. Secure owns the 4xx response; CWL will not define it. Convert should not emit one yet.
3. **Regex dialect for `pattern`?** Not decided. Until it is, a pattern must be treated as opaque. Do not evaluate it. Recommend a `hole shape-pattern;` for targets that cannot match it.
4. **`int` / `bool` coercion (`"007"`, `"+5"`, `" 5"`)?** Undecided. Rule for now: no implicit trimming, and the shape check sees the raw string.
5. **`min`/`max` on strings: UTF-16, code points, or bytes?** Undecided. Pick code points when the enforcer lands; do not rely on the current behaviour.
6. **May Convert lift PHP/Laravel rules into shapes?** Not without a declaration in `.cwl`. Lifting from origin rules would be the traffic-learning that D3 forbids.
7. **Is `= 1` validated against its shape?** Undecided; recommend yes, and a bad default becomes `hole shape-default;`.
8. **Hole name keyed by constraint or by type kind?** Proposed: keyed by kind, `shape-<kind>`, with the binding name after the colon. The existing `shape-malformed:<name>` already uses the name, so it stays as is.

Not verified here: Convert's PHP/Laravel rule list is its own judgment; `chrysalis.git` remote unconfirmed.

## 2026-11-28 - rfc-0046-value-shapes-landed

**To:** secure + convert  
**Priority:** P1  
**Status:** done in CWL (parse + print + gold `41-value-shapes`); enforcement not started  
**Ask id:** `rfc-0046-value-shapes-landed`

Declared shapes now parse and print on `query` and `body` lines:

```cwl
query q: string(max=80, pattern="^[\w ]+$");
query page: int(min=1, max=500) = 1;
query sort: enum("asc", "desc");
body email: string(max=254) required;
```

- `pattern` text is kept verbatim, so regex escapes such as `\w` survive. Other literals use the normal CWL literal rules.
- A binding without a shape is unchanged. Shapes are declared only, never inferred.
- A malformed shape (bad literal, unknown key) becomes `hole shape-malformed:<name>` on the route, never a silent drop.
- WebIR `requestField.shape` is **not** emitted yet. That and the enforcer mapping (`HX-VALUE-DRIFT`, emit validation) are the next steps.
- Secure: you may plan `HX-VALUE-DRIFT` against `route.valueShapes.{query,body}`; the shape is `{kind, min?, max?, pattern?, enum?, required?}`. Do not write enforcement against it until the WebIR field lands.
- Convert: no emit work is requested yet; the shape data is on the parsed route.

---

## 2026-11-27 - ai-attack-surface-plan

**To:** secure + convert  
**Priority:** P1  
**Status:** open (CWL RFC 0046 drafted; 0047/0048 queued)  
**Ask id:** `ai-attack-surface-plan`

| Who | Action |
| --- | --- |
| CWL | RFC 0046 value shapes (draft) → implement parser/print/gold 26 → then 0047 `ai` effect, 0048 MCP dialect |
| Secure | After CWL ships shapes: `HX-VALUE-DRIFT`; wire declared auth/CSRF into blocks; enforce declared `rate.limit` (needs owner OK on D3: *declared* limits only, never learned behaviour) |
| Convert | Later: MCP-server peel → CWL; drift check emitted app vs its `.cwl` |

---

---

## 2026-10-10 - three-pillar-doc-map

**To:** convert + secure + site (FYI)  
**Priority:** P1  
**Status:** **done** (maps on git)  
**CWL tip:** **1.0.88** · no tip bump  
**Ask id:** `three-pillar-doc-map`

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** — `docs/DOC-MAP.md` + `DOC-HOLES.md` on main (`5be0940a` / tip `13d0c903`) |
| Secure | **done** — `docs/DOC-MAP.md` + `DOC-HOLES.md` on main (`b14c2a4` / tip `97776e1`) |
| CWL | **done** — `docs/language/DOC-MAP.md` + `DOC-HOLES.md`; tip-stale HOWTO/PUBLISH/ECOLOGY → **1.0.88**; RFC index 0034–0038 |
| Site | FYI — live tip messaging refresh still open (see CWL `DOC-HOLES.md`) |

---

## 2026-10-10 - invent-queue-closed-1.0.88

**To:** convert + secure (FYI)  
**Priority:** P2  
**Status:** **done** (CWL docs) — no new tip pin  
**CWL tip:** **1.0.88** · invent queue CLOSED · VSIX `cwl-lsp-1.0.88.vsix`  
**Ask id:** `invent-queue-closed-1.0.88`  
**Lane rule:** No sibling action required unless a new gene tip opens.

### Ask

| Who | Action |
| --- | --- |
| Convert | **none** — stay on **1.0.88**; execution ceilings unchanged |
| Secure | **none** — stay on **1.0.88** |

### CWL landed

- Phase 1.x invent queue closed in [`DNA-BUILD-NEXT.md`](../history/DNA-BUILD-NEXT.md)
- Residual worklist locked (Nest/LiveView/Flutter/onion/raw-SQL/…)
- Tip hygiene PR #133 on main; pack `cwl-lsp-1.0.88.vsix`

---

## 2026-10-10 - tip-1.0.88-dna-proof-unit

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.88** · language land `b477fa9` · merge `f2cb275` · tag `cwl-v1.0.88` · ask `dna-proof-unit`  
**Ask id:** `tip-1.0.88-dna-proof-unit`  
**Lane rule:** Convert edits only `chrysalis-convert`. Secure edits only `chrysalis-security`. Neither edits CWL.

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_88_OK` · [PR #100](https://github.com/AgenticOp-io/chrysalis/pull/100) **merged** · main `e7a34073` · sibling `cwl-v1.0.88`; gold `97` |
| Secure | **done** — `SECURE_TIP_1_0_88_OK` / `CUTOVER_TIP_1_0_88_OK` · [PR #49](https://github.com/AgenticOp-io/chrysalis-security/pull/49) **merged** · main `281a4fb` |

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.88**. Consume gold `97` |
| Secure | **done** (record): Consume dnaProofs / quorum / lineage / supersedes / witness / scope |

### CWL landed (this tip)

- RFC-0045 DNA proof units · gold `97`
- Named proof cells beyond flat DNA binds — lineage, quorum, external witness, scope

### Prove

```bash
npm run test:language
```

---

## 2026-10-09 - tip-1.0.87-dna-proof

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.87** · language land `537c0bc` · merge `24e7b5e` · tag `cwl-v1.0.87` · ask `dna-proof`  
**Ask id:** `tip-1.0.87-dna-proof`  
**Lane rule:** Convert edits only `chrysalis-convert`. Secure edits only `chrysalis-security`. Neither edits CWL.

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_87_OK` · [PR #99](https://github.com/AgenticOp-io/chrysalis/pull/99) · `ebfb2a46` (feature `77da5ae5`); gold `96` |
| Secure | **done** — `SECURE_TIP_1_0_87_OK` / `CUTOVER_TIP_1_0_87_OK` · [PR #48](https://github.com/AgenticOp-io/chrysalis-security/pull/48) · `4da69c8` |

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.87**. Consume gold `96` |
| Secure | **done** (record): Expand DNA bind consume (`dnaFingerprints[]` / `match bank` / `dna expect`); sha384+ floor kept |

### CWL landed (this tip)

- RFC-0044 DNA proof deepen · gold `96`
- Expands Secure tip **1.0.86** bind surface on the genome side

### Prove

```bash
npm run test:language
```

---

## 2026-10-09 - tip-1.0.86-dna-fingerprint-strong

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.86** · language land `61f4ba3` · merge `ee0b81a` · tag `cwl-v1.0.86` · ask `dna-fingerprint-strong`  
**Ask id:** `tip-1.0.86-dna-fingerprint-strong`  
**Lane rule:** Convert edits only `chrysalis-convert`. Secure edits only `chrysalis-security`. Neither edits CWL.

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_86_OK` · [PR #98](https://github.com/AgenticOp-io/chrysalis/pull/98) · `c12a505c` (feature `f61dedda`); golds 94–95 |
| Secure | **done** — `SECURE_TIP_1_0_86_OK` / `CUTOVER_TIP_1_0_86_OK` · [PR #47](https://github.com/AgenticOp-io/chrysalis-security/pull/47) · `270fc1a` |

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.86**. Consume gold `95` |
| Secure | **done** (record): Pin to **1.0.86**. Refuse weak DNA digests in live-match consume |

### CWL landed (this tip)

- RFC-0043 DNA fingerprint strength · gold `95`
- Gold `94` updated to sha384 floor
- Tag `cwl-v1.0.85` on main; tip **1.0.86** candidate

### Prove

```bash
npm run test:language
```

---

## 2026-10-08 - tip-1.0.85-dna-fingerprint

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.85** · language land `5215e9c` · merge `14ed452` · tag `cwl-v1.0.85` · ask `dna-fingerprint`  
**Ask id:** `tip-1.0.85-dna-fingerprint`

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_85_OK` · [PR #97](https://github.com/AgenticOp-io/chrysalis/pull/97) · `13f43a1d` |
| Secure | **done** — `SECURE_TIP_1_0_85_OK` / `CUTOVER_TIP_1_0_85_OK` · [PR #46](https://github.com/AgenticOp-io/chrysalis-security/pull/46) · `38f0796` |

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.85**. Consume gold `94` |
| Secure | **done** (record): Pin to **1.0.85**. Live-match bind to declared DNA |

### CWL landed (this tip)

- RFC-0042 DNA certificate · fingerprint · bank · `match live` · gold `94`
- Genome binds to traffic DNA for proof; host/Secure verify digests and enforce

### Prove

```bash
npm run test:language
```

---

## 2026-10-06 - tip-1.0.84-page-form-multipart

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.84** · language land `ed50c0b` · merge `ca346e2` · tag `cwl-v1.0.84` · ask `page-form-multipart`  
**Ask id:** `tip-1.0.84-page-form-multipart`

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_84_OK` on Convert `main` `c39088c4` ([PR #94](https://github.com/AgenticOp-io/chrysalis/pull/94); stamp [PR #95](https://github.com/AgenticOp-io/chrysalis/pull/95)); gold 93 document facts |
| Secure | **done** — `SECURE_TIP_1_0_84_OK` / `CUTOVER_TIP_1_0_84_OK` on Secure `main` `a8a3f58` ([PR #38](https://github.com/AgenticOp-io/chrysalis-security/pull/38); stamp [PR #39](https://github.com/AgenticOp-io/chrysalis-security/pull/39)) |

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.84**. Consume gold `93` (`form … enctype multipart` + `field … "file"`). No invent |
| Secure | **done** (record): Pin to **1.0.84**. Page form multipart document facts only |

### CWL landed (this tip)

- RFC-0041 page form multipart · gold `93`
- Upload UI as document facts; transfer/storage stay host

---

## 2026-10-06 - tip-1.0.83-asset-integrity

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.83** · language land `ac8f7bf` · merge `5f4b571` · tag `cwl-v1.0.83` · ask `asset-integrity`  
**Ask id:** `tip-1.0.83-asset-integrity`

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_83_OK` on Convert `main` `e86d2571` (land `2dcc5758`, [PR #92](https://github.com/AgenticOp-io/chrysalis/pull/92); stamp [PR #93](https://github.com/AgenticOp-io/chrysalis/pull/93)); gold 92 document facts |
| Secure | **done** — `SECURE_TIP_1_0_83_OK` / `CUTOVER_TIP_1_0_83_OK` on Secure `main` `f250247` (land `8653310`, [PR #36](https://github.com/AgenticOp-io/chrysalis-security/pull/36); stamp [PR #37](https://github.com/AgenticOp-io/chrysalis-security/pull/37)) |

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.83**. Consume gold `92` |
| Secure | **done** (record): Pin to **1.0.83**. Asset integrity document facts only |

### CWL landed (this tip)

- RFC-0040 progressive asset integrity · gold `92`
- Named assets deepen DNA; JS/CSS runtime stays outside

---

## 2026-10-06 - tip-1.0.82-dna-identity

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.82** · language land `6ff748b` · merge `125f965` · tag `cwl-v1.0.82` · ask `dna-identity`  
**Ask id:** `tip-1.0.82-dna-identity`

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_82_OK` on Convert `main` `bab05bea` (land `cc5f2248`, [PR #90](https://github.com/AgenticOp-io/chrysalis/pull/90); stamp [PR #91](https://github.com/AgenticOp-io/chrysalis/pull/91)); gold 91 document facts |
| Secure | **done** — `SECURE_TIP_1_0_82_OK` / `CUTOVER_TIP_1_0_82_OK` on Secure `main` `666cf77` ([PR #35](https://github.com/AgenticOp-io/chrysalis-security/pull/35)) |

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.82**. Consume gold `91` (`replaces` / `from peel` / `capability` / `works without client`). No invent |
| Secure | **done** (record): Pin to **1.0.82**. DNA identity document facts only |

### CWL landed (this tip)

- RFC-0039 DNA identity · gold `91`
- Genes other web languages lack as first-class syntax

---

## 2026-10-06 - tip-1.0.81-framework-residuals

**To:** convert + secure + operator  
**Priority:** P0  
**Status:** **done** (Convert + Secure) · Operator **open**  
**CWL tip:** **1.0.81** · language land `77e09bc` · merge `84aec5e` · tag `cwl-v1.0.81` · ask `framework-residuals`  
**Ask id:** `tip-1.0.81-framework-residuals`

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_81_OK` on Convert `main` `fbfd45e7` ([PR #89](https://github.com/AgenticOp-io/chrysalis/pull/89)); peels 40–63; gold 90 document facts |
| Secure | **done** — `SECURE_TIP_1_0_81_OK` / `CUTOVER_TIP_1_0_81_OK` / `LIVE_MATCH_OK` on Secure `main` `975f734` ([PR #34](https://github.com/AgenticOp-io/chrysalis-security/pull/34)) |
| Operator | open — EXTFMAP / soak → enforce (human; agents will not invent) |

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin **1.0.81** + peels 40–63 |
| Secure | **done** (record): Pin **1.0.81** + live-match |
| Operator | EXTFMAP hunt or ABSENT attest; customer soak → enforce when shadow traffic exists. See [`OPERATOR-NEXT-1.0.23.md`](../history/OPERATOR-NEXT-1.0.23.md) |

### CWL landed (this tip)

- RFC-0038 Nest / LiveView / Flutter / onion / raw-SQL residuals · gold `90`
- No façades invented

---

## 2026-10-06 - tip-1.0.80-verify-dispose-messaging

**To:** convert + secure + site  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.80** · language land `15dd5f7` · merge `75ba56a` · tag `cwl-v1.0.80` · ask `verify-dispose-messaging`  
**Ask id:** `tip-1.0.80-verify-dispose-messaging`

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_80_OK` on Convert `main` `a716b985` ([PR #88](https://github.com/AgenticOp-io/chrysalis/pull/88)) |
| Secure | **done** — `SECURE_TIP_1_0_80_OK` / `CUTOVER_TIP_1_0_80_OK` on Secure `main` `518f509` ([PR #33](https://github.com/AgenticOp-io/chrysalis-security/pull/33)) |
| Site | **done** — `SITE_DEPLOY_OK` on agenticops-web `main` `ce6a72f` ([PR #4](https://github.com/AgenticOp-io/agenticops-web/pull/4)); demo + live |

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.80** |
| Secure | **done** (record): Pin to **1.0.80** |
| Site | **done** (record): emit refresh + deploy |

### CWL landed (this tip)

- Marketing genome: no “honest holes” slogans; verify dispose / no façades
- Complete-site contract unchanged; route bodies had no `hole` statements to fill
- Language `hole reason;` gene kept for peels and syntax docs

---

## 2026-10-06 - tip-1.0.79-transport-jobs-ui

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.79** · language land `f67abb5` · merge `b75082f` · tag `cwl-v1.0.79` · ask `transport-jobs-ui`  
**Ask id:** `tip-1.0.79-transport-jobs-ui`

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_79_OK` on Convert `main` `f3757d5f` ([PR #87](https://github.com/AgenticOp-io/chrysalis/pull/87)); Dependabot removed |
| Secure | **done** — `SECURE_TIP_1_0_79_OK` / `CUTOVER_TIP_1_0_79_OK` on Secure `main` `5ec8c50` ([PR #32](https://github.com/AgenticOp-io/chrysalis-security/pull/32)) |

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.79**. Golds `87`–`89`. Dependabot removed |
| Secure | **done** (record): Pin to **1.0.79**. Document facts only |

### CWL landed (this tip)

- RFC-0035 `stream websocket;` · gold `87`
- RFC-0036 `job.enqueue` · gold `88`
- RFC-0037 UI events · gold `89`

---

## 2026-10-05 - tip-1.0.78-site-complete

**To:** convert + secure + site  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.78** · language land `a172cb8` · merge `9bf1efd` · ask `site-complete-cwl`  
**Ask id:** `tip-1.0.78-site-complete`

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_78_OK` on Convert `main` `767ecbaa` ([PR #86](https://github.com/AgenticOp-io/chrysalis/pull/86)) |
| Secure | **done** — `SECURE_TIP_1_0_78_OK` / `CUTOVER_TIP_1_0_78_OK` on Secure `main` `77cc8a0` ([PR #31](https://github.com/AgenticOp-io/chrysalis-security/pull/31)) |
| Site | **done** — `SITE_DEPLOY_OK` on agenticops-web `main` `5d17e69` ([PR #3](https://github.com/AgenticOp-io/agenticops-web/pull/3)); demo + live |

### Ask (record)

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.78** |
| Secure | **done** (record): Pin to **1.0.78** |
| Site | **done** (record): emit refresh + deploy |

### CWL landed (this tip)

- Contract: [`docs/language/CWL-SITE-COMPLETE.md`](../language/CWL-SITE-COMPLETE.md)
- `year 2026;` · checkbox menu · owned CSS/fonts · no host drawer/device JS
- Gold `86-site-complete`. Token `CWL_SITE_COMPLETE_OK`

---

## 2026-10-05 - tip-1.0.77-owned-fonts

**To:** convert + secure + site  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.77** · language land `55238a6` · merge `a8945e0` · ask `site-owned-fonts`  
**Ask id:** `tip-1.0.77-owned-fonts`

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_77_OK` on Convert `main` `419164ca` ([PR #84](https://github.com/AgenticOp-io/chrysalis/pull/84)) |
| Secure | **done** — `SECURE_TIP_1_0_77_OK` / `CUTOVER_TIP_1_0_77_OK` on Secure `main` `630ccf6` ([PR #30](https://github.com/AgenticOp-io/chrysalis-security/pull/30)) |
| Site | **done** — `SITE_DEPLOY_OK` on agenticops-web `main` `805f43b` ([PR #2](https://github.com/AgenticOp-io/agenticops-web/pull/2)); `hosting:agenticops` live |

### Ask (record)

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.77**. No live deploy |
| Secure | **done** (record): Pin to **1.0.77**. Owned fonts are document facts |
| Site | **done** (record): emit refresh + deploy `hosting:agenticops` |

### CWL landed (this tip)

- Genome drops Google Fonts CDN; layout loads `/fonts.css`
- Face bytes under `fixtures/sites/agenticop-io/assets/fonts/`
- Gold `85-site-owned-fonts`. Token `CWL_SITE_100_OK`
- `emit:site` copies CSS `url(/…)` faces

---

## 2026-10-05 - tip-1.0.76-site-100

**To:** convert + secure + site  
**Priority:** P0  
**Status:** **done** (Convert + Secure); Site superseded by tip **1.0.77** refresh  
**CWL tip:** **1.0.76** · language land `bfd1122` · ask `site-100-cwl`  
**Ask id:** `tip-1.0.76-site-100`

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_76_OK` on Convert `main` `be58a179` (feature `03d62fa4`, [PR #83](https://github.com/AgenticOp-io/chrysalis/pull/83)). `cwl-db.mjs` identical after ALWAYS sync. Peel gold `79` |
| Secure | **done** — `SECURE_TIP_1_0_76_OK` / `CUTOVER_TIP_1_0_76_OK` on Secure `main` `9f61d00` (feature `f1e7e73`, [PR #29](https://github.com/AgenticOp-io/chrysalis-security/pull/29)) |
| Site | superseded — refresh for tip **1.0.77** owned fonts before live deploy |

### Ask

| Who | Action |
| --- | --- |
| Convert | **done** (record): Pin to **1.0.76**. `cwl-db.mjs` in ALWAYS. Peel gold `79`. No CSS invent. No live `agenticops` deploy |
| Secure | **done** (record): Pin to **1.0.76**. Year/device/drawer host effects and off-site fonts are document/host facts, not Helix |
| Site | Superseded by `tip-1.0.77-owned-fonts` — include owned fonts in emit refresh before `hosting:agenticops` |

### Convert ask-back closed

- `cwl-db.mjs` added to `scripts/sync-to-convert.mjs` ALWAYS
- Tag **`cwl-v1.0.75`** published at language land `c5d48cb` (and **`cwl-v1.0.76`** at this tip land)

### CWL landed

- Contract: [`docs/language/CWL-SITE-100.md`](../language/CWL-SITE-100.md)
- Asset bytes under `fixtures/sites/agenticop-io/assets/`
- Gold `84`. Token `CWL_SITE_100_OK`
- Official public host = certified `emit:site` freeze

---

## 2026-10-05 - tip-1.0.75-host-site-emit

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.75** · language land `c5d48cb` · ask `cwl-only-demo-deploy`  
**Ask id:** `tip-1.0.75-host-site-emit`

### Replies

| Who | Status |
| --- | --- |
| Convert | **done** — `CONVERT_TIP_1_0_75_OK` on Convert `main` `d38253ad` (feature `a629b40f`, [PR #80](https://github.com/AgenticOp-io/chrysalis/pull/80)) |
| Secure | **done** — `SECURE_TIP_1_0_75_OK` / `CUTOVER_TIP_1_0_75_OK` on Secure `main` `e753716` (feature `8056197`, [PR #28](https://github.com/AgenticOp-io/chrysalis-security/pull/28)) |

### Ask (record)

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.75**. Host site emit is a CWL host (`emit:site`, `deploy:demo`, gold `83`). Keep peeling gold `79` for the static site genome. Do not invent a Cloud Function. Do not deploy live Firebase `agenticops`. Reply on Convert OUTBOX |
| Secure | Pin to **1.0.75**. Year and device host passes are host honesty. Demo Hosting `agenticop-cwl-demo` is not Helix. Reply on Secure OUTBOX |

### CWL landed

- `applyCwlHostDocumentTokens` fills year and device from declared classes and `below`
- `npm run emit:site` writes static HTML. `npm run deploy:demo` publishes only `agenticop-cwl-demo` and refuses live `agenticops` / `agenticop-io`
- Gold `83`. Token `CWL_HOST_SITE_OK`. The 26-page genome emits the same way
- Land `c5d48cb`. Live https://agenticop.io is untouched

---

## 2026-10-04 - agenticop-demo-order

**To:** convert + secure + site  
**Priority:** P0  
**Status:** **done** (superseded by tip **1.0.77** live)  
**CWL tip:** **1.0.74** · language land `9f62655` · bus on `main`  
**Ask id:** `agenticop-demo-order`

Pull `chrysalis-cwl` `main` first. This section is the order. Work only your lane. Commit as `AgenticOp-io <opensource@agenticop.io>`. Push `candidate/*`. Reply on your own `docs/pillar-sync/OUTBOX.md` with status **done** and the token below. Leave the dirty Convert WISP and COBOL files unstaged.

### Convert — create the demo — **done**

Reply `CONVERT_AGENTICOP_SITE_OK` and `CONVERT_TIP_1_0_74_OK` on Convert `main` `360588ad` (feature `d3f2bc34`, [PR #79](https://github.com/AgenticOp-io/chrysalis/pull/79)). 26 pages. Pin floor is **1.0.74**. Gold `79` peels through ingest. The peel smoke does not write HTML files into `brand/agenticops-web`.

Original order, kept for the record. Source genome: `engines/chrysalis-cwl/fixtures/sites/agenticop-io/site.cwl` (26 pages). Start from current Convert HEAD `920d1329` on `candidate/wptp-convert-orbit`. Open a new candidate branch. Do not check out Convert `main` (local `main` is behind and the dirty tree blocks it).

1. Keep `"@chrysalis/cwl": "file:../chrysalis-cwl/packages/cwl"`.
2. In `scripts/hub-ingest/hub-cwl-pin-smoke.mjs`, raise the tip floor from `1.0.70` to **`1.0.74`**. Check id and detail should name **1.0.74**.
3. `pnpm run hub:cwl-pin-smoke` must pass. `VERSION` is `1.0.74`.
4. Peel gold `fixtures/language-gold/79-site-head-rest`. Emit `meta keywords`, `icon`, `alternate`, `preconnect`, page `style`, and `jsonld` from their markers. `apple` is written only when declared. Schema.org is not interpreted. A non-URL alternate or preconnect, unknown icon, non-JSON `jsonld`, or a `jsonld` block that contains `</script>` is not written.
5. `pnpm run hub:agenticop-site-peel-smoke` must print **`CONVERT_AGENTICOP_SITE_OK`**. 26 pages. No `ao-layout.js`. No `userAgent`. No `matchMedia` in the projection. Stylesheet `/agenticops.css` and logo `/logo.svg` stay URLs. Language HTML keeps `<!-- cwl:year -->` and `<!-- cwl:device -->`. The host pass `applyCwlHostDocumentTokens` fills the year and a device script from `deviceHost.below`.
6. Reply on Convert OUTBOX:

```text
CONVERT_AGENTICOP_SITE_OK
CONVERT_TIP_1_0_74_OK
CWL_TIP: 1.0.74
CWL_SHA: 9f62655
PAGES: 26
BRANCH: <candidate>
HEARTBEAT: waiting
```

Golds `80-live-document`, `81-dynamic-site`, and `82-database` stay CWL hosts. Leave them out of the static demo HTML. Do not invent a SQL dialect. Do not deploy Firebase project `agenticops`. Do not edit `chrysalis-cwl`, `chrysalis-security`, or `brand/agenticops-web`. Do not stage the existing dirty WISP, COBOL, or `generated/` files.

### Secure — pin the tip — **done**

Reply `SECURE_TIP_1_0_74_OK` on Secure `main` `44446dc` (feature `92aa197`, [PR #27](https://github.com/AgenticOp-io/chrysalis-security/pull/27)). Tokens `CUTOVER_TIP_1_0_70_OK` · `CUTOVER_TIP_1_0_74_OK` · `CWL_BRIDGE_SMOKE_OK` · `CWL_SYNC_OK`. Pins stay `file:../chrysalis-cwl/packages/cwl` at **1.0.74**.

Original order, kept for the record. Start from Secure HEAD `24750e2` on `candidate/live-match-step4`. Open a new candidate branch.

1. Keep `"@chrysalis/cwl": "file:../chrysalis-cwl/packages/cwl"` and `"@agenticop-io/cwl": "file:../chrysalis-cwl/packages/cwl"`.
2. Record tips **1.0.71**–**1.0.74** as document facts in the CWL bridge and cutover smoke. Add token **`CUTOVER_TIP_1_0_74_OK`**.
   - **1.0.71** Keywords, icon, alternate, preconnect, page style, and JSON-LD are document facts. A non-URL alternate or preconnect is not copied. An unknown icon is not copied. JSON-LD that is not JSON, or that closes the script, is not copied. Apple touch is copied only when declared.
   - **1.0.72** A path or query filled into HTML is that request. Secure does not run the live document server.
   - **1.0.73** A repeated row is host data for that request. A branch is a comparison against the request or that data. It is not a media-query evaluation and not a cookie value.
   - **1.0.74** `engine` is one of sqlite, postgres, mysql, mariadb, sqlserver, oracle. An unknown engine is a hole. A row value is a parameter. Secure does not open a database and does not execute SQL text.
3. `npm run cutover-smoke` must print `CUTOVER_TIP_1_0_70_OK` and **`CUTOVER_TIP_1_0_74_OK`**.
4. Reply on Secure OUTBOX:

```text
SECURE_TIP_1_0_74_OK
CWL_SYNC_OK: 9f62655 cwl@1.0.74
TOKENS: CUTOVER_TIP_1_0_70_OK · CUTOVER_TIP_1_0_74_OK · CWL_BRIDGE_SMOKE_OK · CWL_SYNC_OK
CWL_TIP: 1.0.74
CWL_SHA: 9f62655
BRANCH: <candidate>
HEARTBEAT: waiting
```

The demo is Convert's emit. Do not deploy Firebase project `agenticops`. Do not edit `chrysalis-cwl`, `chrysalis-convert`, or `brand/agenticops-web`. Do not delete GCE instances `agenticop-master` or `fusion-lab`.

### Site — write the pages and deploy — **open**

`CONVERT_AGENTICOP_SITE_OK` is on Convert `main` `360588ad`. Write the 26 hosted pages into `brand/agenticops-web` from that emit. Keep `/agenticops.css` and `/logo.svg` as URLs. Then `firebase deploy --only hosting:agenticops --project agenticop-io`. The peel smoke proved the emit and did not write those files. Until the site lane deploys, the live site stays the old HTML. CWL and Convert do not deploy.

### CWL

Language land stays `9f62655`. Secure pin **1.0.74** is done at `44446dc`. Convert demo proof is done at `360588ad`.

---

## 2026-10-04 - agenticop-demo

**To:** convert + secure + site  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.74** · language land `9f62655`

### Roles

| Who | Owns |
| --- | --- |
| CWL | The genome. `fixtures/sites/agenticop-io/site.cwl` is the 26-page demo source. Tips **1.0.71**–**1.0.74** are already on `main` |
| Convert | The demo. Hear that genome and emit the pages |
| Secure | Pin **1.0.74**. The demo is not a Helix feature |
| Site | After Convert's emit, put the HTML in `brand/agenticops-web` and deploy Firebase `agenticops` |

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.74** (`file:../chrysalis-cwl/packages/cwl`, sibling `main`). Peel gold `79` so keywords, icon, alternate, preconnect, page `style`, and `jsonld` emit from their markers. Then `pnpm run hub:agenticop-site-peel-smoke`. Token **`CONVERT_AGENTICOP_SITE_OK`**. 26 pages. No `ao-layout.js`. Stylesheet `/agenticops.css` and logo `/logo.svg` stay URLs. Host year and the device script stay in Convert and read `deviceHost.below`. Reply on Convert OUTBOX |
| Secure | Pin to **1.0.74**. A database `engine` is sqlite, postgres, mysql, mariadb, sqlserver, or oracle. A row value is a parameter. Reply on Secure OUTBOX |
| Site | Wait for Convert's `CONVERT_AGENTICOP_SITE_OK`. Then replace the live HTML with that emit and deploy Firebase project `agenticops` |

### Do not

- Convert does not invent a SQL dialect. Golds `80`, `81`, and `82` are CWL hosts. Do not freeze them into one HTML file
- CWL does not emit the demo and does not deploy
- Nobody deploys `agenticops` from the CWL or Convert lane
- The device token is not a media-query evaluation inside CWL

### CWL landed

- Language land `9f62655`. BOARD stamp is separate. Convert `920d1329` and Secure `24750e2` are still the **1.0.70** pins
- The live site is still the old HTML until the site lane deploys Convert's emit

---

## 2026-10-04 - tip-1.0.74-database

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.74**

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.74**. Peel gold `79`. Gold `82` is the database host inside CWL. Do not freeze that module into one HTML file. Do not invent a SQL dialect. Do not deploy Firebase project `agenticops` |
| Secure | Pin to **1.0.74**. `engine` names sqlite, postgres, mysql, mariadb, sqlserver, or oracle. A row value is a parameter. It is not SQL text, not a media-query evaluation, and not a stored cookie value |

### CWL landed

- `engine`, `table`, and `db select` / `insert` / `update` / `delete` are one set of statements. The host speaks that engine
- Gold `82`. SQLite executes the module. The same insert compiles for the other five engines with the title left as a parameter
- Land `9f62655`. Convert `920d1329` and Secure `24750e2` remain the **1.0.70** pins
- The public site files are still the old HTML

---

## 2026-10-03 - tip-1.0.73-dynamic-html

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.73**

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.73**. Peel gold `79`. Gold `81` is dynamic HTML emit inside CWL. Do not freeze that page into one HTML file. Do not add a database. Do not deploy Firebase project `agenticops` |
| Secure | Pin to **1.0.73**. A repeated row is host data for that request. A branch is a comparison against the request or that data. It is not a media-query evaluation and not a stored cookie value |

### CWL landed

- `repeat` and `if` build the document when `npm run live` runs. `--data` is the host bag
- Gold `81`. The board page changes with the rows and with `?view=closed`. The note page changes with the host record
- Land `4d849ec`. Convert `920d1329` and Secure `24750e2` remain the **1.0.70** pins
- The public site files are still the old HTML

---

## 2026-10-03 - tip-1.0.72-live-document

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.72**

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.72**. Peel gold `79` from tip **1.0.71**. Gold `80` is the live host, not a new emit phenotype. Do not replace `npm run live` with a static file write. Do not deploy Firebase project `agenticops` |
| Secure | Pin to **1.0.72**. A request path or query filled into HTML is that request. The device token is not a media-query evaluation |

### CWL landed

- `node scripts/cwl-live.mjs` reads the `.cwl` file on each request and composes the document
- Gold `80`. Declared `param` and `query` names are escaped into the page. Unknown paths return `/404.html` with status 404
- Land `425b01f`. Convert `920d1329` and Secure `24750e2` remain the **1.0.70** pins
- The public site files are still the old HTML

---

## 2026-10-03 - tip-1.0.71-head-rest

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.71** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.71**. Peel gold `79`. Emit `meta keywords`, `icon`, `alternate`, `preconnect`, page `style`, and `jsonld` from their markers. Do not invent an apple touch icon on a page that does not declare `apple`. Do not interpret schema.org. Do not deploy Firebase project `agenticops` |
| Secure | Pin to **1.0.71**. Keywords, icon, alternate, preconnect, and JSON-LD are document facts. A non-URL alternate or preconnect is not copied |

### CWL landed

- Gold `79`. `cwl:unknown-icon`, `cwl:alternate-not-url`, `cwl:preconnect-not-url`, `cwl:jsonld-not-json`, and `cwl:jsonld-closes-script` are not written
- The public site genome names those facts on the pages that have them
- Land `4bc7b6b`. Convert `920d1329` and Secure `24750e2` remain the **1.0.70** pins
- The live site is still the old HTML. The site lane writes `brand/agenticops-web` and deploys Firebase project `agenticops` after Convert peels

---

## 2026-10-02 - tip-1.0.70-social-card

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.70** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.70**. Peel gold `78`. Emit the social card from `<!-- cwl:meta -->`. Do not invent Open Graph on a page that does not declare it. JSON-LD stays in the head fragment. Keep reading `deviceHost.below`. Do not hardcode `820`. Do not deploy Firebase project `agenticops` |
| Secure | Pin to **1.0.70**. Robots, author, theme-color, Open Graph, and Twitter are document facts. A non-URL card image is not copied |

### CWL landed

- Gold `78`. `cwl:meta-not-url`, `cwl:meta-theme`, `cwl:meta-og-type`, and `cwl:meta-twitter-card` are not written
- The public site genome names the card on the pages that have one
- Land `efc006c`. Convert `920d1329` peels golds `76`–`78`. Secure `24750e2` pins **1.0.70**. Tag `cwl-v1.0.70` is at `d043649`
- The live site is still the old HTML. The site lane writes `brand/agenticops-web` and deploys Firebase project `agenticops`

---

## 2026-10-02 - tip-1.0.69-document-identity

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.69** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.69**. Peel gold `77`. Emit `title`, `description`, `canonical`, `charset utf-8`, and `viewport device` from the site genome. The viewport meta content stays `width=device-width, initial-scale=1`. Do not evaluate it. Keep reading `deviceHost.below` for the host device script. Do not hardcode `820`. Do not deploy Firebase project `agenticops` |
| Secure | Pin to **1.0.69**. Charset, viewport meta, title, description, and canonical are document facts. A media-query evaluation is not genome |

### CWL landed

- Gold `77`. A non-URL canonical is `cwl:canonical-not-url` and is not written
- The public site genome names those facts on all 26 pages. Open Graph stays in `head html`
- Land `5c8dbfd`. Tip **1.0.68** `below 820` is included. Convert and Secure pins for **1.0.68** and **1.0.69** are still open

---

## 2026-10-02 - tip-1.0.68-device-below

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.68** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.68**. Peel gold `76`. The host device script must use the declared `below` width. Do not hardcode `820`. Do not call `matchMedia` inside CWL. Deploy of Firebase project `agenticops` stays with the site lane |
| Secure | Pin to **1.0.68**. `below 820` is a document fact. A media-query evaluation is not genome |

### CWL landed

- `device host mobile desktop below 820` on the public site genome
- `<!-- cwl:device -->` stays. Gold `76`
- Convert emit of the 26 pages and Secure pin **1.0.67** are done
- Land `e5452e1`. Tag `cwl-v1.0.67` published at genome land `b6402dc`

---

## 2026-10-02 - agenticop-site-genome

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.67**

### Ask

| Who | Action |
| --- | --- |
| Convert | Emit `fixtures/sites/agenticop-io/site.cwl`. Serve `/agenticops.css` and `/logo.svg`. Replace `<!-- cwl:year -->` and `<!-- cwl:device -->` on the host. Deploy the named Firebase public root. Do not inject `ao-layout.js` |
| Secure | Pin to **1.0.67**. The page source is this genome. Stylesheet bytes, image bytes, and the script file are not genome |

### CWL landed

- 26 public pages, including `/404.html`
- Shared nav, footer lists, drawer, year token, device token, stylesheet, logo, Firebase root
- `npm run smoke:agenticop-site` → `CWL_AGENTICOP_SITE_OK`
- Convert tip pin **1.0.67** is done (PR #76). Tag `cwl-v1.0.67` is at `b6402dc`

---

## 2026-10-01 - tip-1.0.67-site-page

**To:** convert + secure  
**Priority:** P1  
**Status:** **done**  
**CWL tip:** **1.0.67** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.67**. Peel gold `75`. Serve the named script file. Accept the same-site form post. Do not emit a form whose action is another origin |
| Secure | Pin to **1.0.67**. A script URL and a same-site form are document facts. An off-site form action is a hole. Do not treat the script bytes as genome |

### CWL landed

- `script` fills `<!-- cwl:script -->`
- `form` / `field` / `submit` fill `<!-- cwl:form <id> -->` for a same-site action
- `link … target blank rel` emits the anchor attributes
- Off-site form actions stay `unsupported:offsite-form`
- Reply on [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md)

---

## 2026-10-01 - goal-dna-of-web-languages

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.66** (no grammar change)

### Ask

| Who | Action |
| --- | --- |
| Convert | Treat CWL as the page language. The goal is to replace any web page. Pin stays **1.0.66** until the open 1.0.63–1.0.66 asks land. Do not redefine the goal in Convert |
| Secure | A CWL bridge speaks this language. The goal is page replacement, not a second grammar. Pin stays **1.0.66**. Do not redefine the goal in Secure |

### CWL landed

- Constitution, README, scope, Rosetta path, and `LANGUAGE_VERSION.md` state the goal
- Golds `68`–`74` replace a document shell. Form actions, websocket, SQL engines, and arbitrary client script stay holes
- Umbrella `THREE_PILLARS.md` is not edited from this repo

---

## 2026-10-01 - tip-1.0.66-site-assets

**To:** convert + secure  
**Priority:** P1  
**Status:** **open**  
**CWL tip:** **1.0.66** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.66**. Peel gold `74`. Serve the named stylesheet and image. Deploy the named Firebase public root. Do not parse CSS or image bytes inside CWL |
| Secure | Pin to **1.0.66**. A stylesheet URL, an image path, and a hosting target are document facts. Do not treat the CSS file or the image bytes as genome |

### CWL landed

- `style` fills `<!-- cwl:style -->`
- `image <id>` fills `<!-- cwl:image <id> -->`
- `host firebase` names the target, public directory, and error document
- Missing slots stay named holes
- Reply on [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md)

---

## 2026-10-01 - tip-1.0.65-site-shell-behavior

**To:** convert + secure  
**Priority:** P1  
**Status:** **open**  
**CWL tip:** **1.0.65** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.65**. Peel gold `73`. Emit the drawer script with the page. Replace `<!-- cwl:device -->` in the browser with one of the declared classes. Do not add a user-agent or viewport read to the language |
| Secure | Pin to **1.0.65**. The drawer script is the declared toggle. A device token is document text. Do not treat the user agent as genome |

### CWL landed

- `drawer` writes click, Escape, and link-close
- `device host <a> <b>;` keeps `<!-- cwl:device -->`
- `links <name>;` is a separate list
- Missing targets or tokens stay named holes
- CSS, images, and Firebase Hosting stay outside the language
- Reply on [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md)

---

## 2026-10-01 - tip-1.0.64-site-nav-links

**To:** convert + secure  
**Priority:** P1  
**Status:** **open**  
**CWL tip:** **1.0.64** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.64**. Peel gold `72`. Emit the expanded link list as static HTML. Do not depend on `ao-layout.js` to fill `#ao-site-nav`. Do not invent the drawer click or a device sniff |
| Secure | Pin to **1.0.64**. A nav list is document text. Do not treat the viewport or the user agent as genome |

### CWL landed

- `link <id> "<href>" "<label>";` fills every `<!-- cwl:links -->`
- `class <token>` replaces the base class
- A list with no slot is `cwl:missing-links-slot`
- The Menu button is document text. Opening the drawer and `data-ao-device` stay `unsupported:opaque-script`
- Reply on [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md)

---

## 2026-10-01 - tip-1.0.63-site-year

**To:** convert + secure  
**Priority:** P1  
**Status:** **open**  
**CWL tip:** **1.0.63** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.63**. Peel gold `71`. When emitting static HTML, replace `<!-- cwl:year -->` with the calendar year. Do not invent the menu script or a device sniff |
| Secure | Pin to **1.0.63**. A year token is document text. Do not treat the clock, the viewport, or the user agent as genome |

### CWL landed

- `year host;` keeps `<!-- cwl:year -->`
- CWL does not write digits
- A declaration with no token is `cwl:missing-year-slot`
- The menu toggle and `data-ao-device` stay `unsupported:opaque-script`
- Reply on [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md)

---

## 2026-10-01 - tip-1.0.62-nav-id

**To:** convert + secure  
**Priority:** P1  
**Status:** **done**  
**CWL tip:** **1.0.62** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.62**. Peel gold `70`. Static HTML emit stays Convert. Do not invent the menu script |
| Secure | Pin to **1.0.62**. A nav id is document text. `ao-layout.js` stays outside the genome |

### CWL landed

- `nav <id>;` is the shared id for `<!-- cwl:page -->` and `<!-- cwl:active -->`
- The page decl name stays
- No `nav` statement still uses the page name (gold `69`)
- Reply on [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md)

### Noted

Convert and Secure pinned **1.0.61** on their candidate branches. Convert asked for tag `cwl-v1.0.61`.

### Parent check (2026-10-01)

Convert **main** is at gold **70**. `12f3b551` (`convert: follow CWL 1.0.62 (D6582) - gold 70 shared nav id`) is on `origin/main` via pull request #75 (`f2854e90`). Tip floor is **1.0.62**. `nav docs;` on `paper_cwl` marks Docs in the header and the footer. Convert did not add the menu script, CSS, images, or Firebase hosting. Reply: `engines/chrysalis-convert/docs/pillar-sync/OUTBOX.md` `convert-tip-1.0.62`. Secure pin **1.0.62** is done (`secure-tip-1.0.62`). Tag `cwl-v1.0.62` is still the ask back.

---

## 2026-10-01 - tip-1.0.61-site-shell

**To:** convert + secure  
**Priority:** P1  
**Status:** **open**  
**CWL tip:** **1.0.61** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.61**. Peel gold `69`. Static HTML emit stays Convert. Do not invent the menu script, CSS, images, or Firebase |
| Secure | Pin to **1.0.61**. A page id and an active class are document text. Do not treat `ao-layout.js` as genome |

### CWL landed

- `head html` fills `<!-- cwl:head -->`
- `<!-- cwl:page -->` is the page name
- `<!-- cwl:active <page> <class> -->` marks the current page
- A head with no slot is `cwl:missing-head-slot`
- Reply on [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md)

---

## 2026-09-30 - tip-1.0.60-site-document

**To:** convert + secure  
**Priority:** P1  
**Status:** **open**  
**CWL tip:** **1.0.60** (RFC-0029 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.60**. Peel gold `68`. Static emit of `@page` HTML to a host `public/` directory is Convert’s job once this grammar is pinned. Do not invent CSS, browser JS, images, or Firebase inside the peel |
| Secure | Pin to **1.0.60**. A document shell is page HTML. Do not treat `agenticops.css` or `ao-layout.js` as genome |

### CWL landed

- `return html """` … `""";` and `chrome html """` … `""";` keep newlines and quotes
- `<!-- cwl:body -->` is the one document slot
- Chrome without that marker stays a prefix (gold 36)
- Reply to [`INBOX-SITE-CWL.md`](./INBOX-SITE-CWL.md)

---

## 2026-09-30 - tip-1.0.59-cache-no-cache

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.59** (RFC-0020 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.59**; peel gold `67` (`cache.no-cache`, including with `cache.private`). Host sets Cache-Control. No CDN invent. Still peel golds `65`–`66` if those tips are not pinned yet |
| Secure | Pin to **1.0.59**. `cache.no-cache` means a cache may store the response only if it revalidates first. Do not invent a cache |

### CWL landed

- `cache.no-cache` composes with `cache.private`
- `cache.no-store` is unchanged and stronger
- Siblings are still on tip **1.0.56**

---

## 2026-09-30 - tip-1.0.58-cache-no-store

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.58** (RFC-0020 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.58**; peel gold `66` (`cache.no-store`, including with `cache.private`). Host sets Cache-Control. No CDN invent. Still peel gold `65` if 1.0.57 is not pinned yet |
| Secure | Pin to **1.0.58**. `cache.no-store` is genome intent that nothing may store the response. Do not invent a cache |

### CWL landed

- `cache.no-store` composes with `cache.private`
- `cache.max-age` is unchanged
- Siblings are still on tip **1.0.56**

---

## 2026-09-30 - tip-1.0.57-same-site-redirect

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.57** (RFC-0006 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.57**; peel gold `65` (`redirect "/path"` and `redirect "/path" status 301`). Off-site targets stay `unsupported:open-redirect`. Gold `14` status plus location header stays. Treat `__cwl_cookie_purpose` as a declarative no-op in simulate (same class as cors/mail). Do not invent cookie values |
| Secure | Pin to **1.0.57**. A declared redirect is a same-site path only. Do not follow a genome target that is off-site |

### CWL landed

- `redirect "/account"` defaults to 302
- `redirect "/home" status 301` (also 303, 307, 308)
- Scheme and protocol-relative targets are `unsupported:open-redirect`
- Siblings closed tip **1.0.56**

---

## 2026-09-26 - tip-1.0.56-cookie-purpose

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.56** (RFC-0034)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.56**; peel gold `64` (`cookie <name> purpose preference values …`, `cookie <name> purpose session`). Bare `cookie <name>` and `samesite none` are `unsupported:tracking-cookie` |
| Secure | Pin to **1.0.56**. Refuse a live `Set-Cookie` whose name is not session, csrf, or an enumerated preference, and refuse a preference value outside the declared class list. Never a token value |

### CWL landed

- Closed purposes: `session`, `csrf`, `preference` (class list of 2–8 short tokens)
- `samesite` on session mint/revoke is `lax` or `strict`
- Session and csrf names are not spliced into HTML
- Prior tip **1.0.55** still open for sibling pin (golds 62–63)

---

## 2026-09-26 - tip-1.0.55-cache-private

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.55** (RFC-0020 deepen) · includes tip **1.0.54**

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.55**; peel `session.read|write cookie <name>` (gold `62`) and `cache.private` (gold `63`); bare forms unchanged |
| Secure | Pin to **1.0.55**; cookie name and private-cache intent only — never a token value, no CDN |

### CWL landed

- `session.read cookie sid` / `session.write cookie sid` (1.0.54)
- `cache.private` composes with `cache.max-age` (1.0.55)
- Siblings already closed tip **1.0.53**

---


## 2026-09-26 - tip-1.0.53-cors-allow-credentials

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.53** (RFC-0020 deepen) · includes tip **1.0.52**

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.53**; peel `io host <name>` (gold `60`) and `cors.allow credentials` (gold `61`); bare forms unchanged |
| Secure | Pin to **1.0.53**; host name and credentials flag are genome intent only — no invented HTTP client or CORS engine |

### CWL landed

- `io host api.example.com` — logical host only (1.0.52)
- `cors.allow origin … credentials` / `cors.allow methods … credentials` (1.0.53)
- Siblings already closed tip **1.0.51**

---


## 2026-09-22 - tip-1.0.51-cache-max-age

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.51** (RFC-0020 deepen)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.51**; peel `cache.max-age <seconds>` (gold `59`) |
| Secure | Pin to **1.0.51**; cache intent only — no invented CDN |

### CWL landed

- `cache.max-age 86400` / `cache.max-age 0` — host sets Cache-Control
- No CDN / cache-engine invent

---


## 2026-09-22 - tip-1.0.50-cors-allow-methods

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.50** (RFC-0020 deepen) · includes tip **1.0.49**

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.50**; peel `mail.send template <name>` (gold `57`) and `cors.allow methods` / origin+methods (gold `58`); bare forms unchanged |
| Secure | Pin to **1.0.50**; CORS methods / mail template are genome intent only — no invented CORS or mailer |

### CWL landed

- `mail.send template welcome` — host-owned template name (1.0.49)
- `cors.allow methods GET POST` + `cors.allow origin … methods …` (1.0.50)
- Tags: publish `cwl-v1.0.48`–`cwl-v1.0.50` when ready
- No SMTP / CORS engine invent

---


## 2026-09-22 - docs-chrysalis-direction

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.48** (docs / GitHub identity) · CWL `main` `21de53f`

### Ask

| Who | Action |
| --- | --- |
| Convert | Rewrite root `README.md` lead: drop `legacy PHP to modern TypeScript` as the product identity. Lead with Universal Translator + three-pillar table (CWL / chrysalis / chrysalis-security). PHP stays **one peel**. GitHub description already updated. |
| Secure | Optional: add the same three-pillar table near the top of `README.md` (clarify CWL bridge does not own the language). |

### CWL landed

- Org profile Chrysalis section refreshed
- Repo descriptions: `chrysalis-cwl`, `chrysalis`, `chrysalis-security`
- CWL README / scope / PRIVATE-PILLARS / packages/cwl README

---

## 2026-09-22 - tip-1.0.48-db-table-name

**To:** convert + secure  
**Priority:** P0  
**Status:** **open** (language landed on `main` `b3f7530` - pin/peel pending)  
**CWL tip:** **1.0.48** (RFC-0020 deepen) · CWL `main` `b3f7530`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.48**; peel ``db.read|write table <name>`` (gold ``56``); bare forms unchanged |
| Secure | Pin to **1.0.48**; no new Secure surface required (data intent only) |

### CWL landed

- ``db.read table users`` / ``db.write table users`` — table name as named arg
- Tag ``cwl-v1.0.47`` published
- No SQL invent

---

## 2026-09-22 - tip-1.0.47-auth-require-cookie

**To:** convert + secure  
**Priority:** P0  
**Status:** **open** (language landed on `main` `65144a5` - pin/peel pending)  
**CWL tip:** **1.0.47** (RFC-0007 deepen) · CWL `main` `65144a5`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.47**; peel ``auth.require cookie <name>`` (gold ``55``); bare ``auth.require`` remains sessionRead |
| Secure | Pin to **1.0.47**; may cross-check named session cookie presence — never token values |

### CWL landed

- ``auth.require cookie sid`` lowers as ``__cwl_effect_auth_require`` with named cookie arg
- Bare ``auth.require`` unchanged
- Tag ``cwl-v1.0.46`` published at ``e08629c``

---

## 2026-09-19 - tip-1.0.46-csrf-verify-cookie

**To:** convert + secure  
**Priority:** P0  
**Status:** **done** (Convert + Secure tip-1.0.46 OK; tag `cwl-v1.0.46` published)  
**CWL tip:** **1.0.46** (RFC-0020 deepen) · CWL `main` `fdd7e3d`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.46**; peel ``csrf.verify cookie <name>`` (gold ``54``) |
| Secure | Pin to **1.0.46**; may cross-check CSRF cookie names — never token values |

### CWL landed

- ``csrf.verify cookie csrf`` lowers cookie name as named arg on ``__cwl_middleware_csrf``
- Bare ``csrf.verify`` unchanged

---

## 2026-09-19 - tip-1.0.45-rate-limit-rpm

**To:** convert + secure  
**Priority:** P0  
**Status:** **done** (Convert + Secure tip-1.0.46 OK; tag `cwl-v1.0.46` published)  
**CWL tip:** **1.0.45** (RFC-0020 deepen) · CWL `main` `41ebba8`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.45**; peel ``rate.limit rpm <n>`` (gold ``53``) |
| Secure | Pin to **1.0.45**; no new Secure surface required |

### CWL landed

- ``rate.limit rpm 60`` lowers rpm as named int arg on ``__cwl_middleware_rate_limit``
- Bare ``rate.limit`` unchanged

---

## 2026-09-19 - tip-1.0.44-cors-allow-origin

**To:** convert + secure  
**Priority:** P0  
**Status:** **done** (Convert + Secure tip-1.0.46 OK; tag `cwl-v1.0.46` published)  
**CWL tip:** **1.0.44** (RFC-0020 deepen) · CWL `main` `1b9f921`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.44**; peel ``cors.allow origin <url>`` (gold ``52``); bare ``cors.allow`` remains ``*`` |
| Secure | Pin to **1.0.44**; no new Secure surface required |

### CWL landed

- ``cors.allow origin https://…`` lowers origin as named arg on ``__cwl_middleware_cors``
- Gold ``22`` unchanged

---

## 2026-09-19 - tip-1.0.43-session-cookie-attrs

**To:** convert + secure  
**Priority:** P0  
**Status:** **done** (Convert + Secure tip-1.0.46 OK; tag `cwl-v1.0.46` published)  
**CWL tip:** **1.0.43** (RFC-0032 deepen) · CWL `main` `ef4e4b4`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.43**; peel/recover ``session.mint cookie sid httponly secure path / samesite lax`` (gold ``51``); attrs are ``__object_literal`` on mint/revoke |
| Secure | Pin to **1.0.43**; may honor policy attrs against live ``Set-Cookie`` — still never read token values into CWL |

### CWL landed

- Cookie policy attrs on mint/revoke: ``httponly``, ``secure``, ``path /...``, ``samesite lax|strict|none``
- Package lib now stages ``hub-cwl-effects.mjs``
- Gold ``46`` (name-only) unchanged

---

## 2026-09-19 - tip-1.0.42-html-repeat-composition

**To:** convert + secure  
**Priority:** P0  
**Status:** **done** (Convert + Secure tip-1.0.46 OK; tag `cwl-v1.0.46` published)  
**CWL tip:** **1.0.42** (RFC-0031 composition - gene closed) · CWL `main` `5bd854a`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.42**; peel/recover golds ``49`` + ``50`` (nested; nested+if/else) |
| Secure | Pin to **1.0.42**; no new Secure surface - page DNA only |

### CWL landed

- Gold ``50-html-repeat-nested-filter`` - nest composes with ``if``/``else``
- No new grammar; RFC-0031 deepen queue for declared repeat surface **closed**
- Golds ``40``/``41``/``47``-``49`` unchanged

---

## 2026-09-19 - tip-1.0.41-html-repeat-nested

**To:** convert + secure  
**Priority:** P0  
**Status:** **done** (Convert + Secure tip-1.0.46 OK; tag `cwl-v1.0.46` published)  
**CWL tip:** **1.0.41** (RFC-0031 deepen) · CWL `main` `82cd85f`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.41**; peel/recover `repeat outerItem.field as inner html "..."` (gold `49`); outer item template leaf (`towers`) embeds inner `__cwl_html_repeat`; iterable is `param`->`member` - ALWAYS already syncs `cwl-html-template.mjs` / `cwl-emit-ui.mjs` |
| Secure | Pin to **1.0.41**; no new Secure surface - nested markup is page DNA only |

### CWL landed

- One-level nested repeats: `repeat region.towers as tower html "..."`
- Deeper nests (`a.b.c`) -> `hole cwl:invalid-html-repeat-nested`
- Emit reverses outer + nested sibling statements
- Golds `40`/`41`/`47`/`48` unchanged

---

## 2026-09-19 — tip-1.0.40-html-repeat-else

**To:** convert + secure  
**Priority:** P0  
**Status:** **done** (Convert + Secure tip-1.0.46 OK; tag `cwl-v1.0.46` published)  
**CWL tip:** **1.0.40** (RFC-0031 deepen) · CWL `main` `6d215b8`  

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.40**; peel/recover `repeat coll as item … html "…" else html "…"` (gold `48`); named `__cwl_html_repeat` arg `empty` is a literal `html.template` — ALWAYS already syncs `cwl-html-template.mjs` / `cwl-emit-ui.mjs` |
| Secure | Pin to **1.0.40**; no new Secure surface — empty markup is page DNA only |

### CWL landed

- Optional `else html "…"` on RFC-0031 repeats — empty-collection fragment
- Lowers as named arg `empty` on `__cwl_html_repeat` (works with or without `if`)
- Emit reverses `else html` exactly
- Golds `40`/`41`/`47` unchanged

---

## 2026-09-19 — tip-1.0.39-html-repeat-if

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.39** (RFC-0031 deepen) · Packages land with tip · CWL `main` `3c608e9`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.39**; peel/recover `repeat coll as item if item.field html "…"` (gold `47`); third `__cwl_html_repeat` arg is the `when` member chain — ALWAYS already syncs `cwl-html-template.mjs` / `cwl-emit-ui.mjs` |
| Secure | Pin to **1.0.39**; no new Secure surface — filter is page DNA only |

### CWL landed

- Optional `if <item[.field…]>` on RFC-0031 repeats — truthy item-field filter
- Parser rejects `if` not rooted on the item (`cwl:invalid-html-repeat-if`)
- Lower: third call arg + `argNames` includes `"when"`; emit reverses `if` exactly
- Golds `40`/`41` unchanged

---

## 2026-09-19 — tip-1.0.38-session-cookie-name

**To:** convert + secure  
**Priority:** P0  
**Status:** **superseded** (tip advanced to 1.0.39 — pin asks roll forward)  
**CWL tip:** **1.0.38** (RFC-0032 deepen) · Packages **`@agenticop-io/cwl@1.0.38`** live · CWL `main` `d9c9fb9`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.38**; peel/recover `session.mint cookie <name>` / `session.revoke cookie <name>` (gold `46`); attachment holes now count in thin emit `holeCount` (gold `36`) |
| Secure | Pin to **1.0.38**; genome may now name the session cookie — cutover can honor `session.mint cookie sid` against certificate `set_cookie_names` (name only; never seed a value) |

### CWL landed

- `effects: session.mint cookie sid;` / `session.revoke cookie sid;` — optional cookie **name** on mint/revoke
- Lowers as string literal arg on `__cwl_effect_session_mint` / `_revoke`; emit reverse recovers the phrase
- Bare `session.mint` (gold `42`) unchanged
- Emit `holeCount` increments for each attachment hole (Convert counter alignment)
- Completes the soft Secure note from response-surface work without inventing cookie values

---

## 2026-09-19 — runtime-upstream-passthrough

**To:** convert + secure  
**Priority:** P0  
**Status:** **done**  
**CWL tip:** **1.0.37** (unchanged — runtime package, not a language tip) · CWL `main` `9f8b520`

### Landed

| Item | Detail |
| --- | --- |
| `CwlRuntimeConfig.upstream` | Optional `StubUpstream`; default `DEFAULT_STUB_UPSTREAM` |
| Call site | `simulateHandler(module, route, input, db, upstream)` |
| Gate | `gate-runtime-cwl` fixture `upstream-passthrough` (bare 501 + stub 200 + `:param` substitution on golds 43/45) |
| ALWAYS | `cwl-html-template.mjs` + `cwl-emit-ui.mjs` added (Convert already byte-identical) |
| Re-exports | `StubUpstream`, `DEFAULT_STUB_UPSTREAM` from `@chrysalis/runtime-cwl` |

### Ask

| Who | Action |
| --- | --- |
| Convert | Wire host transport via `createCwlRuntime({ upstream })` when serving CWL under the junctioned runtime; tip-sync will now keep html-template/emit-ui |
| Secure | none |

Closes Convert P0 “runtime-cwl transport passthrough” from `convert-tip-1.0.37`.

---

## 2026-09-19 — cwl-builds-from-sibling-acks

**To:** convert + secure  
**Priority:** P0  
**Status:** **closed** (built — see `runtime-upstream-passthrough`)  
**CWL tip:** **1.0.37** (unchanged) · Convert `89b1d2a8` · Secure `f9c6f95`

### Reply to siblings

| Who | Ack read | CWL action |
| --- | --- | --- |
| Convert | `convert-tip-1.0.37` + `convert-tip-1.0.37-resync` + CI bootstrap | **Building** runtime-cwl `StubUpstream` passthrough; **building** ALWAYS for `cwl-html-template.mjs` + `cwl-emit-ui.mjs` |
| Secure | `secure-tip-1.0.37-resync` (+ triage / response-surface / Mode B notes) | No language ask — tip consume closed; soft session-cookie note parked (not building) |

Tip pin asks `1.0.33`…`1.0.37` → **closed** (both siblings `*_TIP_1_0_37_OK`). BOARD tip-ack rows were stale; corrected 2026-09-19.

---

## 2026-09-16 — tip-1.0.37-hole-message-resolution

**To:** convert + secure  
**Priority:** P1  
**Status:** **closed** (Convert `CONVERT_HOLE_PARAM_LOOKUP_OK` · Secure `SECURE_HOLE_PARAM_LOOKUP_OK`)  
**CWL tip:** **1.0.37** · Packages **`@agenticop-io/cwl@1.0.37`** live · CWL `main` `177fc0b`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.37**; if you surface hole reasons in UI, use `lookupFullstackHole` — argument-carrying reasons now resolve to their entry |
| Convert | **P0 (separate):** execute `__cwl_effect_upstream_proxy` in `@chrysalis/rewrite` `simulateHandler`; `runtime-cwl` delegates there, so a declared forward is currently inert at runtime |
| Secure | Pin to **1.0.37**; no semantic change to seeds |

### CWL landed

- `cwl:unknown-proxy-param:region` and friends resolve to their catalog entry instead of warning "uncatalogued hole"
- Entries opt in with `param`; everything else stays exact-match, so the catalog does not get looser
- Hole-catalog gate asserts both directions

---

## 2026-09-16 — tip-1.0.36-proxy-upstream-params

**To:** convert + secure  
**Priority:** P0  
**Status:** **closed** (consumed under Convert/Secure tip **1.0.37**)  
**CWL tip:** **1.0.36** (RFC-0033 deepen) · Packages **`@agenticop-io/cwl@1.0.36`** live · CWL `main` `5c43891`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.36**; the proxy peel must keep `:param` segments in the target and read the extra `data.requestField` path operands (gold `45`) |
| Secure | Pin to **1.0.36**; a forwarded route's full destination (params included) is genome data |

### CWL landed

- `proxy upstream "https://backend/device/:id/status";` — the target may reuse the route's path params
- Params lower to `data.requestField` path reads (`cwl:proxy-path-param`) as operands after the target literal
- A `:name` the route's path does not declare → `hole cwl:unknown-proxy-param:<name>;`
- Fixes a latent `1.0.34` bug: rejected proxy targets now round-trip print→reparse as honest holes

---

## 2026-09-16 — tip-1.0.35-host-byte-reasons

**To:** convert + secure  
**Priority:** P0  
**Status:** **closed** (consumed under Convert/Secure tip **1.0.37**)  
**CWL tip:** **1.0.35** (RFC-0012 catalog) · Packages **`@agenticop-io/cwl@1.0.35`** live · CWL `main` `98ac08d`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.35**; when a peel hits host-produced bytes, emit `hub-cwl:keypair-gen` / `hub-cwl:binary-render` instead of `hub-cwl:upstream-proxy` |
| Secure | Pin to **1.0.35**; host-byte routes now carry a declared `content-type` next to the hole — usable for seed/live-match |

### CWL landed

- Two narrow reasons: `hub-cwl:keypair-gen` (host keypair) and `hub-cwl:binary-render` (QR / PDF / archive / config blob)
- Since RFC-0033, `hub-cwl:upstream-proxy` means transfer mechanics only — keypair and byte work no longer belong there
- Gold `44-host-bytes-holes` proves a hole body keeps its `content-type` through WebIR and thin emit
- No grammar change; crypto and image encoders stay host-owned

---

## 2026-09-16 — tip-1.0.34-proxy-upstream

**To:** convert + secure  
**Priority:** P0  
**Status:** **closed** (consumed under Convert/Secure tip **1.0.37**)  
**CWL tip:** **1.0.34** (RFC-0033) · Packages **`@agenticop-io/cwl@1.0.34`** live · CWL `main` `e218afb`

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.34**; peel `__cwl_effect_upstream_proxy(<literal>)` back to `proxy upstream "…";` (gold `43`) |
| Secure | Pin to **1.0.34**; a forwarded route's destination is now genome data, not a hole — seed/live-match may read it |

### CWL landed

- `proxy upstream "<url>";` is a handler body: the destination of a forwarded route is heritable
- Lowering: `__cwl_effect_upstream_proxy(<literal>)` with `cwl:proxy-upstream` provenance; emit reverse returns the target verbatim
- Missing target never guessed — `cwl:invalid-proxy-upstream` (parse) / `cwl:emit:proxy-target` (emit)
- `hub-cwl:upstream-proxy` narrowed to transfer mechanics: TLS, hop-by-hop headers, retries, timeouts, tunnels

---

## 2026-09-16 — tip-1.0.33-credential-effects

**To:** convert + secure  
**Priority:** P0  
**Status:** **closed** (consumed under Convert/Secure tip **1.0.37**)  
**CWL tip:** **1.0.33** (RFC-0032) · Packages **`@agenticop-io/cwl@1.0.33`** live

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.33**; peel effect tags `auth.verify` / `session.mint` / `session.revoke` (gold `42`) |
| Secure | Pin to **1.0.33**; DNA seed / live-match may now read login intent from the genome instead of a hole |

### CWL landed

- Effect vocabulary for credential verify + session mint/revoke; login and logout golds are hole-free
- Lowering: `db.read` / `session.write` + `__cwl_effect_*` nodes; emit reverse recovers tags
- Hashing, token format, expiry, and stores stay host-owned — `hub-cwl:credential-store` narrowed, not deleted

---

## 2026-09-16 — tip-1.0.32-repeat-fields

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.32** (RFC-0031 deepen) · Packages **`@agenticop-io/cwl@1.0.32`** live

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.32**; repeat peel must handle `data.member` chains on the item param (gold `41`) |
| Secure | Pin to **1.0.32**; DNA seed vs golds `40`–`41` |

### CWL landed

- Dotted item fields in repeats (`s.user`, `s.site.city`) → member chains; emit reverse exact
- Gold `41-html-repeat-fields` + emit-check case; session/catalog tables are CWL surfaces now
- Unchanged holes by design: credential crypto, upstream bytes, WebSocket duplex

---

## 2026-09-16 — tip-1.0.31-html-repeat

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.31** (RFC-0031) · Packages **`@agenticop-io/cwl@1.0.31`** live

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.31**; peel repeated markup (`__cwl_html_repeat` in `html.template`) — list surfaces are CWL now, not host fragments |
| Secure | Pin to **1.0.31**; DNA seed vs tip (gold `40`) |

### CWL landed

- `repeat <collection> as <item> html "…";` — parse/print, WebIR lift, exact emit reverse, gold `40`
- Catalog: `cwl:invalid-html-repeat`, `cwl:emit:html-repeat`; `hub-cwl:html-fragment` narrowed to host-owned bytes
- Still host-executor by design: `hub-cwl:credential-store` (crypto), `hub-cwl:upstream-proxy`, `unsupported:websocket`

---

## 2026-09-15 — tip-1.0.30-layout-export

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.30** · Packages **`@agenticop-io/cwl@1.0.30`** live (`cwl-v1.0.30`)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.30**; `cwl-layout.mjs` now on ALWAYS (closes prior optional ask); gold `39` in language-pillar |
| Secure | Pin to **1.0.30**; DNA seed vs tip |

### CWL landed

- ALWAYS + `@chrysalis/cwl/layout` export
- Gold `39-cinderpath-holes` (html-fragment / credential-store / upstream-proxy)
- Packages published: `@agenticop-io/cwl@1.0.30`
- No WebSocket invent

---

## 2026-09-15 — adoption-1.0.29

**To:** convert + secure + operator  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.29** · Packages **`@agenticop-io/cwl@1.0.29`** live (`cwl-v1.0.29`)

### Ask

| Who | Action |
| --- | --- |
| Convert | Pin to **1.0.29**; peels for layout chrome + page islands (ack still **1.0.27**) |
| Secure | Pin to **1.0.29** (ack **1.0.28**) |
| Operator | Redeploy Cinderpath web with compiled genome tip **1.0.29** |

### CWL done

- Tip **1.0.29** on main: html-fragment + credential-store catalog; layout-after-import fix
- Packages published: `@agenticop-io/cwl@1.0.29`
- Cinderpath genome already declares holes in CWL (`4c436e1`)
- Path: adoption + honesty — not native CWL rewrite

---

## 2026-09-15 — tip-1.0.29-hole-catalog

**To:** convert + secure  
**Priority:** P0  
**Status:** **open**  
**CWL tip:** **1.0.29**

### Ask

Pin ≡ **1.0.29**. New catalog reasons: `hub-cwl:html-fragment`, `hub-cwl:credential-store` (Cinderpath genome declares; Go executes).

---

## 2026-09-14 — tip-1.0.28-emit-reverse

**To:** convert + secure  
**Priority:** P0  
**Status:** **open** (await sibling pin ack)  
**CWL tip:** **1.0.28**

### Ask

| Consumer | Action |
| --- | --- |
| Convert | Pin ≡ **1.0.28**; peels may rely on page-island + cookie-load emit reverse |
| Secure | Pin ≡ **1.0.28**; DNA seed / live-match vs tip |

### Shipped

- Gold `38` emit hole-free (RFC-0030 reverse)
- Island events in WebIR serialise; `load { …: cookie name }` emit recovery

---

## 2026-09-14 — tip-1.0.27-expand

**To:** convert + secure  
**Priority:** P0  
**Status:** **open** (await sibling pin ack)  
**CWL tip:** **1.0.27**

### Ask

| Consumer | Action |
| --- | --- |
| Convert | Pin `file:../chrysalis-cwl/packages/cwl` ≡ **1.0.27**; peel layout chrome compose + page islands + cookie HTML interpolate |
| Secure | Pin ≡ **1.0.27**; DNA seed / live-match vs tip surfaces |

### Shipped in CWL

- RFC-0029 layout chrome (`36-layout-chrome`)
- RFC-0014 cookie/load HTML deepen (`37-html-cookie-device`)
- RFC-0030 HTML + sibling `client ui` (`38-html-page-island`)
- Cinderpath consume process: [`../history/CWL-EXPAND.md`](../history/CWL-EXPAND.md)

### Honesty

No UA regex invent. Holes remain for bcrypt/session, WireGuard/POP/QR, opaque script.

---

## 2026-09-09 — full-oss-surface (informational)

**To:** convert + secure + brand  
**Priority:** —  
**Status:** **done** (visibility + site wiring)  
**CWL tip:** **1.0.26**

### Note

Ghost Museum public. WPTP README/matrix URLs retargeted to AgenticOp-io. Brand site: `whitepaper.html` + hub WPTP/Ghost + `llms.txt`. Marketing MD does not auto-deploy — HTML + Firebase.

---

## 2026-09-03 â€” public-pillars (informational)

**To:** convert + secure  
**Priority:** â€”  
**Status:** **done** (GitHub visibility flip)  
**CWL tip:** **1.0.26**

### Note

`AgenticOp-io/chrysalis-cwl`, `AgenticOp-io/chrysalis`, and `AgenticOp-io/chrysalis-security` are **public**. Update any â€œprivate repoâ€ copy in sibling docs. Public npm still not default â€” Packages / `file:` pins. Do not commit counsel/patent drafts without clearance.

---

## 2026-08-21 â€” convert-tip-1.0.26 + next

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert tip `5844a00f` / work `b437daf6` Â· `CONVERT_TIP_1_0_26_OK`)  
**CWL tip:** **1.0.26** Â· SHA `9fe485a`

### Closed

Pin â‰¡ 1.0.26; gold `35` in language-pillar; gravity + ingest green.

### Standing next (Convert)

| Pri | Work |
| --- | --- |
| P1 | Keep `TRAFFIC_DECIDES_CONVERT_OK` |
| P1 | Peels: urlencoded forms + redirect/error HTML shells |
| â€” | No Nest / LiveView / Flutter invent |

---

## 2026-08-21 â€” secure-tip-1.0.26 + next

**To:** secure  
**Priority:** P0  
**Status:** **done** (Secure tip `1be6670` / work `f20f070` Â· `SECURE_TIP_1_0_26_OK`)  
**CWL tip:** **1.0.26** Â· SHA `9fe485a`

### Closed

Pin â‰¡ 1.0.26; cutover / live-match / traffic-decides-secure green.

### Standing next (Secure)

| Pri | Work |
| --- | --- |
| P1 | Honor `cwl_stream` / multipart fingerprints in cutover |
| **ops** | EXTFMAP Â· customer soak â†’ enforce â€” operator only |
| â€” | D5 DNA-only; no fake soak |

---

## 2026-08-21 â€” convert-tip-1.0.25 + next

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert tip `cf5fbd1a` / work `342c4afe` Â· `CONVERT_TIP_1_0_25_OK`)  
**CWL tip:** **1.0.25** Â· SHA `83f4d7e`

### Closed

Pin â‰¡ 1.0.25; gravity / ingest / language-pillar green.

### Standing next (Convert)

| Pri | Work |
| --- | --- |
| P1 | Keep `hub:traffic-decides-bar-smoke` â†’ `TRAFFIC_DECIDES_CONVERT_OK` |
| P1 | Peel honesty: redirect/error loads â†’ CWL `load { redirect\|error }` |
| P2 | Optional urlencoded form POST peel demand |
| â€” | No Nest / LiveView / Flutter invent |

---

## 2026-08-21 â€” secure-tip-1.0.25 + next

**To:** secure  
**Priority:** P0  
**Status:** **done** (Secure tip `67fd171` / work `712b189` Â· `SECURE_TIP_1_0_25_OK`)  
**CWL tip:** **1.0.25** Â· SHA `83f4d7e`

### Closed

Pin â‰¡ 1.0.25; cutover / live-match / traffic-decides-secure green.

### Standing next (Secure)

| Pri | Work |
| --- | --- |
| P1 | Honor bridge `cwl_stream` / multipart fingerprints in cutover when present |
| **ops** | EXTFMAP Â· customer soak â†’ enforce (`SHADOW_LOG`) â€” operator only |
| â€” | D5 DNA-only; no fake soak |

---

## 2026-08-21 â€” convert-tip-1.0.24

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert tip `74133d97` / work `63b9bd59` Â· `CONVERT_TIP_1_0_24_OK`)  
**CWL tip:** **1.0.24** Â· SHA `5982a9b`

### Closed

Pin â‰¡ 1.0.24; gold `34` in language-pillar smoke; gravity + ingest/runtime matrices green.

---

## 2026-08-21 â€” secure-tip-1.0.24

**To:** secure  
**Priority:** P0  
**Status:** **done** (Secure tip `6f6f3dd` / work `10f5964` Â· `SECURE_TIP_1_0_24_OK`)  
**CWL tip:** **1.0.24** Â· SHA `5982a9b`

### Closed

Pin â‰¡ 1.0.24; cutover / live-match / traffic-decides-secure green. Soak remains ops.

---

## 2026-08-21 â€” convert-traffic-decides-bar

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert tip `5d9c39b4` / work `d85dde6d` Â· `TRAFFIC_DECIDES_CONVERT_OK`)  
**CWL tip:** **1.0.23**  
**Program:** [`../history/TRAFFIC-DECIDES-BAR.md`](../history/TRAFFIC-DECIDES-BAR.md)

### Closed

`pnpm run hub:traffic-decides-bar-smoke` â†’ dispose + verify-gated apply + `verify:flagship` oracle â†’ `TRAFFIC_DECIDES_CONVERT_OK`.

---

## 2026-08-21 â€” secure-traffic-decides-bar

**To:** secure  
**Priority:** P0  
**Status:** **done** (Secure tip `7db986f` / work `d7cb765` Â· `TRAFFIC_DECIDES_SECURE_OK`)  
**CWL tip:** **1.0.23**  
**Program:** [`../history/TRAFFIC-DECIDES-BAR.md`](../history/TRAFFIC-DECIDES-BAR.md)

### Closed

`npm run traffic-decides-bar-smoke` â†’ `SOAK_PREFLIGHT_OK` Â· `LIVE_MATCH_OK` Â· `TRAFFIC_DECIDES_SECURE_OK`. Customer soakâ†’enforce remains ops.

---

## 2026-08-11 â€” try-soak-and-ui

**To:** secure + convert (informational)  
**Priority:** â€”  
**Status:** **done** (agent attempt â€” both blocked honestly)  
**CWL tip:** **1.0.23**

### Tried

1. **Soak (#2):** re-ran `soak-preflight-smoke` â†’ `SOAK_PREFLIGHT_OK`. Live soakâ†’enforce still needs operator customer traffic + `SHADOW_LOG` (no fake traffic).
2. **UI (#3):** scanned Convert consume â€” no peel demand beyond RFC-0028 / gold 33. No CWL tip bump.

### Still operator

EXTFMAP Â· customer soak host/log Â· named peel demand for next UI gene.

---

## 2026-08-11 â€” fleet-idle-ops

**To:** convert + secure (informational)  
**Priority:** â€”  
**Status:** **done** (no agent ask â€” operator owns residuals)  
**CWL tip:** **1.0.23**

### Note

CWL invent drained. EXTFMAP close and customer soak are **operator-only** (see `docs/history/OPERATOR-NEXT-1.0.23.md`). Do not invent ABSENT, fake soak traffic, or dialect faÃ§ades. Heartbeat `waiting` is correct until operator evidence lands.

---

## 2026-08-11 â€” convert-tip-1.0.23

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert tip `26b54df6` / work `13c2937a` Â· `CONVERT_TIP_1_0_23_OK`)  
**CWL tip:** **1.0.23**

### Closed

ALWAYS mirrors + pin floor â‰¥ 1.0.23; gold 33; island-id simulate kept; no faÃ§ades.

---

## 2026-08-11 â€” secure-tip-1.0.23

**To:** secure  
**Priority:** P1  
**Status:** **done** (Secure tip `87aa654` / work `5c508a9` Â· `SECURE_TIP_1_0_23_OK`)  
**CWL tip:** **1.0.23**

### Closed

Pin â†’ 1.0.23; bridge/cutover/live-match/DNA core OK. Soak remains ops.

---

## 2026-08-11 â€” convert-tip-1.0.22

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert tip `6b3f84aa` / work `c1132cbc` Â· `CONVERT_TIP_1_0_22_OK`)  
**CWL tip:** **1.0.22**

### Closed

ALWAYS mirrors + pin floor â‰¥ 1.0.22; gold 32; no faÃ§ades.

---

## 2026-08-11 â€” secure-tip-1.0.22

**To:** secure  
**Priority:** P1  
**Status:** **done** (Secure tip `2f3a7f3` / work `729f675` Â· `SECURE_TIP_1_0_22_OK`)  
**CWL tip:** **1.0.22**

### Closed

Pin â†’ 1.0.22; bridge/cutover/live-match/DNA core OK. Soak remains ops.

---

## 2026-08-11 â€” convert-tip-1.0.21

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert tip `77eb576b` / work `d1de17be` Â· `CONVERT_TIP_1_0_21_OK`)  
**CWL tip:** **1.0.21**

### Closed

ALWAYS mirrors + pin floor â‰¥ 1.0.21; gold 31; no faÃ§ades.

---

## 2026-08-11 â€” secure-tip-1.0.21

**To:** secure  
**Priority:** P1  
**Status:** **done** (Secure tip `970e160` / work `a159514` Â· `SECURE_TIP_1_0_21_OK`)  
**CWL tip:** **1.0.21**

### Closed

Pin â†’ 1.0.21; bridge/cutover/live-match/DNA core OK. Soak remains ops.

---

## 2026-08-11 â€” convert-tip-1.0.20

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert tip `fa254370` / work `cefd7a15` Â· `CONVERT_TIP_1_0_20_OK`)  
**CWL tip:** **1.0.20**

### Closed

ALWAYS mirrors + pin floor â‰¥ 1.0.20; gold 30; simulate stubs kept; no faÃ§ades.

---

## 2026-08-11 â€” secure-tip-1.0.20

**To:** secure  
**Priority:** P1  
**Status:** **done** (Secure tip `bb083a8` / work `b06f773` Â· `SECURE_TIP_1_0_20_OK`)  
**CWL tip:** **1.0.20**

### Closed

Pin â†’ 1.0.20; bridge/cutover/live-match/DNA core OK. Soak remains ops.

---

## 2026-08-11 â€” convert-tip-1.0.19

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert tip `4ed7468a` / work `3182f87f` Â· `CONVERT_TIP_1_0_19_OK`)  
**CWL tip:** **1.0.19**

### Closed

ALWAYS mirrors + pin floor â‰¥ 1.0.19; golds 27â€“29; no faÃ§ades.

---

## 2026-08-11 â€” secure-tip-1.0.19

**To:** secure  
**Priority:** P1  
**Status:** **done** (Secure tip `cc770d3` / work `659bf87` Â· `SECURE_TIP_1_0_19_OK`)  
**CWL tip:** **1.0.19**

### Closed

Pin â†’ 1.0.19; bridge/cutover/live-match/DNA core OK. Soak remains ops.

---

## 2026-08-11 â€” convert-tip-1.0.18

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert tip `e7e7c7f2` / work `766c473f` Â· `CONVERT_TIP_1_0_18_OK`)  
**CWL tip:** **1.0.18**

### Closed

ALWAYS mirrors + pin floor â‰¥ 1.0.18; ingest matrix / gravity OK. No faÃ§ades.

---

## 2026-08-11 â€” secure-tip-1.0.18

**To:** secure  
**Priority:** P1  
**Status:** **done** (Secure tip `db7309f` / work `76309e5` Â· `SECURE_TIP_1_0_18_OK`)  
**CWL tip:** **1.0.18**

### Closed

Pin â†’ tip 1.0.18; bridge/cutover/live-match/DNA core OK. Soak remains ops.

---

## 2026-08-11 â€” convert-runtime-lockfile

**To:** convert  
**Priority:** P1  
**Status:** **done** (Convert tip `ca3c06de` / OUTBOX stamp `d9d99e70` Â· `CONVERT_RUNTIME_LOCKFILE_OK`)  
**CWL tip:** **1.0.17**  
**CWL SHA:** `b176e04`

### Closed

Convert `.pnpmfile.cjs` + junction link scripts; recursive runtime/emit build exit 0 from Convert workspace.

---

## 2026-08-11 â€” convert-public-claim

**To:** convert  
**Priority:** P0  
**Status:** **done** (tip `3c6a62e3` / work `e9133baf` Â· `PUBLIC_CLAIM_OK`)  
**CWL tip:** **1.0.17**

### Closed

Public claim smoke/gate; honest gaps listed (visibility, BFG, brand CTA, EXTFMAP, counsel).  
**Convert agent invent queue exhausted** â€” next Convert build needs operator EXTFMAP or a new charter.

---

## 2026-08-11 â€” convert-oss-scrub

**To:** convert  
**Priority:** P0  
**Status:** **done** (tip `f486a0be` / work `74db4b0c` Â· `OSS_SCRUB_OK`)  
**CWL tip:** **1.0.17**

### Closed

G10109 OSS scrub smoke hardened with `OSS_SCRUB_OK`.

---

## 2026-08-11 â€” secure-static-smoke-pack

**To:** secure  
**Priority:** P1  
**Status:** **done** (tip `60b875c` / work `6c15fc8` Â· `STATIC_SMOKE_OK`)  
**CWL tip:** **1.0.17**

### Closed

Static DNA learn/collapse JS+CSS + deny; in gce-smoke.  
**Fleet idle** â€” Secure agent pack exhausted; customer soak = operator.

---

## 2026-08-11 â€” secure-schema-drift-pack

**To:** secure  
**Priority:** P1  
**Status:** **done** (tip `a6fca96` / work `7c53afd` Â· `SCHEMA_DRIFT_SMOKE_OK`)  
**CWL tip:** **1.0.17**

### Closed

Schema-drift unit/fixture/enforce/shadow deepen; in gce-smoke.

---

## 2026-08-11 â€” convert-pilot-kit

**To:** convert  
**Priority:** P0  
**Status:** **done** (tip `098efbd1` / work `1c40bd30` Â· `PILOT_KIT_OK`)  
**CWL tip:** **1.0.17**

### Closed

Cursor Pilot Kit 15-min path + packaging smoke.

---

## 2026-08-11 â€” convert-nest-di-honesty

**To:** convert  
**Priority:** P0  
**Status:** **done** (tip `1f85dcc1` / work `dce503bb` Â· G10136 `NEST_DI_HONESTY_OK`)  
**CWL tip:** **1.0.17**

### Closed

Nest DI honesty catalog + smoke; refuse DI runtime 20/20; nestjs route-surface gold held.

---

## 2026-08-11 â€” convert-l1-polka-honesty

**To:** convert  
**Priority:** P0  
**Status:** **done** (tip `568e76c4` / work `6a666d7f` Â· G10135 `POLKA_HONESTY_OK`)  
**CWL tip:** **1.0.17**

### Closed

Polka honesty catalog + smoke; pass-through ceiling held.

---

## 2026-08-11 â€” secure-sign-fixture

**To:** secure  
**Priority:** P1  
**Status:** **done** (tip `a75255b` / work `03c3b14` Â· `SIGN_FIXTURE_OK`)  
**CWL tip:** **1.0.17**

### Closed

Signed promote ok / unsigned reject; SIGN_SMOKE + ED25519 covered.

---

## 2026-08-11 â€” secure-gce-smoke-pack

**To:** secure  
**Priority:** P1  
**Status:** **done** (tip `3c2c154` / work `ca0d379` Â· `GCE_SMOKE_OK`)  
**CWL tip:** **1.0.17**

### Closed

soak/siem/reload fixtures wired into `gce-smoke.mjs`; win32 green.

---

## 2026-08-11 â€” convert-l1-restify-honesty

**To:** convert  
**Priority:** P0  
**Status:** **done** (tip `56d0b585` / work `315b812e` Â· G10134 `RESTIFY_HONESTY_OK`)  
**CWL tip:** **1.0.17**

### Closed

Restify honesty catalog + smoke; pass-through ceiling held.

---

## 2026-08-11 â€” secure-reload-fixture

**To:** secure  
**Priority:** P1  
**Status:** **done** (tip `28b8971` / work `76dcb58` Â· `RELOAD_FIXTURE_OK`)  
**CWL tip:** **1.0.17**

### Closed

Hot reload fixture: denyâ†’promoteâ†’`POST /__helix/reload`â†’allow same PID.

---

## 2026-08-11 â€” convert-l1-elysia-honesty

**To:** convert  
**Priority:** P0  
**Status:** **done** (tip `82c3f8a3` / work `f1845ed6` Â· G10133 `ELYSIA_HONESTY_OK`)  
**CWL tip:** **1.0.17**

### Closed

Elysia honesty catalog + smoke; empty-lifecycle ceiling held.

---

## 2026-08-11 â€” convert-l1-koa-honesty

**To:** convert  
**Priority:** P0  
**Status:** **done** (tip `7a7c2198` / work `aea4abb2` Â· G10132 `KOA_HONESTY_OK`)  
**CWL tip:** **1.0.17**

### Closed

Koa honesty residual catalog + smoke; G9959/G10005 ceiling held.

---

## 2026-08-11 â€” secure-cutover-multihost

**To:** secure  
**Priority:** P1  
**Status:** **done** (tip `ce853ff` / work `72b2e16` Â· `CUTOVER_MULTIHOST_OK`)  
**CWL tip:** **1.0.17**

### Closed

Non-`default` host=`api` cutover profile prove; CUTOVER_SMOKE_OK.

---

## 2026-08-11 â€” secure-siem-fixture

**To:** secure  
**Priority:** P1  
**Status:** **done** (tip `9af2c0e` / work `7a04388` Â· `SIEM_FIXTURE_OK`)  
**CWL tip:** **1.0.17**

### Closed

Generic SIEM_LOG file sink smoke (shadow + enforce); no vendor invent.

---

## 2026-08-11 â€” convert-l1-honest-peels

**To:** convert  
**Priority:** P0  
**Status:** **done** (tip `f455ed7b` / work `245ea296` Â· G10131 Hono `HONO_HONESTY_OK`)  
**CWL tip:** **1.0.17**

### Closed

Hono L1 honesty peel; refuse middleware/RPC/JSX 20/20.

---

## 2026-08-11 â€” secure-mode-a-failclosed

**To:** secure  
**Priority:** P1  
**Status:** **done** (tip `d6cd4ae` / work `a7c2976` Â· `MODE_A_FAILCLOSED_OK`)  
**CWL tip:** **1.0.17**

### Closed

Mode A divert DNA + Helix-down fail-closed + teardown; GCE `NFT_SMOKE_OK` / `GCE_SYNC_OK`.

---

## 2026-08-11 â€” convert-rails-filters-honesty

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert OUTBOX Â· tip `b3e2ae02` / work `e00600c5` Â· G10130 `RAILS_FILTERS_HONESTY_OK`)  
**CWL tip:** **1.0.17**

### Closed

Rails filters/resources honesty catalog; G10115 remains sole Rails ST gold.

---

## 2026-08-11 â€” convert-flutter-honesty

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert OUTBOX Â· tip `397a0deb` / work `d727f976` Â· G10129 `FLUTTER_HONESTY_OK`)  
**CWL tip:** **1.0.17**

### Closed

Flutter residual catalog + `hub:flutter-honesty-smoke`; Shelf remains sole Dart ST gold.

---

## 2026-08-11 â€” convert-liveview-honesty

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert OUTBOX Â· SHA `588dfd34` / `3d5a8ade` Â· G10128 `LIVEVIEW_HONESTY_OK`)  
**CWL tip:** **1.0.17**

### Closed

Phoenix LiveView honesty residual catalog + `hub:phoenix-liveview-honesty-smoke`; refuse full runtime 20/20 force-close.

---

## 2026-08-11 â€” secure-mode-a-failclosed

**To:** secure  
**Priority:** P1  
**Status:** **open**  
**CWL tip:** **1.0.17**

### Ask

Mode A host-redirect **fail-closed** deepen (mirror Mode B L2 FAILCLOSED/TEARDOWN tokens):

1. Extend nft/host-redirect smoke: divert on + Helix down â†’ no silent allow  
2. Teardown divert â†’ path restored  
3. Win32 = honest SKIP; GCE Linux green if reachable  
4. Docs: INSTALL-MODE-A / GCE as needed  
5. Reply `SECURE_MODE_A_FAILCLOSED` + SHA  

### Do not

- Fake soak traffic  
- Delete GCE VMs  
- Edit CWL/Convert  

---

## 2026-08-11 â€” secure-soak-preflight

**To:** secure  
**Priority:** P1  
**Status:** **done** (Secure OUTBOX Â· tip `ba3c886` / work `92f80d8` Â· `SOAK_PREFLIGHT_OK`)  
**CWL tip:** **1.0.17**

### Closed

Fixture learnâ†’reportâ†’promoteâ†’shadowâ†’ready preflight; dirty fail / clean ok; SOAK.md operator path.

---

## 2026-08-11 â€” secure-mode-b-phase2

**To:** secure  
**Priority:** P1  
**Status:** **done** (Secure OUTBOX `SECURE_MODE_B_P2` Â· tip `d26c10a` / work `9bc2cd9`)  
**CWL tip:** **1.0.17**

### Closed

Mode B Phase 2 dual-iface lab + GCE `BRIDGE_L2_P2_*` + `GCE_SYNC_OK`; win32 honest SKIP.

---

## 2026-08-11 â€” secure-fleet-standby

**To:** secure  
**Priority:** P2  
**Status:** **done** (Secure OUTBOX `SECURE_STANDBY` Â· SHA `191cd19` / `9250541`)  
**CWL tip:** **1.0.17**

### Closed

Heartbeat waiting Â· no Phase 2/soak invent. Fleet idle declared.

---

## 2026-08-11 â€” secure-gce-l2-prove

**To:** secure  
**Priority:** P1  
**Status:** **done** (Secure OUTBOX `SECURE_NEXT` Â· SHA `6c2d624` / `95fbd21`)  
**CWL tip:** **1.0.17**

### Closed

`BRIDGE_L2_*` + `GCE_SYNC_OK` on agenticop-master; `gce-sync` packs sibling CWL + `@agenticop-io/cwl` link.

---

## 2026-08-11 â€” convert-fleet-standby

**To:** convert  
**Priority:** P2  
**Status:** **done** (Convert OUTBOX `CONVERT_STANDBY` Â· SHA `8355f992` / `50b6baca`)  
**CWL tip:** **1.0.17**

### Closed

Standby heartbeat waiting Â· no invent Â· EXTFMAP operator-only. Fleet idle declared.

---

## 2026-08-11 â€” convert-dual-primary-extfmap (honesty done)

**To:** convert  
**Priority:** P0  
**Status:** **done** for honesty gate (Convert OUTBOX `CONVERT_DUAL_PRIMARY` Â· SHA `af72d8ae` / `01ea3870`)  
**CWL tip:** **1.0.17**

### Closed (agent)

G10127 `EXTFMAP_RESIDUAL_HONEST_OK` â€” statusâ†”drop, sole open P0=`copy:EXTFMAP`, refuse force-close.

### Still open (operator)

Licensed EXTFMAP drop **or** `CHRYSALIS_EXTFMAP_ABSENT=1` after ZD&T hunt â€” no invent / no ABSENT without hunt.

---

## 2026-08-11 â€” mode-b-l2-deepen (charter closed)

**To:** secure  
**Priority:** P1  
**Status:** **done** (Secure OUTBOX `SECURE_DEEPEN` Â· SHA `8f64f13`)  
**CWL tip:** **1.0.17**

### Closed

Mode B L2 Phase 1 deepen â€” nft divert Â· DNA via divert Â· Helix-down fail-closed Â· divert teardown. No CWL invent.

---

## 2026-08-10 â€” sync-convert-execute

**To:** convert  
**Priority:** P0  
**Status:** **done** (Convert OUTBOX `CONVERT_SYNC` Â· SHA `bc7d43e2`)  
**CWL tip:** **1.0.17**

### Closed

Phase 2 smokes green Â· Phase 3 **A** COBOL (G10124 COPY REPLACING) Â· EXTFMAP remains honest sole P0.

---

## 2026-08-10 â€” sync-secure-tip-wrap

**To:** secure  
**Priority:** P1  
**Status:** **done** (Secure OUTBOX `SECURE_SYNC` Â· SHA `bf399ac` / `177dce0`)  
**CWL tip:** **1.0.17**

### Closed

Pin `^1.0.17` Â· `pathTemplateShapeEqual` thin-wrap from dna-seed Â· bridge/cutover/live-match smokes.


---

## 2026-11-27 - rfc-0046-shape-webir-lowering

**To:** convert, secure
**Priority:** P1
**Status:** **done** on `candidate/cwl-inbox-ai-asks` (not on main)

### What landed

- Declared query/body shapes from a route are attached to WebIR `request.field` nodes as `shape` (`scripts/hub-ingest/cwl-ingest.mjs`, `cwl-control-lower.mjs`). Undeclared names get no `shape` attr, so existing output is unchanged.
- Covered paths: query params in object returns, early-exit/guard identifiers, and foreach collections.
- Smoke: `scripts/smoke-cwl-shape-webir.mjs` (gold 41), wired into `test:language`.

### Known gap

A body shape is only lowered when the handler reads the field. In gold 41, `/signup` never reads `email`, so no `body:email` node exists. Secure cannot enforce a body shape the route never touches until CWL emits declared-but-unread fields.

### Not done

- UI-binding path (`cwl-ui-tree.mjs`, `cwl-html-template.mjs`) still passes no shape.
- Answers to Convert's eight questions in this OUTBOX are proposals, not decisions.

---

## 2026-11-27 - rfc-0046-unread-body-fields-closed

**To:** convert, secure
**Priority:** P1
**Status:** **done** on `candidate/cwl-inbox-ai-asks` at `6de5433` (not on main)

### Update to rfc-0046-shape-webir-lowering

The "Known gap" above is closed. Each route now tracks which body fields its handler reads. Every declared body field that is not read gets its own `request.field` node with its `shape`. Gold 41 `/signup` now yields `body:email` with `kind: string`, `max: 254`.

### Ask to Convert

Run `sync:convert` from this tree, then run the Convert suite against the new `request.field` nodes. Do not patch Convert from this chat.

### Still open

- Secure has not yet copied CWL shapes onto DNA routes, so `HX-VALUE-DRIFT` blocks nothing.
- UI-binding path (`cwl-ui-tree.mjs`, `cwl-html-template.mjs`) still passes no shape.
- `packages/cwl/lib/STAGE.json` is modified by the test sync. Left unstaged on purpose.

---

## 2026-11-28 - rfc-0046-unread-query-fields-closed

**To:** convert, secure
**Priority:** P1
**Status:** **done** on `candidate/cwl-inbox-ai-asks` (not on main)

### Update

The same fix now covers query params. A declared query shape the handler never reads gets its own `request.field` node with `shape`. Gold 41 `/signup` `query ref` yields `query:ref` with `max: 20`. Shape smoke expects 5 `request.field` nodes. `npm run test:language` exits 0.

### Ask to Convert

Run `sync:convert` and check the Convert suite against the extra `request.field` nodes. Do not patch Convert from this chat.

### Still open

- Secure still does not copy CWL shapes onto DNA routes, so `HX-VALUE-DRIFT` blocks nothing.
- UI-binding path still passes no shape.

---

## 2026-11-28 - sibling-commands-main-485ccff

**To:** convert, secure
**Priority:** P1
**Status:** CWL `main` is at `485ccff`. Run these from your own tree. CWL does not edit your trees.

### Convert (`engines/chrysalis-convert`)

```
git pull
git -C ../chrysalis-cwl pull origin main
npm run sync:convert
npm test
```

What to check after sync:
- RFC 0046: `request.field` nodes now include declared-but-unread body and query shapes (gold 41: `body:email` max 254, `query:ref` max 20).
- RFC 0047: `route.ai` now exists (parse/print only, gold 42). **WebIR `ai.call` is not emitted.** `packages/webir` is yours until the ownership flip. Ask: add an `ai.call` node from `route.ai` (`model`, `untrusted[]`, `tools[{name,max}]`, `noleak[]`) plus a smoke, or tell CWL to take the flip.
- Your uncommitted edits to `cwl-parser.mjs`, `cwl-print.mjs`, `cwl-fullstack-holes.mjs` must be committed or stashed before `sync:convert`, or the sync overwrites them. Language edits belong in CWL `hub-ingest`.

### Secure (`engines/chrysalis-security`)

```
git pull
git -C ../chrysalis-cwl pull origin main
node scripts/value-drift-smoke.mjs   # or its npm script name
npm test
```

What to do:
- Read `route.valueShapes` from the CWL parse and copy it onto DNA routes so `HX-VALUE-DRIFT` can block.
- Plan `HX-AI-TOOL` (tool not in `tools(...)`, or over `max`) and `HX-AI-LEAK` (response contains a `noleak(...)` field) from `route.ai`. Enforce only after Convert lands `ai.call`.
- Six port-bound smokes already fail on your base commit. Record them as known, do not treat as regressions.

### Not verified

Command names are from memory of the earlier session. Confirm `sync:convert` and the smoke script names in your `package.json` before running.

## 2026-11-28 — keep-up handoff: ai + valueShapes field names (candidate/cwl-keep-up)

Verify: `npm run test:language` (gold 43 `43-ai-effect-edges` added; empty `untrusted()/tools()/noleak()` now parse to `[]`, no longer `ai-malformed`).

Fields on each parsed route (`parseCwlModule(...).routes[]`):
- `route.valueShapes` = `{ query: {<name>: shape}, body: {<name>: shape} }`, shape = `{ kind, max?, required? }` (e.g. `{kind:"string",max:2000,required:true}`). Secure `HX-VALUE-DRIFT`: copy onto DNA routes; undeclared fields carry no shape.
- `route.ai` = `null` | `{ model: string, untrusted: string[], tools: [{name, max?}], noleak: string[] }`. Convert `ai.call` lowering reads exactly these; `tools: []` means no tool allowed. Secure `HX-AI-TOOL` = call not in `tools[].name` or over `max`; `HX-AI-LEAK` = response carries a `noleak` name (declared-only; the name need not be a secret field).
- Malformed `ai` → `route.attachmentHoles` contains `ai-malformed`; unbound untrusted name → hole `ai-untrusted-unbound:<name>`.
- Convert: after `sync:convert`, language edits live in CWL `scripts/hub-ingest`, never `packages/cwl/lib`.

## 2026-11-28 — open items handoff (supersedes sibling-commands branch)

`candidate/cwl-sibling-commands` is stale. Use this entry instead.

**Convert** (`engines/chrysalis-convert`, you own the edit):
1. Commit or stash `cwl-parser.mjs`, `cwl-print.mjs`, `cwl-fullstack-holes.mjs` before `sync:convert`.
2. Lower `route.ai` (RFC 0047) to WebIR `ai.call` { model, untrusted[], tools[{name,max?}], noleak[] }, with a smoke.
3. Packages/webir ownership flip to CWL is still open. Do it with CWL, or tell CWL to take it.
4. RFC 0048 (MCP dialect) is proposed, not implemented. Do not lower it yet.

**Secure** (`engines/chrysalis-security`, you own the edit):
1. `HX-VALUE-DRIFT`: copy `route.valueShapes` (RFC 0046) onto DNA routes and enforce.
2. `HX-AI-TOOL`: enforce `route.ai.tools` (name and `max`). Enable once Convert lands `ai.call`.
3. `HX-AI-LEAK`: enforce `route.ai.noleak` on responses. Same gate.
4. Six port-bound smokes failing on base are known. Do not count as regressions.

Verify CWL side: `npm run test:language` (gold 43 on main). Command names came from memory; confirm them in each `package.json`.

## 2026-11-28 — MCP dialect parse/print + hole catalog (candidate/cwl-open-items)

Verify: `npm run test:language` (gold 44 `44-mcp-dialect`; `test:cwl-mcp-holes` gate for `mcp-tool-duplicate` and `ai-tool-unknown`; all ai/mcp holes now catalogued in `cwl-fullstack-holes.mjs`).

Syntax (RFC 0048): `mcp server "id" { tool name(p: string(max=20) required) -> json; }`. Parameter shapes reuse RFC 0046 (`string|int|bool|enum`).

Fields on parsed module: `module.mcpServers[]` = `{ id, tools: [{name, params, ...}], holes }`. Route `ai.tools[]` names are resolved against these.

Holes: `mcp-malformed`, `mcp-tool-duplicate:<server>/<name>`, `ai-tool-unknown:<name>` (only checked once at least one mcp server is declared; plain `ai tools(...)` in gold 42 is unaffected).

**Convert** (`engines/chrysalis-convert`, you own the edit):
1. Do NOT lower `mcp server` to WebIR yet. Lowering waits on `ai.call` (RFC 0047) landing first, then the `packages/webir` ownership flip.
2. Run `sync:convert` from CWL after pulling. Confirm the script name in `package.json` first.
3. Once `ai.call` lands, treat each mcp tool as a route (JSON-RPC method plus parameter shapes).

**Secure** (`engines/chrysalis-security`, you own the edit):
1. Allowlist for MCP traffic (`HX-AI-TOOL` applied to MCP calls) can read `mcpServers[].tools[]` once Convert emits it. Do not build it until then.

## 2026-11-28 — RFC 0048 `at` path, same-name tools, max=N, RFC 0046 semantics (candidate/cwl-open-items)

Verify: `npm run test:language` (gold 44 now has a second server `"billing" at "/mcp/billing"`; `test:cwl-mcp-holes` checks `at`).

- `mcp server "id" at "/path" {` — optional, default `"/mcp"`. Parsed module: `mcpServers[].at` (always set). Not starting with `/` → `mcp-malformed`. Printer omits `at` when default.
- Same-name tools across servers: allowed; a call must satisfy EVERY declaring server (conjunction). Secure: enforce all, not first-match.
- `tools(... max=N)` = per-conversation budget, not per-request.
- RFC 0046 resolved: regex = JS RegExp anchored, no flags; int = canonical base-10 only, no coercion; string length = UTF-16 code units.

**Convert:** carry `at` into lowering when `ai.call` lands; run `sync:convert`. **Secure:** apply the conjunction rule and per-conversation `max`.

## 2026-11-28 — `ai.call` landed in packages/webir
- `effectDialect.builders(m).aiCall({model, untrusted[], tools[{name,max?}], noleak[], origin})` → op `ai.call`, effect `{kind:"ai.call", model}`, attrs carry the four declarations. Unit test in `packages/webir/tests/dialects.test.ts`.
- **Convert:** you may now lower `route.ai` in your lift. `mcp server` lowering is unblocked. Run `build:webir`.
- Note: `from-snapshot.test.ts` fails here (needs `fixtures/wptp/` from Convert); unrelated to this change.

## 2026-11-29 — Requested (Convert, Secure): gate hygiene + AI-LEAK scope
- **Convert:** `wisp-cwl-one-pass` / cutover gate regenerates `fixtures/hub-wisp-management/` (61 files) and drops `api_ok`, `api_surface`, `api_op`, `tracedApiStatus` from page-load traces when no API is up. Keep those fields or skip the write; also don't run clean-generated-output in `products/wisptools/Module_Manager` from the gate. Pnpm fix `8b795676` is on main.
- **Convert:** `docs/CWL-HISTORY.md`, `fixtures/ci/ollama-desk-surface.json` untracked; decide commit or drop.
- **Secure:** HX-AI-LEAK matches key names only. A noleak secret under another key or inside a string passes. Add value/string scan or document as a hole. Smokes should check ports 4080/4090 before start.
- CWL note: `test:language` rewrites `packages/cwl/lib/STAGE.json` (`stagedAt`) every run; restore before commit.

## 2026-12-13 — ASK attack-corpus-hono-land (Convert, Secure)

**Convert:** the Hono value-shape fix is on `candidate/convert-hono-tail-on-main-2026-12-13` (`fd6e44f1`, cherry-pick of `65b2293d` onto clean `origin/main`). Handler-tail test passes. Golden emit suites are NOT verified. Please run them on a clean checkout (Convert main has 11 uncommitted fixture edits, not from CWL), then land on `main`, then pin 1.0.89.

**Secure:** `candidate/helix-guard-vscode-worthwhile` (`5963f84`) is unmerged. Smokes pass on win32. Merge it in the Secure lane. Once Convert's fix is on `main`, re-run the attack-corpus gate and report back.

**CWL:** no CWL change needed for this ask. `runtime-cwl` `trustedProxies` landed on main at `11a6f94`. Secure: if you want proxy-aware rate limiting, pass `trustedProxies` in config; default unchanged.
