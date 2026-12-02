#!/usr/bin/env node
/** Gate: RFC-0051 cwl drift (pure function + pillar CLI; WebIR path runs when WebIR is available). */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseCwlModule } from "./hub-ingest/cwl-parser.mjs";
import { canonicalizeCwlModule } from "./hub-ingest/cwl-print.mjs";
import { cwlDrift } from "./hub-ingest/cwl-drift.mjs";

let bad = 0;
const eq = (name, a, b) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) { console.error(`FAIL ${name}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); bad++; }
};
const G = "fixtures/language-gold/100-drift";
const mod = (p) => canonicalizeCwlModule(parseCwlModule(readFileSync(p, "utf8"), p));
const declared = mod(`${G}/routes.cwl`);

const clean = cwlDrift(declared, mod(`${G}/clean/routes.cwl`));
eq("clean", [clean.ok, clean.driftCount, clean.holes], [true, 0, []]);

const d = cwlDrift(declared, mod(`${G}/drifted/routes.cwl`));
eq("ok", d.ok, false);
eq("added", d.addedRoutes, ["GET /debug"]);
eq("missing", d.missingRoutes, []);
eq("auth", d.auth.map((x) => [x.route, x.change]), [["POST /transfer", "dropped"], ["GET /me", "changed"]]);
eq("csrf+rate-untouched", [d.csrf, d.rate], [[], []]);

// a changed rate budget and an unobservable value shape
const rate = cwlDrift(declared, mod(`${G}/clean/routes.cwl`) && canonicalizeCwlModule(parseCwlModule(readFileSync(`${G}/routes.cwl`, "utf8").replace("rpm 30", "rpm 300"), "r.cwl")));
eq("rate-changed", rate.rate.map((x) => [x.route, x.change]), [["POST /transfer", "changed"]]);
const shaped = canonicalizeCwlModule(parseCwlModule(`module m;\n@route GET "/a"\nhandler a {\n  effects: none;\n  query q: string(max=5);\n  return { ok: true };\n}\n`, "s.cwl"));
const wider = canonicalizeCwlModule(parseCwlModule(`module m;\n@route GET "/a"\nhandler a {\n  effects: none;\n  query q: string(max=500);\n  return { ok: true };\n}\n`, "w.cwl"));
eq("shape-changed", cwlDrift(shaped, wider).valueShapes.map((x) => [x.route, x.part]), [["GET /a", "query"]]);
const bare = canonicalizeCwlModule(parseCwlModule(`module m;\n@route GET "/a"\nhandler a {\n  effects: none;\n  return { ok: true };\n}\n`, "b.cwl"));
eq("shape-hole", [cwlDrift(shaped, bare).ok, cwlDrift(shaped, bare).holes.map((h) => h.reason)], [true, ["value-shape-query-unobservable"]]);

// CLI: exit codes (.cwl code surface needs no WebIR)
const cli = (code) => spawnSync(process.execPath, ["scripts/cwl-cli.mjs", "drift", `${G}/routes.cwl`, `${G}/${code}`], { encoding: "utf8" });
eq("cli-clean-exit", cli("clean").status, 0);
const r = cli("drifted");
eq("cli-drift-exit", r.status, 1);
eq("cli-kind", JSON.parse(r.stdout).kind, "chrysalis.cwl.drift");
if (bad) process.exit(1);
console.log("CWL_DRIFT_OK");
