import { createHash, timingSafeEqual } from "node:crypto";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

/** RFC-0046 value shape as parsed by the cwl lib (`parseValueShape`). */
export interface CwlValueShape {
  readonly kind: "string" | "int" | "bool" | "enum";
  readonly min?: number;
  readonly max?: number;
  readonly pattern?: string;
  readonly enum?: readonly (string | number | boolean)[];
  readonly required?: boolean;
}

/** Subset of `cwlEnforcementFacts(mod).routes[i]` (RFC-0049/0050). */
export interface CwlEnforceFact {
  readonly method: string;
  readonly path: string;
  readonly auth: { readonly cookie: string | null; readonly reject: string } | null;
  readonly csrf: { readonly cookie: string | null; readonly reject: readonly string[] } | null;
  readonly rate: {
    readonly rpm: number;
    readonly burst: number;
    readonly by: "ip" | "session" | "header";
    readonly header: string | null;
    readonly reject: string;
  } | null;
  readonly holes: readonly string[];
}

export interface CwlEnforcement {
  readonly facts: readonly CwlEnforceFact[];
  readonly routes: readonly {
    readonly method: string;
    readonly path: string;
    readonly valueShapes?: {
      readonly query: Readonly<Record<string, CwlValueShape>>;
      readonly body: Readonly<Record<string, CwlValueShape>>;
    };
  }[];
}

/** Parse a .cwl file with the cwl lib and derive facts via `cwlEnforcementFacts` (not re-derived here). */
export async function loadCwlEnforcement(source: string, repoRoot: string): Promise<CwlEnforcement> {
  const hub = (f: string) => import(pathToFileURL(resolve(repoRoot, "scripts/hub-ingest", f)).href);
  const parsed = (await hub("cwl-parser.mjs")).parseCwlModule(source, "runtime.cwl");
  const facts = (await hub("cwl-enforce.mjs")).cwlEnforcementFacts(parsed);
  return { facts: facts.routes, routes: parsed.routes };
}

export interface Reject {
  readonly status: number;
  readonly reason: string;
  readonly param?: string;
}

const hash = (s: string) => createHash("sha256").update(s).digest();

function checkShape(name: string, shape: CwlValueShape, v: string | undefined): Reject | null {
  const bad = (reason: string): Reject => ({ status: 400, reason, param: name });
  if (v === undefined) return shape.required ? bad("shape.required") : null;
  if (shape.kind === "int") {
    if (!/^-?(0|[1-9][0-9]*)$/.test(v)) return bad("shape.type");
    const n = Number(v);
    if ((shape.min !== undefined && n < shape.min) || (shape.max !== undefined && n > shape.max)) return bad("shape.range");
  } else if (shape.kind === "bool") {
    if (v !== "true" && v !== "false") return bad("shape.type");
  } else if (shape.kind === "enum") {
    if (!(shape.enum ?? []).some((e) => String(e) === v)) return bad("shape.enum");
  } else {
    if ((shape.min !== undefined && v.length < shape.min) || (shape.max !== undefined && v.length > shape.max)) return bad("shape.length");
  }
  if (shape.pattern !== undefined) {
    let ok = false;
    try {
      ok = new RegExp(`^(?:${shape.pattern})$`).test(v);
    } catch {
      /* uncompilable pattern fails closed */
    }
    if (!ok) return bad("shape.pattern");
  }
  return null;
}

export interface EnforceRequest {
  readonly method: string;
  readonly pattern: string;
  readonly headers: Headers;
  readonly cookies: Readonly<Record<string, string>>;
  readonly query: Readonly<Record<string, string>>;
  readonly post: Readonly<Record<string, string>>;
  readonly sessionLive: boolean;
  readonly ip: string;
}

interface Bucket {
  start: number;
  count: number;
  recent: number[];
}

export function createEnforcer(enf: CwlEnforcement, now: () => number) {
  const key = (m: string, p: string) => `${m.toUpperCase()} ${p}`;
  const facts = new Map(enf.facts.map((f) => [key(f.method, f.path), f]));
  const routes = new Map(enf.routes.map((r) => [key(r.method, r.path), r]));
  // shortcut: in-memory per-process counter, use a shared store for multi-instance
  const buckets = new Map<string, Bucket>();
  let lastSweep = -Infinity;
  // Drop expired buckets at most once a minute so one-off clients cannot grow the Map forever.
  const sweep = (t: number) => {
    if (t - lastSweep < 60_000) return;
    lastSweep = t;
    for (const [k, b] of buckets) if (t - b.start >= 60_000) buckets.delete(k);
  };

  return {
    /** Holes in the facts: declared but not enforced. */
    holes(method: string, pattern: string): readonly string[] {
      return facts.get(key(method, pattern))?.holes ?? [];
    },
    /** Live rate buckets (for tests and ops). */
    size: (): number => buckets.size,
    /** Order per RFC-0049: rate, auth, csrf; then RFC-0046 shapes. */
    check(r: EnforceRequest): Reject | null {
      const k = key(r.method, r.pattern);
      const f = facts.get(k);
      if (f?.rate) {
        const { rpm, burst, by, header } = f.rate;
        let who = r.ip;
        if (by === "session" && f.auth?.cookie && r.cookies[f.auth.cookie]) who = `s:${r.cookies[f.auth.cookie]}`;
        else if (by === "header" && header && r.headers.get(header)) who = `h:${r.headers.get(header)}`;
        const bk = `${k}|${who}`;
        const t = now();
        sweep(t);
        let b = buckets.get(bk);
        if (!b || t - b.start >= 60_000) buckets.set(bk, (b = { start: t, count: 0, recent: [] }));
        b.recent = b.recent.filter((x) => t - x < 1000);
        if (b.count >= rpm || b.recent.length >= burst) return { status: 429, reason: f.rate.reject };
        b.count++;
        b.recent.push(t);
      }
      if (f?.auth?.cookie) {
        if (!r.cookies[f.auth.cookie] || !r.sessionLive) return { status: 401, reason: f.auth.reject };
      }
      if (f?.csrf?.cookie) {
        const cookie = r.cookies[f.csrf.cookie];
        const token = r.headers.get("x-csrf-token") || r.post.csrf;
        if (!cookie || !token) return { status: 403, reason: "csrf.missing" };
        if (!timingSafeEqual(hash(cookie), hash(token))) return { status: 403, reason: "csrf.mismatch" };
      }
      const shapes = routes.get(k)?.valueShapes;
      for (const [bucket, vals] of [["query", r.query], ["body", r.post]] as const) {
        for (const [name, shape] of Object.entries(shapes?.[bucket] ?? {})) {
          const bad = checkShape(name, shape, vals[name]);
          if (bad) return bad;
        }
      }
      return null;
    },
  };
}
