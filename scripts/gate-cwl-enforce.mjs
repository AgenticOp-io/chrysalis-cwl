#!/usr/bin/env node
/** Gate: RFC-0049/0050 enforcement facts + rate.limit round-trip. */
import { readFileSync } from "node:fs";
import { parseCwlModule } from "./hub-ingest/cwl-parser.mjs";
import { canonicalizeCwlModule, printCwlModule } from "./hub-ingest/cwl-print.mjs";
import { cwlEnforcementFacts } from "./hub-ingest/cwl-enforce.mjs";

let bad = 0;
const eq = (name, a, b) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) { console.error(`FAIL ${name}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); bad++; }
};
const load = (g) => parseCwlModule(readFileSync(`fixtures/language-gold/${g}/routes.cwl`, "utf8"), `${g}.cwl`);
const facts = (g) => cwlEnforcementFacts(canonicalizeCwlModule(load(g))).routes;

const a = facts("98-enforce-auth-csrf");
eq("transfer", [a[0].auth, a[0].csrf, a[0].holes], [{ cookie: "sid", reject: "auth.missing" }, { cookie: "csrf", reject: ["csrf.missing", "csrf.mismatch"] }, []]);
eq("get-me", [a[1].csrf, a[1].auth.cookie], [null, "sid"]);
eq("loose-holes", a[2].holes, ["auth-cookie-unnamed", "csrf-cookie-unnamed"]);

const r = facts("99-enforce-rate");
eq("rate-default", r[0].rate, { rpm: 60, windowSeconds: 60, burst: 60, by: "ip", header: null, reject: "rate.exceeded" });
eq("rate-session", [r[1].rate.burst, r[1].rate.by], [3, "session"]);
eq("rate-header", [r[2].rate.by, r[2].rate.header], ["header", "x-api-key"]);

// csrf on a safe method is not enforced and is flagged
const g = cwlEnforcementFacts(canonicalizeCwlModule(parseCwlModule(`module m;
@route GET "/x"
handler x {
  effects: csrf.verify cookie c;
  return { ok: true };
}
`, "g.cwl"))).routes[0];
eq("csrf-get", [g.csrf, g.holes], [null, ["csrf-safe-method"]]);

// malformed rate (burst 0 / unknown key) is dropped, never guessed
const m = canonicalizeCwlModule(parseCwlModule(`module m;
@route GET "/x"
handler x {
  effects: rate.limit rpm 5 burst 0;
  return { ok: true };
}
`, "m.cwl"));
eq("rate-malformed", m.routes[0].effects, []);

for (const gold of ["98-enforce-auth-csrf", "99-enforce-rate"]) {
  const once = printCwlModule(canonicalizeCwlModule(load(gold)));
  const twice = printCwlModule(canonicalizeCwlModule(parseCwlModule(once, "rt.cwl")));
  eq(`roundtrip-${gold}`, once, twice);
}
if (bad) process.exit(1);
console.log("CWL_ENFORCE_OK");
