/**
 * RFC-0051: drift between a declared .cwl and the code surface (code lifted to a CWL module).
 * Pure: both inputs are canonical CWL modules. Anything the code surface does not say is a hole, never a guess.
 */
import { cwlEnforcementFacts } from "./cwl-enforce.mjs";

export const CWL_DRIFT_KIND = "chrysalis.cwl.drift";
export const CWL_DRIFT_SCHEMA_VERSION = 1;

/** `/u/:id` and `/u/{id}` are the same route. */
const keyOf = (r) => `${String(r.method).toUpperCase()} ${String(r.path).replace(/:[^/]+|\{[^}]+\}/g, ":")}`;
const j = (x) => JSON.stringify(x ?? null);

/**
 * @param {object} declared canonical module from the .cwl
 * @param {object} code canonical module lifted from the code surface
 */
export function cwlDrift(declared, code) {
  const d = new Map((declared.routes ?? []).map((r) => [keyOf(r), r]));
  const c = new Map((code.routes ?? []).map((r) => [keyOf(r), r]));
  const fd = new Map(cwlEnforcementFacts(declared).routes.map((r) => [keyOf(r), r]));
  const fc = new Map(cwlEnforcementFacts(code).routes.map((r) => [keyOf(r), r]));
  const drift = { addedRoutes: [], missingRoutes: [], auth: [], csrf: [], rate: [], valueShapes: [] };
  const holes = [];

  for (const k of c.keys()) if (!d.has(k)) drift.addedRoutes.push(k);
  for (const k of d.keys()) if (!c.has(k)) drift.missingRoutes.push(k);

  for (const [k, dr] of d) {
    if (!c.has(k)) continue;
    const want = fd.get(k);
    const got = fc.get(k);
    for (const kind of ["auth", "csrf", "rate"]) {
      const w = want?.[kind] ?? null;
      const g = got?.[kind] ?? null;
      if (w == null && g == null) continue;
      if (w && !g) drift[kind].push({ route: k, change: "dropped", declared: w });
      else if (!w && g) drift[kind].push({ route: k, change: "added", code: g });
      else if (j(w) !== j(g)) drift[kind].push({ route: k, change: "changed", declared: w, code: g });
    }
    for (const h of want?.holes ?? []) holes.push({ route: k, reason: `declared-${h}` });

    const ws = dr.valueShapes ?? {};
    const gs = c.get(k).valueShapes ?? {};
    for (const part of ["query", "body"]) {
      const w = ws[part] ?? {};
      const g = gs[part] ?? {};
      if (Object.keys(w).length && !Object.keys(g).length) holes.push({ route: k, reason: `value-shape-${part}-unobservable` });
      else if (j(w) !== j(g)) drift.valueShapes.push({ route: k, part, declared: w, code: g });
    }
  }

  const count = Object.values(drift).reduce((n, a) => n + a.length, 0);
  return { kind: CWL_DRIFT_KIND, schemaVersion: CWL_DRIFT_SCHEMA_VERSION, ok: count === 0, driftCount: count, ...drift, holes };
}

/** Human summary, one line per finding. */
export function cwlDriftSummary(r) {
  const out = [];
  for (const k of r.addedRoutes) out.push(`+ route in code, not in .cwl: ${k}`);
  for (const k of r.missingRoutes) out.push(`- route in .cwl, not in code: ${k}`);
  for (const kind of ["auth", "csrf", "rate"]) for (const x of r[kind]) out.push(`! ${kind} ${x.change}: ${x.route}`);
  for (const x of r.valueShapes) out.push(`! ${x.part} shape changed: ${x.route}`);
  for (const h of r.holes) out.push(`? hole ${h.reason}: ${h.route}`);
  out.push(r.ok ? "no drift" : `${r.driftCount} drift finding(s)`);
  return out.join("\n");
}
