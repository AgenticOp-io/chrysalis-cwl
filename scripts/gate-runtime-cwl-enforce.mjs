#!/usr/bin/env node
/**
 * Gate: @chrysalis/runtime-cwl enforces declared value shapes (RFC-0046), auth/csrf (RFC-0049), rate (RFC-0050).
 * Token: CWL_RUNTIME_ENFORCE_OK
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, installRuntimeDepHooks, loadRuntimeApi } from "./cwl-runtime-smoke-lib.mjs";

installRuntimeDepHooks();
const api = await loadRuntimeApi();
const dir = mkdtempSync(join(tmpdir(), "cwl-enforce-"));
const SRC = `module enforce_rt;
use urlencoded;

@route GET "/search"
handler search {
  effects: none;
  query q: string(min=2, max=8, pattern="^[a-z]+$");
  query page: int(min=1, max=500) = 1;
  query sort: enum("asc", "desc");
  return { q: q };
}

@route POST "/signup"
handler signup {
  effects: none;
  body email: string(max=20) required;
  return { ok: true };
}

@route POST "/transfer"
handler transfer {
  effects: auth.require cookie sid, csrf.verify cookie csrf;
  body to;
  return { ok: true };
}

@route GET "/me"
handler me {
  effects: auth.require cookie sid;
  return { ok: true };
}

@route GET "/limited"
handler limited {
  effects: rate.limit rpm 3;
  return { ok: true };
}

@route GET "/burst"
handler burst {
  effects: rate.limit rpm 100 burst 2 key header x-api-key;
  return { ok: true };
}

@route POST "/loose"
handler loose {
  effects: auth.require, csrf.verify;
  return { ok: true };
}
`;
const file = join(dir, "routes.cwl");
writeFileSync(file, SRC);
const module = api.loadModuleFromCwlFile(file, ROOT);
const enforce = await api.loadCwlEnforcement(readFileSync(file, "utf8"), ROOT);
let t = 0;
const now = () => t;
const mk = (extra = {}) => api.createCwlRuntime({ module, enforce, now, ...extra });
const live = { session: { user: "u1" } };

const failures = [];
async function expect(name, rt, req, status, reason, param) {
  const res = await rt.fetch({ url: "http://127.0.0.1" + req.path, method: req.method ?? "GET", headers: req.headers, body: req.body });
  const text = await res.text();
  let body = null;
  try { body = JSON.parse(text); } catch { /* non-JSON legit body */ }
  const okStatus = res.status === status;
  const okReason = reason === undefined || (body?.error === reason && (param === undefined || body?.param === param));
  if (!okStatus || !okReason) failures.push(`${name}: want ${status} ${reason ?? ""} ${param ?? ""}, got ${res.status} ${text.slice(0, 120)}`);
  return res;
}
const form = { "content-type": "application/x-www-form-urlencoded" };

// RFC-0046 value shapes (400 + reason + param)
const rt = mk();
await expect("shape legit", rt, { path: "/search?q=abc&page=2&sort=asc" }, 200);
await expect("shape omitted optional", rt, { path: "/search?q=abc" }, 200);
await expect("shape.type", rt, { path: "/search?q=abc&page=1.0" }, 400, "shape.type", "page");
await expect("shape.range", rt, { path: "/search?q=abc&page=501" }, 400, "shape.range", "page");
await expect("shape.enum", rt, { path: "/search?q=abc&sort=up" }, 400, "shape.enum", "sort");
await expect("shape.length", rt, { path: "/search?q=a" }, 400, "shape.length", "q");
await expect("shape.pattern", rt, { path: "/search?q=ab1" }, 400, "shape.pattern", "q");
await expect("body legit", rt, { method: "POST", path: "/signup", headers: form, body: "email=a%40b.c" }, 200);
await expect("shape.required", rt, { method: "POST", path: "/signup", headers: form, body: "x=1" }, 400, "shape.required", "email");
await expect("body shape.length", rt, { method: "POST", path: "/signup", headers: form, body: "email=" + "a".repeat(21) }, 400, "shape.length", "email");

// RFC-0049 auth + csrf
const auth = mk(live);
const anon = mk();
await expect("auth legit", auth, { path: "/me", headers: { cookie: "sid=abc" } }, 200);
await expect("auth.missing no cookie", auth, { path: "/me" }, 401, "auth.missing");
await expect("auth.missing empty cookie", auth, { path: "/me", headers: { cookie: "sid=" } }, 401, "auth.missing");
await expect("auth.missing dead session", anon, { path: "/me", headers: { cookie: "sid=abc" } }, 401, "auth.missing");
const ok = { cookie: "sid=abc; csrf=tok1", "x-csrf-token": "tok1" };
await expect("csrf legit header", auth, { method: "POST", path: "/transfer", headers: ok, body: "to=x" }, 200);
await expect("csrf legit form field", auth, { method: "POST", path: "/transfer", headers: { cookie: "sid=abc; csrf=tok1", ...form }, body: "to=x&csrf=tok1" }, 200);
await expect("csrf.missing token", auth, { method: "POST", path: "/transfer", headers: { cookie: "sid=abc; csrf=tok1" }, body: "to=x" }, 403, "csrf.missing");
await expect("csrf.missing cookie", auth, { method: "POST", path: "/transfer", headers: { cookie: "sid=abc", "x-csrf-token": "tok1" }, body: "to=x" }, 403, "csrf.missing");
await expect("csrf.mismatch", auth, { method: "POST", path: "/transfer", headers: { cookie: "sid=abc; csrf=tok1", "x-csrf-token": "tok2" }, body: "to=x" }, 403, "csrf.mismatch");
await expect("auth before csrf", auth, { method: "POST", path: "/transfer", headers: { "x-csrf-token": "tok2" }, body: "to=x" }, 401, "auth.missing");

// holes: unnamed cookies are not enforced and are surfaced
const loose = await expect("loose hole passes", anon, { method: "POST", path: "/loose" }, 200);
if (loose.headers.get("x-cwl-enforcement-holes") !== "auth-cookie-unnamed,csrf-cookie-unnamed") failures.push("holes header missing: " + loose.headers.get("x-cwl-enforcement-holes"));

// RFC-0050 rate (fixed 60s window, burst per 1s, key per route)
const rl = mk();
for (let i = 0; i < 3; i++) { t = i * 2000; await expect(`rate legit ${i}`, rl, { path: "/limited" }, 200); }
t = 7000;
await expect("rate.exceeded", rl, { path: "/limited" }, 429, "rate.exceeded");
t = 60_001;
await expect("rate window reset", rl, { path: "/limited" }, 200);
t = 100_000;
const a = { "x-api-key": "A" };
await expect("burst 1", rl, { path: "/burst", headers: a }, 200);
await expect("burst 2", rl, { path: "/burst", headers: a }, 200);
await expect("burst.exceeded", rl, { path: "/burst", headers: a }, 429, "rate.exceeded");
await expect("burst other key", rl, { path: "/burst", headers: { "x-api-key": "B" } }, 200);
t = 101_500;
await expect("burst after 1s", rl, { path: "/burst", headers: a }, 200);

// Without `enforce` nothing changes (existing behaviour)
await expect("no enforce config", api.createCwlRuntime({ module }), { path: "/search?q=A" }, 200);

// Rate buckets for one-off clients are swept after the 60s window (no unbounded Map growth)
{
  const { createEnforcer } = await import(pathToFileURL(join(ROOT, "packages/runtime-cwl/dist/enforce.js")).href);
  let now = 0;
  const enf = createEnforcer({ facts: [{ method: "GET", path: "/limited", rate: { rpm: 1000, windowSeconds: 60, burst: 1000, by: "ip", header: null, reject: "rate.exceeded" } }], routes: [] }, () => now);
  const req = (ip) => ({ method: "GET", pattern: "/limited", headers: new Headers(), cookies: {}, query: {}, post: {}, sessionLive: false, ip });
  for (let i = 0; i < 500; i++) enf.check(req(`10.0.0.${i}`));
  if (enf.size() !== 500) failures.push(`rate buckets before sweep: ${enf.size()} != 500`);
  now = 60_000;
  enf.check(req("10.9.9.9"));
  if (enf.size() !== 1) failures.push(`rate buckets after sweep: ${enf.size()} != 1`);
}

// Client IP behind a reverse proxy: forwarded header is read only from trusted peers, rightmost untrusted hop wins
{
  const { clientIpFromRequest } = api;
  const eq = (name, got, want) => { if (got !== want) failures.push(`clientIp ${name}: ${got} != ${want}`); };
  eq("untrusted peer ignores XFF", clientIpFromRequest("198.51.100.7", "1.2.3.4", ["10.0.0.1"]), "198.51.100.7");
  eq("no trust list", clientIpFromRequest("10.0.0.1", "1.2.3.4", []), "10.0.0.1");
  eq("trusted proxy yields client", clientIpFromRequest("10.0.0.1", "203.0.113.5", ["10.0.0.1"]), "203.0.113.5");
  eq("spoofed prepend ignored", clientIpFromRequest("10.0.0.1", "6.6.6.6, 203.0.113.5", ["10.0.0.1"]), "203.0.113.5");
  eq("chained trusted hops", clientIpFromRequest("10.0.0.2", "203.0.113.5, 10.0.0.1", ["10.0.0.1", "10.0.0.2"]), "203.0.113.5");
  eq("mapped v4 peer", clientIpFromRequest("::ffff:10.0.0.1", "203.0.113.5", ["10.0.0.1"]), "203.0.113.5");
  eq("missing header", clientIpFromRequest("10.0.0.1", null, ["10.0.0.1"]), "10.0.0.1");
}

const ok2 = failures.length === 0;
console.log(JSON.stringify({ kind: "chrysalis.cwl.runtime-cwl.enforce-gate", ok: ok2, failures }, null, 2));
if (ok2) console.log("CWL_RUNTIME_ENFORCE_OK");
else process.exit(1);
