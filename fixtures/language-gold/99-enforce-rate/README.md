# 99 — Enforce declared rate limit (RFC-0050)

`rate.limit rpm N [burst B] [key ip|session|header NAME]`. Window is 60 s (rpm). Reject: `rate.exceeded`. Checked by `npm run test:cwl-enforce`.
