#!/usr/bin/env node
/**
 * Smoke (RFC 0046): declared query/body shapes lower onto WebIR request.field attrs.
 * Uses fixtures/language-gold/41-value-shapes; undeclared fields must carry no shape.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { liftCwlFileToWebir } from "./hub-ingest/cwl-ingest.mjs";
import { loadWebir } from "./hub-ingest/load-webir.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cwlPath = join(ROOT, "fixtures/language-gold/41-value-shapes/routes.cwl");

const webir = await loadWebir();
const builder = new webir.ModuleBuilder({ sourceApp: "cwl-shape-smoke" });
liftCwlFileToWebir({
  webir,
  builder,
  wr: webir.webRequest.builders(builder),
  source: readFileSync(cwlPath, "utf8"),
  file: cwlPath,
  entryPath: cwlPath,
  language: "cwl",
});
const module = builder.finish();
const snapshot = JSON.parse(webir.moduleToGoldenSnapshot(module, { relativizeProjectRoot: dirname(cwlPath) }));

/** @param {unknown} v @param {Map<string, object>} out */
function collectFields(v, out) {
  if (v === null || typeof v !== "object") return out;
  if (Array.isArray(v)) {
    for (const x of v) collectFields(x, out);
    return out;
  }
  const o = /** @type {Record<string, unknown>} */ (v);
  if (o.op === "request.field" && o.attrs && typeof o.attrs === "object") {
    const a = /** @type {Record<string, unknown>} */ (o.attrs);
    out.set(`${a.source}:${a.name}`, a);
  }
  for (const k of Object.keys(o)) collectFields(o[k], out);
  return out;
}

const fields = collectFields(snapshot, new Map());
assert.equal(fields.size, 5, `expected 3 query + 1 body + 1 unread query request.field nodes, got ${fields.size}`);
assert.deepEqual(fields.get("query:q")?.shape, { kind: "string", max: 80, pattern: "^[\\w ]+$" });
assert.deepEqual(fields.get("query:page")?.shape, { kind: "int", min: 1, max: 500 });
assert.equal(fields.get("query:sort")?.shape?.kind, "enum");
// /signup never reads `email`; the declared shape must still reach WebIR.
assert.equal(fields.get("body:email")?.shape?.kind, "string");
assert.equal(fields.get("body:email")?.shape?.max, 254);
// /signup never reads `ref` either; an unread query shape must reach WebIR too.
assert.equal(fields.get("query:ref")?.shape?.max, 20);

console.log("smoke:cwl-shape-webir OK");
