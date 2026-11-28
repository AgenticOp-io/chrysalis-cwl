#!/usr/bin/env node
/** Gate: RFC-0048 negative cases — duplicate tool and unknown ai tool must surface holes. */
import { parseCwlModule } from "./hub-ingest/cwl-parser.mjs";
import { canonicalizeCwlModule } from "./hub-ingest/cwl-print.mjs";

const base = (tools, aiTools) => `module m;
mcp server "orders" {
${tools}
}
@route POST "/chat"
handler chat {
  effects: none;
  body message: string(max=20) required;
  ai model "bot" tools(${aiTools});
  return { ok: true };
}
`;
const cases = [
  ["mcp-tool-duplicate:orders/a", base("  tool a() -> json;\n  tool a() -> json;", "a")],
  ["ai-tool-unknown:nope", base("  tool a() -> json;", "a, nope")],
];
let bad = 0;
for (const [want, src] of cases) {
  const out = JSON.stringify(canonicalizeCwlModule(parseCwlModule(src, "mcp-holes.cwl")));
  if (!out.includes(want)) { console.error(`FAIL: missing ${want}`); bad++; }
}
if (bad) process.exit(1);
console.log("CWL_MCP_HOLES_OK");
