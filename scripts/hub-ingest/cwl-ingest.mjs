/**
 * CWL → WebIR ingest (direct; no lossy lift).
 */
import { emitHubRoute, hubHandlerBodyHole, hubOrigin, HUB_T, lowerHubLiteral, lowerHubPageWithLoadBody, lowerHubPageWithLoadAndUiBody, lowerHubPageWithEffectAndHtmlBody } from "./hub-lift-cwl-webir.mjs";
import { lowerCwlHtmlTemplateBody } from "./cwl-html-template.mjs";
import { lowerCwlUiTreeBody, resolveCwlUiComponent } from "./cwl-ui-tree.mjs";
import { parseCwlModuleResolved, resolveCwlModuleFromPath } from "./cwl-module-graph.mjs";
import { chromeHasDeviceSlot, chromeHasDrawerTargets, chromeHasHeadSlot, chromeHasLinkGroups, chromeHasYearSlot, composeLayoutChromeHtml, cwlMetaCardHasFacts, surfaceHasDocumentSlot, surfaceHasFormSlot, surfaceHasImageSlot, surfaceHasScriptSlot, surfaceHasStyleSlot } from "./cwl-layout.mjs";
import { liftCwlModuleMiddlewareToWebir } from "./hub-cwl-middleware.mjs";
import { liftCwlAuthPresetsToWebir } from "./hub-cwl-auth-presets.mjs";
import { cwlEffectsToWebir, wrapCwlCookiePurposes, wrapCwlExecutableEffects } from "./hub-cwl-effects.mjs";
import { cwlPathParamsForWebir, extractPathParamsFromCwlPath } from "./hub-cwl-path-params.mjs";
import { appendForeachBindings, declaredShape, wrapWithEarlyGuards } from "./cwl-control-lower.mjs";
import { printCwlDbTarget } from "./cwl-db.mjs";

/**
 * Lower bound row operations to WebIR calls. The host still runs them.
 * @param {{ data: object, webir: object, file: string }} ctx
 * @param {string | undefined} valueId
 * @param {object[]} ops
 * @param {{ file: string, line: number }} loc
 * @param {string | null} engine
 */
function wrapCwlDbOps(ctx, valueId, ops, loc, engine) {
  if (!ops?.length || !valueId) return valueId;
  const { data, webir } = ctx;
  const origin = { file: loc.file, line: loc.line ?? 1, column: 1 };
  const statements = ops.map((op) => {
    const locName = `cwl:db-${op.op}`;
    return data.call({
      callee: `__cwl_db_${op.op}`,
      args: [
        data.literal({
          value: op.table,
          type: HUB_T.string,
          origin,
          provenance: [webir.provenance("hub-ingest", `${locName}-table`)],
        }),
        data.literal({
          value: printCwlDbTarget(op),
          type: HUB_T.string,
          origin,
          provenance: [webir.provenance("hub-ingest", `${locName}-target`)],
        }),
        data.literal({
          value: engine || "sqlite",
          type: HUB_T.string,
          origin,
          provenance: [webir.provenance("hub-ingest", `${locName}-engine`)],
        }),
      ],
      argNames: ["table", "target", "engine"],
      type: HUB_T.unknown,
      origin,
      provenance: [webir.provenance("hub-ingest", locName)],
    });
  });
  statements.push(valueId);
  return data.block({
    statements,
    type: HUB_T.unknown,
    origin,
    provenance: [webir.provenance("hub-ingest", "cwl:db")],
  });
}

/**
 * @param {string} language
 * @param {string} ext
 */
export function canCwlIngest(language, ext) {
  return language === "cwl" && ext.toLowerCase() === ".cwl";
}

/**
 * Lower a path/query param reference to a WebIR request field, wrapping it in a
 * `?? default` binop when the CWL declaration carried a default (`query q = "";`).
 * @param {object} ctx
 * @param {"path" | "query"} source
 * @param {{ name?: string, default?: unknown }} value
 * @param {{ file: string, line: number, column: number }} origin
 */
function lowerCwlParamField(ctx, source, value, origin) {
  const { data, webir } = ctx;
  if (source === "query") ctx.readQuery?.add(value.name);
  const field = data.requestField({
    source,
    name: value.name,
    type: HUB_T.string,
    shape: source === "query" ? declaredShape(ctx, "query", value.name) : undefined,
    origin,
    provenance: [webir.provenance("hub-ingest", `cwl:${source}-param`)],
  });
  if (!Object.prototype.hasOwnProperty.call(value, "default")) return field;
  const fallback = lowerHubLiteral(ctx, value.default, { file: origin.file, line: origin.line });
  return data.binOp({
    operator: "??",
    left: field,
    right: fallback,
    type: HUB_T.string,
    origin,
    provenance: [webir.provenance("hub-ingest", `cwl:${source}-param-default`)],
  });
}

/**
 * @param {object} ctx
 * @param {Array<{ key: string, value: { kind: string, value?: unknown, name?: string } }>} entries
 * @param {{ file: string, line?: number }} loc
 */
function lowerObjectEntriesBody(ctx, entries, loc) {
  const { data, webir, file } = ctx;
  const origin = { file, line: loc.line ?? 1, column: 1 };
  const flat = [];
  for (const { key, value } of entries) {
    flat.push(
      data.literal({
        value: key,
        type: HUB_T.string,
        origin,
        provenance: [webir.provenance("hub-ingest", "cwl:object-key")],
      }),
    );
    if (value.kind === "pathParam" && value.name) {
      flat.push(lowerCwlParamField(ctx, "path", value, origin));
      continue;
    }
    if (value.kind === "queryParam" && value.name) {
      flat.push(lowerCwlParamField(ctx, "query", value, origin));
      continue;
    }
    if (value.kind === "headerParam" && value.name) {
      flat.push(
        data.requestField({
          source: "header",
          name: value.name,
          type: HUB_T.string,
          origin,
          provenance: [webir.provenance("hub-ingest", "cwl:header")],
        }),
      );
      continue;
    }
    if (value.kind === "cookieParam" && value.name) {
      flat.push(
        data.requestField({
          source: "cookie",
          name: value.name,
          type: HUB_T.string,
          origin,
          provenance: [webir.provenance("hub-ingest", "cwl:cookie")],
        }),
      );
      continue;
    }
    if (value.kind === "bodyParam" && value.name) {
      const name = String(value.name);
      ctx.readBody?.add(name);
      const files = ctx.multipartFiles ?? [];
      const fields = ctx.multipartFields ?? [];
      const locator = files.includes(name)
        ? "cwl:multipart-file"
        : fields.includes(name)
          ? "cwl:multipart-field"
          : "cwl:body";
      flat.push(
        data.requestField({
          source: "body",
          name,
          type: HUB_T.string,
          shape: declaredShape(ctx, "body", name),
          origin,
          provenance: [webir.provenance("hub-ingest", locator)],
        }),
      );
      continue;
    }
    if (value.kind === "object" && Array.isArray(value.entries)) {
      flat.push(lowerObjectEntriesBody(ctx, value.entries, loc));
      continue;
    }
    if (value.kind === "array" && Array.isArray(value.elements)) {
      const arrayArgs = value.elements.map((el) => {
        if (el?.kind === "object" && Array.isArray(el.entries)) {
          return lowerObjectEntriesBody(ctx, el.entries, loc);
        }
        if (el?.kind === "array" && Array.isArray(el.elements)) {
          // Flatten one level via recursive object-entries shape: reuse array call
          const nested = el.elements.map((inner) => {
            if (inner?.kind === "object" && Array.isArray(inner.entries)) {
              return lowerObjectEntriesBody(ctx, inner.entries, loc);
            }
            return lowerHubLiteral(ctx, inner?.value ?? null, loc);
          });
          return data.call({
            callee: "__array_literal",
            args: nested,
            type: HUB_T.unknown,
            origin,
            provenance: [webir.provenance("hub-ingest", "cwl:array")],
          });
        }
        return lowerHubLiteral(ctx, el?.value ?? null, loc);
      });
      flat.push(
        data.call({
          callee: "__array_literal",
          args: arrayArgs,
          type: HUB_T.unknown,
          origin,
          provenance: [webir.provenance("hub-ingest", "cwl:array")],
        }),
      );
      continue;
    }
    const val = value.value;
    if (val && typeof val === "object" && !Array.isArray(val)) {
      flat.push(lowerObjectBody(ctx, val, loc));
      continue;
    }
    if (Array.isArray(val)) {
      const arrayArgs = val.map((item) =>
        data.literal({
          value: item,
          type:
            typeof item === "string"
              ? HUB_T.string
              : typeof item === "boolean"
                ? HUB_T.bool
                : typeof item === "number"
                  ? HUB_T.int
                  : HUB_T.unknown,
          origin,
          provenance: [webir.provenance("hub-ingest", "cwl:array-val")],
        }),
      );
      flat.push(
        data.call({
          callee: "__array_literal",
          args: arrayArgs,
          type: HUB_T.unknown,
          origin,
          provenance: [webir.provenance("hub-ingest", "cwl:array")],
        }),
      );
      continue;
    }
    const t =
      typeof val === "string"
        ? HUB_T.string
        : typeof val === "boolean"
          ? HUB_T.bool
          : typeof val === "number"
            ? HUB_T.int
            : HUB_T.unknown;
    flat.push(
      data.literal({
        value: val,
        type: t,
        origin,
        provenance: [webir.provenance("hub-ingest", "cwl:object-val")],
      }),
    );
  }
  return data.call({
    callee: "__object_literal",
    args: flat,
    type: HUB_T.unknown,
    origin,
    provenance: [webir.provenance("hub-ingest", "cwl:object")],
  });
}

/**
 * Lower structured object to __object_literal call pattern.
 */
function lowerObjectBody(ctx, obj, loc) {
  const entries = Object.entries(obj).map(([key, val]) => ({
    key,
    value: { kind: "literal", value: val },
  }));
  return lowerObjectEntriesBody(ctx, entries, loc);
}

/**
 * @param {object} opts
 */
export function liftCwlFileToWebir(opts) {
  const { webir, builder, wr, source, file, language } = opts;
  const data = webir.dataDialect.builders(builder);
  const effect = webir.effectDialect.builders(builder);
  const ctx = { data, webir, file };
  const parsed = opts.entryPath
    ? resolveCwlModuleFromPath(opts.entryPath)
    : parseCwlModuleResolved(source, file, { baseDir: opts.baseDir });
  const wrBuilders = wr ?? webir.webRequest.builders(builder);
  let middlewareUseCount = 0;
  let middlewareRootCount = 0;
  if (parsed.moduleUses?.length) {
    const mw = liftCwlModuleMiddlewareToWebir(parsed.moduleUses, { file, builder, wr: wrBuilders, webir });
    middlewareUseCount = mw.middlewareUseCount;
    middlewareRootCount = mw.middlewareRootCount;
  }
  if (parsed.moduleAuthUses?.length) {
    liftCwlAuthPresetsToWebir(parsed.moduleAuthUses, { file, builder, wr: wrBuilders, webir });
  }
  if (parsed.routes.length === 0 && middlewareUseCount === 0) {
    return { routeCount: 0, astRouteCount: 0, usedAst: false, middlewareUseCount, middlewareRootCount };
  }

  for (const r of parsed.routes) {
    let valueId;
    const loc = { file, line: r.line };
    ctx.multipartFields = r.handlerMultipartFields ?? [];
    ctx.multipartFiles = r.handlerMultipartFiles ?? [];
    ctx.valueShapes = r.valueShapes;
    ctx.readBody = new Set();
    ctx.readQuery = new Set();
    const htmlRepeats = Array.isArray(r.htmlRepeats) ? r.htmlRepeats : [];
    const htmlBindings = {
      path: r.handlerPathParams ?? [],
      query: r.handlerQueryParams ?? [],
      cookie: (r.handlerCookiePurposes ?? [])
        .filter((p) => p.purpose === "preference")
        .map((p) => p.name),
      load:
        r.loadBody?.kind === "object" && r.loadBody.entries
          ? r.loadBody.entries.map((e) => e.key)
          : [],
      repeat: htmlRepeats.flatMap((rep) => {
        const segs = String(rep.collection).split(".");
        return segs.length > 1 ? [rep.collection, segs[segs.length - 1]] : [rep.collection];
      }),
      repeats: htmlRepeats,
    };
    const headHtml = typeof r.headHtml === "string" ? r.headHtml : "";
    if (r.yearHost && !chromeHasYearSlot(r.layoutChromeHtml)) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-year-slot")) r.attachmentHoles.push("cwl:missing-year-slot");
    }
    if (Array.isArray(r.navLinks) && r.navLinks.length && !chromeHasLinkGroups(r.layoutChromeHtml, r.navLinks)) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-links-slot")) r.attachmentHoles.push("cwl:missing-links-slot");
    }
    if (r.deviceHost && !chromeHasDeviceSlot(r.layoutChromeHtml)) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-device-slot")) r.attachmentHoles.push("cwl:missing-device-slot");
    }
    const assetSurface = `${r.layoutChromeHtml ?? ""}${headHtml}${r.body?.kind === "html" ? r.body.value : ""}`;
    if (Array.isArray(r.styles) && r.styles.length && !surfaceHasStyleSlot(assetSurface)) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-style-slot")) r.attachmentHoles.push("cwl:missing-style-slot");
    }
    for (const image of r.images ?? []) {
      if (surfaceHasImageSlot(assetSurface, image.id)) continue;
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-image-slot")) r.attachmentHoles.push("cwl:missing-image-slot");
    }
    if (Array.isArray(r.scripts) && r.scripts.length && !surfaceHasScriptSlot(assetSurface)) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-script-slot")) r.attachmentHoles.push("cwl:missing-script-slot");
    }
    for (const form of r.forms ?? []) {
      if (form.refused || surfaceHasFormSlot(assetSurface, form.id)) continue;
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-form-slot")) r.attachmentHoles.push("cwl:missing-form-slot");
    }
    if (r.drawer && !chromeHasDrawerTargets(r.layoutChromeHtml, r.drawer)) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-drawer-target")) r.attachmentHoles.push("cwl:missing-drawer-target");
    }
    const documentSurface = assetSurface;
    if (r.charset && !surfaceHasDocumentSlot(documentSurface, "<!-- cwl:charset -->")) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-charset-slot")) r.attachmentHoles.push("cwl:missing-charset-slot");
    }
    if (r.viewportDevice && !surfaceHasDocumentSlot(documentSurface, "<!-- cwl:viewport -->")) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-viewport-slot")) r.attachmentHoles.push("cwl:missing-viewport-slot");
    }
    if (typeof r.title === "string" && !surfaceHasDocumentSlot(documentSurface, "<!-- cwl:title -->")) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-title-slot")) r.attachmentHoles.push("cwl:missing-title-slot");
    }
    if (typeof r.description === "string" && !surfaceHasDocumentSlot(documentSurface, "<!-- cwl:description -->")) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-description-slot")) r.attachmentHoles.push("cwl:missing-description-slot");
    }
    if (Array.isArray(r.icons) && r.icons.length) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      const imageIds = new Set((r.images ?? []).map((image) => image.id));
      if (r.icons.some((icon) => !imageIds.has(icon.id)) && !r.attachmentHoles.includes("cwl:unknown-icon")) {
        r.attachmentHoles.push("cwl:unknown-icon");
      }
      if (!surfaceHasDocumentSlot(documentSurface, "<!-- cwl:icon -->") && !r.attachmentHoles.includes("cwl:missing-icon-slot")) {
        r.attachmentHoles.push("cwl:missing-icon-slot");
      }
    }
    if (Array.isArray(r.alternates) && r.alternates.length && !surfaceHasDocumentSlot(documentSurface, "<!-- cwl:alternate -->")) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-alternate-slot")) r.attachmentHoles.push("cwl:missing-alternate-slot");
    }
    if (Array.isArray(r.jsonlds) && r.jsonlds.length && !surfaceHasDocumentSlot(documentSurface, "<!-- cwl:jsonld -->")) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-jsonld-slot")) r.attachmentHoles.push("cwl:missing-jsonld-slot");
    }
    if (Array.isArray(r.preconnects) && r.preconnects.length && !surfaceHasDocumentSlot(documentSurface, "<!-- cwl:preconnect -->")) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-preconnect-slot")) r.attachmentHoles.push("cwl:missing-preconnect-slot");
    }
    if (cwlMetaCardHasFacts(r.metaCard) && !surfaceHasDocumentSlot(documentSurface, "<!-- cwl:meta -->")) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-meta-slot")) r.attachmentHoles.push("cwl:missing-meta-slot");
    }
    if (typeof r.canonical === "string" && !surfaceHasDocumentSlot(documentSurface, "<!-- cwl:canonical -->")) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-canonical-slot")) r.attachmentHoles.push("cwl:missing-canonical-slot");
    }
    if (headHtml && !chromeHasHeadSlot(r.layoutChromeHtml)) {
      r.attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
      if (!r.attachmentHoles.includes("cwl:missing-head-slot")) r.attachmentHoles.push("cwl:missing-head-slot");
    }
    const pageHtml =
      r.body.kind === "html"
        ? composeLayoutChromeHtml(r.layoutChromeHtml, r.body.value, {
            head: headHtml,
            charset: r.charset,
            viewportDevice: r.viewportDevice,
            title: r.title,
            description: r.description,
            canonical: r.canonical,
            metaCard: r.metaCard,
            icons: r.icons,
            alternates: r.alternates,
            jsonlds: r.jsonlds,
            preconnects: r.preconnects,
            pageName: r.name,
            navId: r.navId,
            links: r.navLinks,
            drawer: r.drawer,
            styles: r.styles,
            images: r.images,
            scripts: r.scripts,
            forms: r.forms,
            hostFirebase: r.hostFirebase,
          })
        : null;
    if (r.loadBody && r.body.kind === "html" && r.loadBody.kind === "object" && r.loadBody.entries) {
      const redirectEntry = r.loadBody.entries.find((e) => e.key === "redirect");
      const errorEntry = r.loadBody.entries.find((e) => e.key === "error");
      if (redirectEntry?.value?.kind === "literal") {
        const locId = lowerHubLiteral(ctx, redirectEntry.value.value, loc);
        const effectId = effect.redirect({
          location: locId,
          origin: hubOrigin(file, r.line ?? 1),
          provenance: [webir.provenance("hub-ingest", "cwl-load-redirect")],
        });
        valueId = lowerHubPageWithEffectAndHtmlBody(
          ctx,
          effectId,
          pageHtml,
          loc,
          wrBuilders,
          htmlBindings,
          "cwl-load-redirect-html",
        );
      } else if (errorEntry?.value?.kind === "literal") {
        const msgEntry = r.loadBody.entries.find((e) => e.key === "message");
        const msgId =
          msgEntry?.value?.kind === "literal" ? lowerHubLiteral(ctx, msgEntry.value.value, loc) : null;
        const effectId = effect.httpError({
          status: Number(errorEntry.value.value),
          message: msgId,
          origin: hubOrigin(file, r.line ?? 1),
          provenance: [webir.provenance("hub-ingest", "cwl-load-error")],
        });
        valueId = lowerHubPageWithEffectAndHtmlBody(
          ctx,
          effectId,
          pageHtml,
          loc,
          wrBuilders,
          htmlBindings,
          "cwl-load-error-html",
        );
      } else {
        const loadValueId = lowerObjectEntriesBody(ctx, r.loadBody.entries, loc);
        valueId = lowerHubPageWithLoadBody(ctx, loadValueId, pageHtml, loc, wrBuilders, htmlBindings);
      }
    } else if (
      r.loadBody &&
      r.body.kind === "ui" &&
      r.loadBody.kind === "object" &&
      r.loadBody.entries
    ) {
      let tree = r.body.tree;
      if (r.body.componentRef) {
        tree = resolveCwlUiComponent(parsed.components ?? [], r.body.componentRef, r.body.props ?? []);
        if (!tree) {
          valueId = hubHandlerBodyHole(ctx, `cwl:unknown-component:${r.body.componentRef}`, loc);
        }
      }
      if (tree) {
        const loadValueId = lowerObjectEntriesBody(ctx, r.loadBody.entries, loc);
        valueId = lowerHubPageWithLoadAndUiBody(ctx, loadValueId, tree, loc, htmlBindings);
      }
    } else if (r.body.kind === "literal") {
      valueId = lowerHubLiteral(ctx, r.body.value, loc);
    } else if (r.body.kind === "object" && r.body.entries) {
      valueId = lowerObjectEntriesBody(ctx, r.body.entries, loc);
    } else if (r.body.kind === "object" && r.body.value) {
      valueId = lowerObjectBody(ctx, r.body.value, loc);
    } else if ((r.body.kind === "pathParam" || r.body.kind === "queryParam") && r.body.name) {
      valueId = lowerCwlParamField(
        ctx,
        r.body.kind === "pathParam" ? "path" : "query",
        r.body,
        { file, line: r.line ?? 1, column: 1 },
      );
    } else if (r.body.kind === "proxy") {
      // RFC-0033: declare the upstream target; the host performs the forward.
      const targetId = data.literal({
        value: r.body.target,
        type: HUB_T.string,
        origin: hubOrigin(file, r.line ?? 1),
        provenance: [webir.provenance("hub-ingest", "cwl:proxy-target")],
      });
      // Params reused by the target are real data dependencies, not text.
      const proxyParamFields = extractPathParamsFromCwlPath(r.body.target).map((name) =>
        data.requestField({
          source: "path",
          name,
          type: HUB_T.string,
          origin: hubOrigin(file, r.line ?? 1),
          provenance: [webir.provenance("hub-ingest", "cwl:proxy-path-param")],
        }),
      );
      valueId = data.call({
        callee: "__cwl_effect_upstream_proxy",
        args: [targetId, ...proxyParamFields],
        type: HUB_T.unknown,
        origin: hubOrigin(file, r.line ?? 1),
        provenance: [webir.provenance("hub-ingest", "cwl:proxy-upstream")],
      });
    } else if (r.body.kind === "html") {
      valueId = lowerCwlHtmlTemplateBody(ctx, pageHtml, loc, wrBuilders, htmlBindings);
    } else if (r.body.kind === "ui") {
      let tree = r.body.tree;
      if (r.body.componentRef) {
        tree = resolveCwlUiComponent(parsed.components ?? [], r.body.componentRef, r.body.props ?? []);
        if (!tree) {
          valueId = hubHandlerBodyHole(ctx, `cwl:unknown-component:${r.body.componentRef}`, loc);
        }
      }
      if (tree) {
        valueId = lowerCwlUiTreeBody(ctx, tree, loc, htmlBindings);
      }
    } else {
      valueId = hubHandlerBodyHole(ctx, r.body.reason ?? "cwl:hole", loc);
    }
    // RFC-0024: attachment holes coexist with a return body — declare in WebIR, don't drop.
    const attachmentHoles = Array.isArray(r.attachmentHoles) ? r.attachmentHoles : [];
    if (attachmentHoles.length > 0 && r.body?.kind !== "hole" && valueId) {
      const holeIds = attachmentHoles.map((reason) =>
        hubHandlerBodyHole(ctx, reason, loc),
      );
      valueId = data.block({
        statements: [...holeIds, valueId],
        type: HUB_T.unknown,
        origin: hubOrigin(file, r.line ?? 1),
        provenance: [webir.provenance("hub-ingest", "cwl:attachment-holes")],
      });
    }
    // RFC-0030: page-level client islands alongside HTML — attach as UI metadata blocks.
    const pageIslands = Array.isArray(r.pageIslands) ? r.pageIslands : [];
    if (pageIslands.length > 0 && valueId) {
      const islandIds = pageIslands.map((island) => lowerCwlUiTreeBody(ctx, island, loc, htmlBindings));
      valueId = data.block({
        statements: [...islandIds, valueId],
        type: HUB_T.unknown,
        origin: hubOrigin(file, r.line ?? 1),
        provenance: [webir.provenance("hub-ingest", "cwl:page-islands")],
      });
    }
    // RFC-0046: a declared body shape must reach WebIR even if the handler never reads the field.
    // RFC-0046: a declared query/body shape must reach WebIR even if the handler never reads the field.
    const unread = [
      ...Object.keys(r.valueShapes?.query ?? {}).filter((n) => !ctx.readQuery.has(n)).map((name) => ["query", name]),
      ...Object.keys(r.valueShapes?.body ?? {}).filter((n) => !ctx.readBody.has(n)).map((name) => ["body", name]),
    ];
    if (unread.length > 0 && valueId) {
      valueId = data.block({
        statements: [
          ...unread.map(([source, name]) =>
            data.requestField({
              source,
              name,
              type: HUB_T.string,
              shape: declaredShape(ctx, source, name),
              origin: hubOrigin(file, r.line ?? 1),
              provenance: [webir.provenance("hub-ingest", `cwl:${source}-declared`)],
            }),
          ),
          valueId,
        ],
        type: HUB_T.unknown,
        origin: hubOrigin(file, r.line ?? 1),
        provenance: [webir.provenance("hub-ingest", "cwl:value-declared")],
      });
    }
    valueId = wrapCwlDbOps({ data, webir, file }, valueId, r.dbOps ?? [], loc, parsed.engine ?? null);
    valueId = wrapCwlExecutableEffects({ data, webir, builder, file }, valueId, r.effects ?? [], loc);
    valueId = wrapCwlCookiePurposes(
      { data, webir, file },
      valueId,
      r.handlerCookiePurposes ?? [],
      loc,
    );
    valueId = wrapWithEarlyGuards(ctx, valueId, r.earlyGuards ?? [], r, wrBuilders, lowerObjectEntriesBody);
    valueId = appendForeachBindings(ctx, valueId, r.foreachBindings ?? [], r, wrBuilders, lowerObjectEntriesBody);
    const status = r.responseStatus ?? 200;
    const contentType =
      r.responseContentType ??
      (r.surfaceKind === "page" || r.body.kind === "html" || r.body.kind === "ui" ? "text/html; charset=utf-8" : undefined);
    const kind = contentType?.includes("json")
      ? "json"
      : contentType?.includes("html")
        ? "html"
        : contentType
          ? "text"
          : "json";
    /** @type {Record<string, string>} */
    const responseHeaderBag = {};
    for (const h of r.responseHeaders ?? []) {
      if (!h?.name || !Object.prototype.hasOwnProperty.call(h, "default")) continue;
      const v = h.default;
      responseHeaderBag[String(h.name).toLowerCase()] =
        v === null || v === undefined ? "" : typeof v === "string" ? v : String(v);
    }
    if (r.redirect?.path) responseHeaderBag.location = r.redirect.path;
    const hasResponseHeaders = Object.keys(responseHeaderBag).length > 0;
    let bodyId = valueId;
    const pageLoadHtml = Boolean(r.loadBody && r.body.kind === "html");
    const pageLoadUi = Boolean(r.loadBody && r.body.kind === "ui");
    // `lowerCwlHtmlTemplateBody` / page-load HTML already emit `web.request.response` —
    // do not wrap again (double echo). UI trees still need the outer response for CT.
    const htmlAlreadyResponded = r.body.kind === "html" || pageLoadHtml;
    if (
      !htmlAlreadyResponded &&
      !pageLoadUi &&
      (status !== 200 || contentType || hasResponseHeaders)
    ) {
      const streamSse = r.streamKind === "sse" || contentType === "text/event-stream";
      bodyId = wrBuilders.response({
        attrs: {
          status,
          kind,
          ...(contentType ? { contentType } : {}),
          ...(hasResponseHeaders ? { headers: responseHeaderBag } : {}),
        },
        value: valueId,
        origin: hubOrigin(file, r.line ?? 1),
        provenance: [
          webir.provenance(
            "hub-ingest",
            r.redirect?.path
              ? "cwl:redirect"
              : streamSse
                ? "cwl:stream-sse"
                : contentType
                  ? "cwl:response-content-type"
                  : hasResponseHeaders
                    ? "cwl:response-header"
                    : "cwl:response-status",
          ),
        ],
      });
    }
    emitHubRoute({
      webir,
      builder,
      wr: wrBuilders,
      language,
      file,
      route: {
        method: r.method,
        path: r.path,
        name: r.name,
        line: r.line,
        pathParams: cwlPathParamsForWebir(r.path),
      },
      bodyId,
      handlerEffects: cwlEffectsToWebir(r.effects),
    });
  }

  return {
    routeCount: parsed.routes.length,
    astRouteCount: parsed.routes.length,
    usedAst: true,
    middlewareUseCount,
    middlewareRootCount,
  };
}
