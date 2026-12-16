# Manager / worker

How the three pillars (CWL, Convert, Secure) are coordinated. This replaces the old pillar-sync INBOX/OUTBOX bus.

## Roles

- **Manager:** the CWL chat. It owns the plan, hands out work, checks results, and decides what lands.
- **Workers:** agents opened by the manager (Agent tool) inside the sibling repo's own path, e.g. `engines/chrysalis-convert`, `engines/chrysalis-security`. One worker per task.

## Rules

1. The manager gives each worker a self-contained prompt: goal, files, what is already ruled out, the candidate branch name, and what the final report must contain.
2. Workers push a `candidate/*` branch only. No deploy, no push to `main`, unless the manager says so in the prompt.
3. Workers work independently and end with a report: what changed, SHAs, what passed, what was not checked.
4. The manager reads the report, verifies the claim (runs the gate or checks the SHA), then lands it or sends the worker back with more instructions.
5. Language changes land in this repo first. Convert and Secure pull them via their own workers.
6. Decisions that are David's (for example Secure D3) go to David, not to a worker.
7. Open work that outlives the chat goes in the manager's memory (`open-work.md`), not in the repo.

## Source of truth

Git: branch SHAs and the repos themselves. There is no in-repo board, inbox, outbox or heartbeat. Do not recreate one.
