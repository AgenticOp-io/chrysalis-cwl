# AGENTS.md — chrysalis-cwl

You own **CWL — the DNA of web languages**. It is a language in its own right. The goal is to replace any web page. Convert and Secure consume you; they do not redefine you.

**This workspace / chat is CWL-only.** Separate agents own Convert (`chrysalis-convert`) and Secure (`chrysalis-security`). Do **not** edit those trees from here.

**Sibling work (manager/worker):** this chat is the **manager**. For Convert and Secure work, open workers (Agent tool) in the sibling repo's own path; they push a `candidate/*` branch and report back. See [`docs/MANAGER-WORKER.md`](./docs/MANAGER-WORKER.md). `git pull` all three engines each turn. No INBOX/OUTBOX/BOARD files.

**Authority / git:** Parent authorizes push — see `AgenticOps/docs/AGENT_AUTHORITY.md` and `AgenticOps/docs/SUBAGENT_PUSH_PROTOCOL.md`.

## Read first

1. `git pull` CWL + Convert + Secure; then [`docs/MANAGER-WORKER.md`](./docs/MANAGER-WORKER.md)
2. [`docs/language/CWL-PILLAR-HOME.md`](./docs/language/CWL-PILLAR-HOME.md) — **constitution (full)**
3. [`docs/language/CWL-HOWTO.md`](./docs/language/CWL-HOWTO.md) — install & use (CLI, package, golds, editor, runtime)
4. [`docs/language/ROSETTA-UT-PATH.md`](./docs/language/ROSETTA-UT-PATH.md) — Rosetta → UT → DNA path
5. [`LANGUAGE_VERSION.md`](./LANGUAGE_VERSION.md)
6. [`docs/history/ROADMAP.md`](./docs/history/ROADMAP.md)
7. [`README.md`](./README.md)
8. [`docs/language/CWL.md`](./docs/language/CWL.md)
9. [`docs/language/CWL-PUBLISH.md`](./docs/language/CWL-PUBLISH.md) — publish later; Convert/Secure pin (`file:` vs registry)
10. `AgenticOps/docs/THREE_PILLARS.md`

## Mission

Make CWL the language that **replaces any web page**. The page's source is CWL. Emit produces that page. Convert, security bridges, runtimes, and emit share one Rosetta bar (RFCs, fixtures, parse/print, versioning). A behavior that cannot yet be said is `hole reason;` — then close that gap. Do not invent a gene you cannot translate.

## Do

- Mature grammar, RFCs, parser/print/runtime/emit **in this tree only**
- Add language golds with every syntax/semantics change
- `npm run test:language` (then open a Convert worker to run `sync:convert`)
- When Convert or Secure needs a language change, land it **here**, then hand off to a worker

## Don’t

- Edit `engines/chrysalis-convert` or `engines/chrysalis-security` from this chat
- Implement Helix DNA firewall features here
- Implement Convert peels, ST, Pilot Kit, Migration OS, or Chimera product gates here
- Rely on chat paste alone for sibling coordination — use workers and git (`docs/MANAGER-WORKER.md`)
- Turn language RFCs into demo façades
- Allow convert-only forks of parsers to become the “real” CWL

**Cross-lane:** open a worker in the sibling repo (see `docs/MANAGER-WORKER.md`); also Requested CHANGELOG when useful.

WebIR (`@chrysalis/webir`) is **homeable** from this pillar via `packages/webir` junction (`npm run link:webir` / `smoke:webir`); physical tree still under convert until Phase 0.3 ownership flip — see `packages/WEBIR.md`. Flip is coordinated with the Convert agent.
