/**
 * RFC-0049 / RFC-0050: per-route enforcement facts. Declared only — never learned.
 * A runtime or firewall rejects exactly what these facts say; anything unnamed is a hole.
 */
import { parseAuthRequireEffect, parseCsrfVerifyEffect, parseRateLimitEffect } from "./hub-cwl-effects.mjs";

export const CWL_ENFORCE_KIND = "chrysalis.cwl.enforce-facts";
export const CWL_ENFORCE_SCHEMA_VERSION = 1;
const UNSAFE = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * @param {{ routes?: Array<{method:string,path:string,name?:string,effects?:string[]}> }} mod parsed (or canonical) module
 */
export function cwlEnforcementFacts(mod) {
  const routes = [];
  for (const r of mod.routes ?? []) {
    const fx = (r.effects ?? []).map((e) => String(e).trim());
    const auth = fx.map(parseAuthRequireEffect).find(Boolean);
    const csrf = fx.map(parseCsrfVerifyEffect).find(Boolean);
    const rate = fx.map(parseRateLimitEffect).find(Boolean);
    const method = String(r.method).toUpperCase();
    const holes = [];
    if (auth && auth.cookie == null) holes.push("auth-cookie-unnamed");
    if (csrf && csrf.cookie == null) holes.push("csrf-cookie-unnamed");
    if (csrf && !UNSAFE.has(method)) holes.push("csrf-safe-method");
    if (rate && rate.rpm == null) holes.push("rate-budget-unnamed");
    if (!auth && !csrf && !rate) continue;
    routes.push({
      method,
      path: r.path,
      name: r.name ?? null,
      auth: auth ? { cookie: auth.cookie, reject: "auth.missing" } : null,
      csrf: csrf && UNSAFE.has(method) ? { cookie: csrf.cookie, reject: ["csrf.missing", "csrf.mismatch"] } : null,
      rate:
        rate && rate.rpm != null
          ? { rpm: rate.rpm, windowSeconds: 60, burst: rate.burst ?? rate.rpm, by: rate.by, header: rate.header, reject: "rate.exceeded" }
          : null,
      holes,
    });
  }
  return { kind: CWL_ENFORCE_KIND, schemaVersion: CWL_ENFORCE_SCHEMA_VERSION, routes };
}
