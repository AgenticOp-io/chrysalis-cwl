import { existsSync, readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { basename, join } from "node:path";
import type { Module, UiRouteStyleMapV1 } from "@chrysalis/webir";
import { moduleFromGoldenSnapshot } from "@chrysalis/webir";
import { wrapHtmlFragmentWithDocumentShell } from "@chrysalis/emit-shared";
import {
  DEFAULT_STUB_DB,
  DEFAULT_STUB_UPSTREAM,
  simulateHandler,
  type RequestInput,
  type SimValue,
  type StubDb,
  type StubUpstream,
} from "@chrysalis/rewrite";
import { createEnforcer, type CwlEnforcement } from "./enforce.js";
import { compileCwlRoutes, matchCwlRoute, type CompiledCwlRoute } from "./route-match.js";

/**
 * RFC-0034 cookie purpose is a declaration (name, kind, preference classes).
 * It is not an executable step. Convert simulate does not know
 * `__cwl_cookie_purpose`, so the language runtime drops those calls before
 * simulation. The ingested module kept for emit still carries them.
 */
const DECLARATIVE_SIM_CALLEES = new Set(["__cwl_cookie_purpose"]);

export const CWL_RUNTIME_KIND = "chrysalis.cwl.runtime" as const;
export const CWL_RUNTIME_SCHEMA_VERSION = 1 as const;

export interface CwlUiAssetsServeConfig {
  /** Parsed `chrysalis.ui.route-style-map` (from `.chrysalis/ui-assets/`). */
  readonly styleMap: UiRouteStyleMapV1;
  /** Absolute path to `original-css/` directory. */
  readonly cssDir: string;
  /** Absolute path to `original-assets/` when present. */
  readonly assetsDir?: string | null;
  /**
   * When true (default), wrap HTML body fragments in a document shell and
   * inject per-route stylesheet `<link>` tags (D6368 / G9470).
   */
  readonly wrapHtmlDocuments?: boolean;
}

export interface CwlRuntimeConfig {
  readonly module: Module;
  readonly db?: StubDb;
  /**
   * Host transport for RFC-0033 `proxy upstream` (Convert `@chrysalis/rewrite`
   * `StubUpstream`). Default is `DEFAULT_STUB_UPSTREAM` — declare the forward,
   * perform nothing (501 inconclusive). No real network inside this package.
   */
  readonly upstream?: StubUpstream;
  readonly nowIso?: string;
  readonly randomSeed?: string;
  /** Injected session map for preview/runtime (Phase 10 — verify remains authoritative). */
  readonly session?: Readonly<Record<string, SimValue>>;
  /** Optional cookie/header → session resolver (overrides `session` when set). */
  readonly resolveSession?: (ctx: {
    readonly cookies: Readonly<Record<string, string>>;
    readonly headers: Headers;
  }) => Readonly<Record<string, SimValue>>;
  /**
   * Optional UI asset lift artifacts — serves `/assets/original-css/*` and
   * wraps HTML responses with stylesheet links (D6368 / G9470).
   */
  readonly uiAssets?: CwlUiAssetsServeConfig;
  /** Declared enforcement (RFC-0046/0049/0050) from `loadCwlEnforcement`. Absent = nothing enforced. */
  readonly enforce?: CwlEnforcement;
  /** Clock for the rate window (tests). Default `Date.now`. */
  readonly now?: () => number;
  /**
   * Addresses of reverse proxies allowed to set `X-Forwarded-For`. Empty or absent
   * means the socket address is the client (the safe default). A forwarded header is
   * read only when the socket peer is listed here.
   */
  readonly trustedProxies?: readonly string[];
}

const normIp = (ip: string) => ip.trim().replace(/^::ffff:/i, "");

/**
 * Client IP for rate limiting. Walks `X-Forwarded-For` from the right, skipping
 * trusted proxies, so a client cannot inject a value by prepending entries.
 */
export function clientIpFromRequest(
  socketIp: string | undefined,
  forwardedFor: string | null,
  trustedProxies: readonly string[] = [],
): string {
  const peer = normIp(socketIp ?? "unknown");
  const trusted = new Set(trustedProxies.map(normIp));
  if (!trusted.has(peer) || !forwardedFor) return peer;
  const hops = forwardedFor.split(",").map(normIp).filter((h) => h.length > 0);
  for (const hop of hops.reverse()) {
    if (!trusted.has(hop)) return hop;
  }
  return peer;
}

export interface CwlRuntimeHandle {
  readonly kind: typeof CWL_RUNTIME_KIND;
  readonly schemaVersion: typeof CWL_RUNTIME_SCHEMA_VERSION;
  readonly routes: readonly CompiledCwlRoute[];
  fetch(input: Request | { method: string; url: string; headers?: HeadersInit; body?: string }): Promise<Response>;
  handleNodeRequest(req: IncomingMessage, res: ServerResponse): Promise<void>;
  stop(): Promise<void>;
}

function parseQuery(search: string): Record<string, string> {
  const out: Record<string, string> = {};
  const q = search.startsWith("?") ? search.slice(1) : search;
  if (!q) return out;
  for (const part of q.split("&")) {
    if (!part) continue;
    const [k, v = ""] = part.split("=");
    if (!k) continue;
    out[decodeURIComponent(k)] = decodeURIComponent(v);
  }
  return out;
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const pair of header.split(";")) {
    const idx = pair.indexOf("=");
    if (idx < 0) continue;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    if (k) out[k] = v;
  }
  return out;
}

/**
 * HTTP Headers → rewrite `RequestInput.headers` bag (lower-case keys per Convert contract).
 * Missing names bind null in simulate — do not invent values here.
 */
function headersToBag(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}

/**
 * Parse request body into rewrite `post` bag (string values only).
 * JSON objects → top-level fields; urlencoded → form fields. Else `{}`.
 */
function parsePostBody(body: string | undefined, contentType: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!body) return out;
  const ct = (contentType ?? "").toLowerCase();
  if (ct.includes("application/json") || body.trimStart().startsWith("{") || body.trimStart().startsWith("[")) {
    try {
      const parsed: unknown = JSON.parse(body);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
          if (v === null || v === undefined) continue;
          out[k] = typeof v === "string" ? v : String(v);
        }
      }
    } catch {
      /* leave empty — honest miss */
    }
    return out;
  }
  if (ct.includes("application/x-www-form-urlencoded") || (!ct && body.includes("="))) {
    for (const part of body.split("&")) {
      if (!part) continue;
      const [k, v = ""] = part.split("=");
      if (!k) continue;
      out[decodeURIComponent(k.replace(/\+/g, " "))] = decodeURIComponent(v.replace(/\+/g, " "));
    }
  }
  return out;
}

type ResponseMeta = {
  contentType?: string;
  headers?: Readonly<Record<string, string>>;
};

/** Walk route for RFC-0024 attachment-hole provenance. */
function routeHasAttachmentHoles(module: Module, routeNodeId: string): boolean {
  const route = module.nodes.get(routeNodeId as never);
  if (!route) return false;
  const seen = new Set<string>();
  const stack = [...(route.operands ?? [])];
  while (stack.length > 0) {
    const id = stack.pop();
    if (id === undefined || seen.has(id)) continue;
    seen.add(id);
    const n = module.nodes.get(id);
    if (!n) continue;
    const prov = n.provenance ?? [];
    if (
      prov.some((p: { locator?: unknown }) => {
        const loc = p?.locator as unknown;
        // Fat ingest may stamp locator as the string "cwl:attachment-holes"
        // (see Convert hub-cwl-attachment-holes-smoke); also accept synthetic Locator.
        if (loc === "cwl:attachment-holes") return true;
        return (
          typeof loc === "object" &&
          loc !== null &&
          (loc as { kind?: string; reason?: string }).kind === "synthetic" &&
          (loc as { reason?: string }).reason === "cwl:attachment-holes"
        );
      })
    )
      return true;
    for (const op of n.operands ?? []) stack.push(op);
  }
  return false;
}

/** Walk route → handler → body for authored `web.request.response` attrs. */
function findResponseMeta(module: Module, routeNodeId: string): ResponseMeta | null {
  const route = module.nodes.get(routeNodeId as never);
  if (!route) return null;
  const seen = new Set<string>();
  const stack = [...(route.operands ?? [])];
  while (stack.length > 0) {
    const id = stack.pop();
    if (id === undefined || seen.has(id)) continue;
    seen.add(id);
    const n = module.nodes.get(id);
    if (!n) continue;
    if (n.dialect === "web.request" && n.op === "response") {
      const attrs = n.attrs as {
        contentType?: string;
        headers?: Readonly<Record<string, string>>;
      };
      const meta: ResponseMeta = {};
      if (typeof attrs.contentType === "string") meta.contentType = attrs.contentType;
      if (attrs.headers) meta.headers = attrs.headers;
      return meta;
    }
    for (const op of n.operands ?? []) stack.push(op);
  }
  return null;
}

function contentTypeForAsset(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".css")) return "text/css; charset=utf-8";
  if (lower.endsWith(".js")) return "application/javascript; charset=utf-8";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".woff2")) return "font/woff2";
  if (lower.endsWith(".woff")) return "font/woff";
  if (lower.endsWith(".ttf")) return "font/ttf";
  if (lower.endsWith(".gif")) return "image/gif";
  return "application/octet-stream";
}

/** Reject path traversal; allow only a single basename under a root dir. */
function safeFileUnderDir(dir: string, fileName: string): string | null {
  if (!fileName || /[/\\]/.test(fileName) || fileName.includes("..")) return null;
  const abs = join(dir, fileName);
  if (!existsSync(abs)) return null;
  return abs;
}

function tryServeUiAsset(uiAssets: CwlUiAssetsServeConfig, pathname: string): Response | null {
  const cssMatch = /^\/assets\/original-css\/([^/]+)$/.exec(pathname);
  if (cssMatch !== null && cssMatch[1] !== undefined) {
    const abs = safeFileUnderDir(uiAssets.cssDir, cssMatch[1]);
    if (abs === null) return new Response("not found", { status: 404 });
    return new Response(readFileSync(abs), {
      status: 200,
      headers: { "content-type": contentTypeForAsset(cssMatch[1]) },
    });
  }
  const assetMatch = /^\/assets\/original-assets\/([^/]+)$/.exec(pathname);
  if (assetMatch !== null && assetMatch[1] !== undefined && uiAssets.assetsDir) {
    const abs = safeFileUnderDir(uiAssets.assetsDir, assetMatch[1]);
    if (abs === null) return new Response("not found", { status: 404 });
    return new Response(readFileSync(abs), {
      status: 200,
      headers: { "content-type": contentTypeForAsset(assetMatch[1]) },
    });
  }
  return null;
}

function simToResponse(
  sim: ReturnType<typeof simulateHandler>,
  pathname: string,
  uiAssets: CwlUiAssetsServeConfig | undefined,
  responseMeta: ResponseMeta | null,
): Response {
  if (sim.redirectTo) {
    return new Response(null, { status: sim.status || 302, headers: { Location: sim.redirectTo } });
  }
  let body = sim.body;
  const headers = new Headers();
  const trimmed = body.trim();
  const looksHtml = trimmed.startsWith("<");
  const authoredCt = responseMeta?.contentType;

  // Authored WebIR content-type only — no body-sniff invent (DNA-STEP-EXECUTE honesty).
  if (authoredCt) {
    headers.set("content-type", authoredCt);
  }

  if (looksHtml && uiAssets !== undefined && uiAssets.wrapHtmlDocuments !== false) {
    // UI asset shell wrap implies HTML document; set CT only when wrapping.
    if (!headers.has("content-type")) {
      headers.set("content-type", "text/html; charset=utf-8");
    }
    body = wrapHtmlFragmentWithDocumentShell(body, uiAssets.styleMap, pathname, {
      title: basename(pathname) || "page",
    });
  }

  if (responseMeta?.headers) {
    for (const [k, v] of Object.entries(responseMeta.headers)) {
      headers.set(k, v);
    }
  }

  const status = sim.status || 200;
  if (status === 204 || status === 304) {
    return new Response(null, { status, headers });
  }
  return new Response(body, { status, headers });
}

function calleeName(attrs: Readonly<Record<string, unknown>>): string {
  const callee = attrs.callee;
  return typeof callee === "string" ? callee : "";
}

function moduleForSimulation(module: Module): Module {
  const nodes = new Map(module.nodes);
  let changed = false;
  for (const [id, n] of module.nodes) {
    if (n.operands.length === 0) continue;
    const kept = n.operands.filter((op) => {
      const child = module.nodes.get(op);
      if (!child || child.op !== "call") return true;
      return !DECLARATIVE_SIM_CALLEES.has(calleeName(child.attrs));
    });
    if (kept.length === n.operands.length) continue;
    changed = true;
    nodes.set(id, { ...n, operands: kept });
  }
  if (!changed) return module;
  return { nodes, roots: module.roots, meta: module.meta };
}

function buildRequestInput(
  method: string,
  url: URL,
  headers: Headers,
  pathParams: Record<string, string>,
  session: Readonly<Record<string, SimValue>>,
  post: Readonly<Record<string, string>>,
): RequestInput {
  return {
    method: method.toUpperCase(),
    path: url.pathname,
    query: parseQuery(url.search),
    post: { ...post },
    cookies: parseCookies(headers.get("cookie") ?? undefined),
    headers: headersToBag(headers),
    session: { ...session },
    pathParams,
  };
}

export function createCwlRuntime(config: CwlRuntimeConfig): CwlRuntimeHandle {
  const routes = compileCwlRoutes(config.module);
  const db = config.db ?? DEFAULT_STUB_DB;
  const upstream = config.upstream ?? DEFAULT_STUB_UPSTREAM;
  const uiAssets = config.uiAssets;
  const enforcer = config.enforce ? createEnforcer(config.enforce, config.now ?? Date.now) : undefined;

  async function dispatch(
    method: string,
    url: URL,
    headers: Headers,
    bodyText = "",
    ip = "unknown",
  ): Promise<Response> {
    if (uiAssets !== undefined && method.toUpperCase() === "GET") {
      const asset = tryServeUiAsset(uiAssets, url.pathname);
      if (asset !== null) return asset;
    }
    const match = matchCwlRoute(routes, method, url.pathname);
    if (!match) {
      return new Response(JSON.stringify({ error: "not found" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      });
    }
    const cookies = parseCookies(headers.get("cookie") ?? undefined);
    const session =
      config.resolveSession !== undefined
        ? config.resolveSession({ cookies, headers })
        : { ...(config.session ?? {}) };
    const post = parsePostBody(bodyText, headers.get("content-type") ?? undefined);
    const enfHoles = enforcer?.holes(method, match.route.pattern) ?? [];
    const rejected = enforcer?.check({
      method,
      pattern: match.route.pattern,
      headers,
      cookies,
      query: parseQuery(url.search),
      post,
      sessionLive: Object.keys(session).length > 0,
      ip,
    });
    if (rejected) {
      return new Response(JSON.stringify({ error: rejected.reason, ...(rejected.param ? { param: rejected.param } : {}) }), {
        status: rejected.status,
        headers: { "content-type": "application/json" },
      });
    }
    const input = buildRequestInput(method, url, headers, match.pathParams, session, post);
    const sim = simulateHandler(
      moduleForSimulation(config.module),
      match.route.routeNodeId,
      input,
      db,
      upstream,
    );
    const attachmentSoft =
      sim.errors.length > 0 &&
      Boolean(sim.body) &&
      sim.errors.every((e: { reason: string }) => e.reason === "hit a hole") &&
      routeHasAttachmentHoles(config.module, match.route.routeNodeId);
    if (sim.errors.length > 0 && !attachmentSoft) {
      return new Response(
        JSON.stringify({ error: "cwl-runtime:simulation-inconclusive", errors: sim.errors }),
        { status: 501, headers: { "content-type": "application/json" } },
      );
    }
    const responseMeta = findResponseMeta(config.module, match.route.routeNodeId);
    const res = simToResponse(sim, url.pathname, uiAssets, responseMeta);
    // Holes in the declaration are not enforced; say so instead of passing silently.
    if (enfHoles.length > 0) res.headers.set("x-cwl-enforcement-holes", enfHoles.join(","));
    return res;
  }

  return {
    kind: CWL_RUNTIME_KIND,
    schemaVersion: CWL_RUNTIME_SCHEMA_VERSION,
    routes,
    async fetch(input) {
      if (input instanceof Request) {
        const url = new URL(input.url);
        const method = input.method;
        const bodyText =
          method.toUpperCase() === "GET" || method.toUpperCase() === "HEAD" ? "" : await input.text();
        return dispatch(method, url, input.headers, bodyText);
      }
      const url = new URL(input.url);
      const headers = new Headers(input.headers ?? {});
      return dispatch(input.method, url, headers, input.body ?? "");
    },
    async handleNodeRequest(req, res) {
      const host = req.headers.host ?? "127.0.0.1";
      const url = new URL(req.url ?? "/", `http://${host}`);
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const bodyText = Buffer.concat(chunks).toString("utf8");
      const response = await dispatch(
        req.method ?? "GET",
        url,
        new Headers(req.headers as HeadersInit),
        bodyText,
        clientIpFromRequest(
          req.socket.remoteAddress,
          req.headers["x-forwarded-for"] === undefined ? null : String(req.headers["x-forwarded-for"]),
          config.trustedProxies,
        ),
      );
      res.statusCode = response.status;
      response.headers.forEach((v, k) => {
        res.setHeader(k, v);
      });
      const buf = Buffer.from(await response.arrayBuffer());
      res.end(buf);
    },
    async stop() {
      /* no-op for in-process runtime */
    },
  };
}

export function loadModuleFromGoldenJson(json: string): Module {
  return moduleFromGoldenSnapshot(json);
}
