# 43 — ai effect edge cases (RFC-0047)

`untrusted()`, `tools()`, `noleak()` empty = empty list (`tools()` = no tool allowed), not `ai-malformed`. `noleak(message)` on a non-secret binding is accepted (declared only). Mixed with valueShapes (RFC 0046) in one route. Round-trips via gate-cwl-roundtrip.
