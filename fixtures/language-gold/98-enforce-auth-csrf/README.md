# 98 — Enforce declared auth and CSRF (RFC-0049)

`auth.require` and `csrf.verify` become per-route enforce facts (`cwlEnforcementFacts`). Rejects: `auth.missing`, `csrf.missing`, `csrf.mismatch`. Unnamed cookies stay holes. Checked by `npm run test:cwl-enforce`.
