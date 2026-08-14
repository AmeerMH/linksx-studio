// gen-css-catalog.mjs — build the editor's CSS property catalog from mdn-data.
// This runs at BUILD time only; the app ships the generated JSON, not mdn-data.
//   npm run gen:css   →   src/components/editor/css-catalog.json
//
// Per standard, non-vendor property we emit: name (kebab), camel (React style key),
// group, inherited, initial, and a heuristic `control` descriptor (color | length |
// number | integer | enum | url | raw) with units / options / keywords. The runtime
// merges a small OVERRIDES table for the few props whose grammar is too complex to
// classify (display, cursor…), and falls back to a CSS.supports-validated text field
// for anything left as `raw` — so coverage is 100% regardless of classification.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const props = require("mdn-data/css/properties.json");

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "..", "src", "components", "editor", "css-catalog.json");

const LENGTH_UNITS = ["px", "em", "rem", "%", "vw", "vh", "vmin", "vmax", "ch", "ex", "pt", "cm", "mm", "in", "pc"];
const ANGLE_UNITS = ["deg", "rad", "grad", "turn"];
const TIME_UNITS = ["s", "ms"];

const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

// split a syntax string on top-level " | " (alternation), respecting <>, [], ()
// brackets and leaving the " || " combinator's pieces out of the keyword set.
function topAlts(syntax) {
  const out = [];
  let depth = 0, cur = "";
  for (let i = 0; i < syntax.length; i++) {
    const c = syntax[i];
    if (c === "[" || c === "(" || c === "<") depth++;
    else if (c === "]" || c === ")" || c === ">") depth--;
    if (depth === 0 && c === "|" && syntax[i + 1] !== "|" && syntax[i - 1] !== "|") {
      out.push(cur.trim()); cur = ""; continue;
    }
    cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const isKeyword = (a) => /^[a-z][a-z0-9-]*$/.test(a);

// top-level alternatives, unwrapping a single enclosing "[ … ]{mult}" group so e.g.
// overflow's "[ visible | hidden | clip | scroll | auto ]{1,2}" yields its keywords.
function alternatives(syn) {
  let alts = topAlts(syn);
  if (alts.length === 1) {
    const m = alts[0].match(/^\[\s*([\s\S]*?)\s*\]\s*(\{[^}]*\}|[?*+#!]+)?$/);
    if (m) return topAlts(m[1]);
  }
  return alts;
}

function classify(syntax) {
  const syn = syntax || "";
  const has = (t) => syn.includes(t);
  const keywords = alternatives(syn).filter(isKeyword);
  const hasType = /<[^>]+>/.test(syn);

  if (keywords.length >= 2 && !hasType) return { control: "enum", options: keywords };
  if (has("<color>")) return { control: "color", ...(keywords.length ? { keywords } : {}) };
  if (has("<angle")) return { control: "length", units: ANGLE_UNITS, ...(keywords.length ? { keywords } : {}) };
  if (has("<time")) return { control: "length", units: TIME_UNITS, ...(keywords.length ? { keywords } : {}) };
  if (has("<length") || has("<percentage")) return { control: "length", units: LENGTH_UNITS, ...(keywords.length ? { keywords } : {}) };
  if (has("<integer>")) return { control: "integer", ...(keywords.length ? { keywords } : {}) };
  if (has("<number") || has("<opacity-value>") || has("<alpha-value>")) return { control: "number", ...(keywords.length ? { keywords } : {}) };
  if (has("<url>") || has("<image>")) return { control: "url", ...(keywords.length ? { keywords } : {}) };
  if (keywords.length >= 2) return { control: "enum", options: keywords, custom: true };
  return { control: "raw" };
}

const catalog = {};
let count = 0;
for (const name of Object.keys(props)) {
  const def = props[name];
  if (def.status !== "standard") continue;   // skip nonstandard / experimental / obsolete
  if (name.startsWith("-")) continue;         // skip vendor-prefixed and custom (--*)
  catalog[camel(name)] = {
    name,
    camel: camel(name),
    group: (def.groups && def.groups[0]) || "Other",
    inherited: !!def.inherited,
    initial: Array.isArray(def.initial) ? "" : def.initial,
    ...classify(def.syntax),
  };
  count++;
}

writeFileSync(OUT, JSON.stringify(catalog));
console.log(`Wrote ${count} CSS properties → ${OUT.replace(__dirname + "/..", ".")}`);

// quick distribution report
const dist = {};
for (const k in catalog) dist[catalog[k].control] = (dist[catalog[k].control] || 0) + 1;
console.log("control distribution:", JSON.stringify(dist));
