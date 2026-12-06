# CWL language version

| Field | Value |
| --- | --- |
| **Language** | Chrysalis Web Language (CWL) |
| **Goal** | DNA of web languages. Tip `1.0.89` adds declared value shapes, the `ai` effect, enforcement facts and `cwl drift`, so Convert and Secure can check what a page declares. |
| **Version** | `1.0.89` |
| **Status** | RFC-0046..0051: value shapes, ai effect, enforcement facts, drift; editor + docs |
| **Date** | 2026-12-06 |

## What this version means

- RFC-0046..0051: value shapes, `ai model` effect, enforcement facts (`cwl enforce`), `cwl drift`, mcp/enforce hole diagnostics in the LSP
- Prior tip **1.0.88:** DNA proof units (RFC-0045)
- Prior tip **1.0.87:** multi-fingerprint · `match bank` · `dna expect` (RFC-0044)

## Gate

```bash
npm run build:webir
CWL_REQUIRE_WEBIR=1 npm run test:language
```
