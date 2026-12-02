#!/usr/bin/env node
/**
 * Gate: TextMate keyword catalog covers LSP completion surface (control/UI).
 * Token: CWL_GRAMMAR_OK
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CWL_COMPLETION_CATALOG } from "./cwl-lsp-server.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TM = join(ROOT, "editors/vscode/syntaxes/cwl.tmLanguage.json");

/** Labels → TextMate word tokens (multi-word / hyphenated surface). */
const LABEL_TO_WORDS = {
  "@route": null, // decorator pattern
  "@page": null,
  "@component": null,
  "else if": ["else", "if"],
  "return ui": ["return", "ui"],
  "return html": ["return", "html"],
  "client ui": ["client", "ui"],
  'client ui "name"': ["client", "ui"],
  "on click": ["on"],
  "on change": ["on"],
  "on submit": ["on"],
  "content-type": ["content-type"],
  "response-header": ["response-header"],
  "multipart field": ["multipart"],
  "multipart file": ["multipart"],
  "stream sse": ["stream"],
  "chrome html": ["chrome", "html"],
  "head html": ["head", "html"],
  nav: ["nav"],
  "year host": ["year", "host"],
  link: ["link"],
  links: ["links"],
  "device host": ["device", "host"],
  drawer: ["drawer"],
  style: ["style", "integrity", "crossorigin"],
  image: ["image"],
  script: ["script", "module", "integrity", "crossorigin"],
  integrity: ["integrity"],
  form: ["form", "enctype", "multipart"],
  field: ["field"],
  enctype: ["enctype", "multipart"],
  submit: ["submit"],
  charset: ["charset"],
  "viewport device": ["viewport", "device"],
  title: ["title"],
  description: ["description"],
  canonical: ["canonical"],
  replaces: ["replaces"],
  "from peel": ["from", "peel", "at"],
  capability: ["capability"],
  "works without client": ["works", "without", "client"],
  "dna certificate": ["dna", "certificate"],
  "dna fingerprint": ["dna", "fingerprint"],
  "dna bank": ["dna", "bank"],
  "match live": ["match", "live"],
  "match bank": ["match", "bank"],
  "dna expect": ["dna", "expect", "promote", "shadow", "enforce"],
  "dna proof": ["dna", "proof"],
  "use dna proof": ["use", "dna", "proof"],
  "dna quorum": ["dna", "quorum"],
  "dna lineage": ["dna", "lineage"],
  "dna supersedes": ["dna", "supersedes"],
  "dna witness": ["dna", "witness"],
  "dna scope": ["dna", "scope", "path", "host", "method", "surface"],
  "meta robots": ["meta", "robots"],
  "meta author": ["meta", "author"],
  "meta theme": ["meta", "theme"],
  "meta og": ["meta", "og"],
  "meta twitter": ["meta", "twitter"],
  "meta keywords": ["meta", "keywords"],
  jsonld: ["jsonld"],
  icon: ["icon", "apple"],
  preconnect: ["preconnect", "crossorigin"],
  alternate: ["alternate"],
  "host firebase": ["host", "firebase"],
  "proxy upstream": ["proxy", "upstream"],
  table: ["table"],
  engine: ["engine"],
  "db select": ["db", "select"],
  "db insert": ["db", "insert"],
  "db update": ["db", "update"],
  "db delete": ["db", "delete"],
  "session.mint cookie": ["cookie"],
  "session.revoke cookie": ["cookie"],
  "ai model": ["ai", "model", "untrusted", "tools", "noleak"],
  "mcp server": ["mcp", "server"],
  tool: ["tool", "string", "int", "enum", "required", "min", "max", "pattern"],
};

/** RFC 0046-0050 surface words that must highlight, even where no catalog label names them. */
const RFC_WORDS = ["string", "int", "bool", "enum", "required", "min", "max", "pattern", "ai", "model", "untrusted", "tools", "noleak", "mcp", "server", "tool", "rpm", "burst", "key", "session", "ip", "header"];

const tm = JSON.parse(readFileSync(TM, "utf8"));
const matchSources = (tm.repository?.keywords?.patterns ?? [])
  .map((p) => String(p.match ?? ""))
  .join("\n");
const decoratorMatch = String(tm.repository?.decorators?.patterns?.[0]?.match ?? "");

/** @type {string[]} */
const failures = [];

/**
 * @param {string} word
 */
function grammarHasWord(word) {
  if (word.startsWith("@")) {
    const name = word.slice(1);
    return new RegExp(`@\\([^)]*\\b${name}\\b`).test(decoratorMatch) || decoratorMatch.includes(name);
  }
  if (word.includes("-")) {
    return matchSources.includes(word);
  }
  return new RegExp(`\\\\b\\([^)]*\\b${word}\\b`).test(matchSources) || new RegExp(`\\b${word}\\b`).test(matchSources);
}

for (const entry of CWL_COMPLETION_CATALOG) {
  const label = entry.label;
  if (LABEL_TO_WORDS[label] === null) {
    const name = label.startsWith("@") ? label.slice(1) : label;
    if (!decoratorMatch.includes(name)) failures.push(`decorator-missing:${label}`);
    continue;
  }
  const words = LABEL_TO_WORDS[label] ?? [label];
  for (const w of words) {
    if (!grammarHasWord(w)) failures.push(`keyword-missing:${label}->${w}`);
  }
}

for (const w of RFC_WORDS) if (!grammarHasWord(w)) failures.push(`rfc-word-missing:${w}`);

const ok = failures.length === 0;
const report = {
  kind: "chrysalis.cwl.grammar.gate",
  schemaVersion: 1,
  ok,
  token: ok ? "CWL_GRAMMAR_OK" : "CWL_GRAMMAR_FAIL",
  catalogSize: CWL_COMPLETION_CATALOG.length,
  failures,
};
console.log(JSON.stringify(report, null, 2));
if (ok) console.log("CWL_GRAMMAR_OK");
process.exit(ok ? 0 : 1);
