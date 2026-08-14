"use client";
// cssControls.js — the metadata-driven CSS control engine.
//   controlFor(prop)  → a control descriptor (catalog + curated overrides)
//   isValid(prop,val) → CSS.supports() — browser-native, always-current validation
//   LengthInput / ValueInput / ColorField → the reusable control primitives
//   PropRow           → label + the right primitive for ANY property
//   AllCssPanel       → search + grouped applied props → 100% CSS coverage
//
// The catalog (src/components/editor/css-catalog.json) is generated from mdn-data at
// build time (scripts/gen-css-catalog.mjs). OVERRIDES below fix the handful of props
// whose mdn grammar is too complex to auto-classify into a clean keyword set.
import { useState, useEffect } from "react";
import catalog from "./css-catalog.json";
import curated from "./css-curated.json";
import ShadowEditor from "./composites/ShadowEditor";
import TransformEditor from "./composites/TransformEditor";
import GradientEditor from "./composites/GradientEditor";
import TransitionEditor from "./composites/TransitionEditor";
import FilterEditor from "./composites/FilterEditor";

export const LENGTH_UNITS = ["px", "em", "rem", "%", "vw", "vh", "vmin", "vmax", "ch", "ex", "pt", "cm", "mm", "in", "pc"];

const OVERRIDES = {
  display: { control: "enum", options: ["block", "inline", "inline-block", "flex", "inline-flex", "grid", "inline-grid", "flow-root", "contents", "table", "list-item", "none"] },
  cursor: { control: "enum", options: ["auto", "default", "pointer", "text", "move", "grab", "grabbing", "not-allowed", "crosshair", "wait", "help", "progress", "cell", "copy", "zoom-in", "zoom-out", "ew-resize", "ns-resize", "nwse-resize", "nesw-resize", "col-resize", "row-resize", "none"] },
  justifyContent: { control: "enum", options: ["normal", "flex-start", "flex-end", "center", "space-between", "space-around", "space-evenly", "stretch", "start", "end", "left", "right"] },
  alignItems: { control: "enum", options: ["normal", "stretch", "flex-start", "flex-end", "center", "baseline", "start", "end", "self-start", "self-end"] },
  alignContent: { control: "enum", options: ["normal", "flex-start", "flex-end", "center", "space-between", "space-around", "space-evenly", "stretch"] },
  alignSelf: { control: "enum", options: ["auto", "normal", "stretch", "flex-start", "flex-end", "center", "baseline", "start", "end"] },
  justifyItems: { control: "enum", options: ["normal", "stretch", "flex-start", "flex-end", "center", "start", "end", "left", "right"] },
  justifySelf: { control: "enum", options: ["auto", "normal", "stretch", "flex-start", "flex-end", "center", "start", "end", "left", "right"] },
  flexDirection: { control: "enum", options: ["row", "row-reverse", "column", "column-reverse"] },
  textTransform: { control: "enum", options: ["none", "capitalize", "uppercase", "lowercase", "full-width", "full-size-kana"] },
  textDecorationLine: { control: "enum", options: ["none", "underline", "overline", "line-through"] },
  mixBlendMode: { control: "enum", options: ["normal", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"] },
  fontStyle: { control: "enum", options: ["normal", "italic", "oblique"] },
  fontWeight: { control: "enum", options: ["100", "200", "300", "400", "500", "600", "700", "800", "900", "normal", "bold", "bolder", "lighter"] },
  gap: { control: "length", units: LENGTH_UNITS, keywords: ["normal"] },
  rowGap: { control: "length", units: LENGTH_UNITS, keywords: ["normal"] },
  columnGap: { control: "length", units: LENGTH_UNITS, keywords: ["normal"] },
};

export const PROP_COUNT = Object.keys(catalog).length;

const kebabize = (c) => c.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());

// merged descriptor for a camelCase property name.
// heuristic catalog ← hand OVERRIDES ← curated (agent-built, spec-complete enums/units).
// `curated` covers all ~484 standard properties and wins where present.
export function controlFor(camel) {
  const base = catalog[camel] || { name: kebabize(camel), camel, group: "Other", control: "raw" };
  const merged = { ...base, ...(OVERRIDES[camel] || {}), ...(curated[camel] || {}) };
  merged.camel = camel;
  if (!merged.name) merged.name = kebabize(camel);
  return merged;
}

// browser-native validation — true for empty (means "unset")
export function isValid(kebab, value) {
  if (value === "" || value == null) return true;
  try { return CSS.supports(kebab, String(value)); } catch { return true; }
}

// Validity gated to post-mount: CSS.supports is client-only, so during SSR and the
// first client render we report "valid" (matching the server) and only run the real
// check after mount — otherwise a client-only false would cause a hydration mismatch.
function useValidity(kebab, value) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return !mounted || isValid(kebab, value);
}

// "320px" → {n:"320", unit:"px"};  42 → {n:"42", unit:"px"};  "auto" → {keyword:"auto"}
function splitLen(v) {
  if (typeof v === "number") return { n: String(v), unit: "px" };
  const s = String(v ?? "").trim();
  const m = /^(-?[\d.]+)([a-z%]*)$/i.exec(s);
  if (m) return { n: m[1], unit: m[2] || "px" };
  return { keyword: s };
}

function defaultFor(e) {
  const init = e.initial;
  if (typeof init === "string" && init && !init.includes(" ")) return init;
  if (e.control === "length") return "0px";
  if (e.control === "color") return "#000000";
  return "";
}

/* ---- control primitives ---- */
export function LengthInput({ desc, value, kebab, onChange }) {
  const units = desc.units || LENGTH_UNITS;
  const keywords = desc.keywords || [];
  const parsed = splitLen(value);
  const isKw = parsed.keyword != null;
  // validate the EFFECTIVE css value ("40" → "40px", keyword as-is), not the raw number
  const eff = isKw ? parsed.keyword : (parsed.n != null && parsed.n !== "" ? `${parsed.n}${parsed.unit}` : "");
  const ok = useValidity(kebab, eff);
  const unitVal = isKw ? "kw:" + parsed.keyword : parsed.unit;
  return (
    <div className={"bx-len" + (ok ? "" : " is-invalid")}>
      <input
        className="bx-len__num"
        inputMode="decimal"
        placeholder={isKw ? parsed.keyword : ""}
        value={isKw ? "" : parsed.n ?? ""}
        onChange={(e) => {
          const t = e.target.value;
          onChange(t === "" ? "" : `${t}${(isKw ? units[0] : parsed.unit) || units[0]}`);
        }}
      />
      <select
        className="bx-len__unit"
        value={unitVal}
        onChange={(e) => {
          const v = e.target.value;
          if (v.startsWith("kw:")) onChange(v.slice(3));
          else onChange(`${parsed.n || "0"}${v}`);
        }}
      >
        {units.map((u) => <option key={u} value={u}>{u}</option>)}
        {keywords.length > 0 && (
          <optgroup label="keyword">
            {(isKw && !keywords.includes(parsed.keyword) ? [parsed.keyword, ...keywords] : keywords).map((k) => (
              <option key={k} value={"kw:" + k}>{k}</option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );
}

function ValueInput({ desc, value, kebab, onChange }) {
  const sugg = desc.options || desc.keywords || [];
  const ok = useValidity(kebab, value);
  const id = "dl-" + desc.camel;
  return (
    <div className={"bx-val" + (ok ? "" : " is-invalid")}>
      <input value={value ?? ""} list={sugg.length ? id : undefined} placeholder={desc.initial || ""} onChange={(e) => onChange(e.target.value)} />
      {sugg.length > 0 && <datalist id={id}>{sugg.map((o) => <option key={o} value={o} />)}</datalist>}
      <span className="bx-val__dot" title={ok ? "valid" : "not a valid value"} />
    </div>
  );
}

function ColorField({ value, kebab, onChange }) {
  const ok = useValidity(kebab, value);
  const hex = /^#[0-9a-f]{6}$/i.test(String(value || "")) ? value : "#000000";
  return (
    <div className={"bx-val bx-colorf" + (ok ? "" : " is-invalid")}>
      <input type="color" className="bx-colorf__pick" value={hex} onChange={(e) => onChange(e.target.value)} />
      <input className="bx-colorf__text" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
      <span className="bx-val__dot" title={ok ? "valid" : "not a valid value"} />
    </div>
  );
}

// composite "raw" props (box-shadow, transform, gradient, transition, filter) get a
// full-width visual editor instead of a text field — keyed by the curated `rich` hint.
const COMPOSITES = { shadow: ShadowEditor, transform: TransformEditor, gradient: GradientEditor, transition: TransitionEditor, filter: FilterEditor };

// label + the resolved control for ANY css property (camelCase key)
export function PropRow({ camel, value, onChange, onRemove }) {
  const desc = controlFor(camel);
  const k = desc.name;
  const Composite = desc.rich && COMPOSITES[desc.rich];
  // gradient editor only when the value is empty or actually a gradient — never hijack a
  // solid-color `background`; the other composites' properties are unambiguous.
  const useComposite = Composite && (desc.rich !== "gradient" || !value || /gradient\(/i.test(String(value)));
  if (useComposite) {
    return (
      <div className="bx-prop bx-prop--block">
        <div className="bx-prop__head">
          <label className="bx-prop__name" title={`${k}${desc.inherited ? " · inherited" : ""}`}>{k}</label>
          {onRemove && <button className="bx-prop__rm" title="Remove property" onClick={onRemove}>×</button>}
        </div>
        <Composite value={value ?? ""} onChange={onChange} />
      </div>
    );
  }
  let control;
  if (desc.control === "length") control = <LengthInput desc={desc} value={value} kebab={k} onChange={onChange} />;
  else if (desc.control === "color") control = <ColorField value={value} kebab={k} onChange={onChange} />;
  else control = <ValueInput desc={desc} value={value} kebab={k} onChange={onChange} />;
  return (
    <div className="bx-prop">
      <label className="bx-prop__name" title={`${k}${desc.inherited ? " · inherited" : ""}`}>{k}</label>
      <div className="bx-prop__ctrl">{control}</div>
      {onRemove && <button className="bx-prop__rm" title="Remove property" onClick={onRemove}>×</button>}
    </div>
  );
}

/* ---- the 100%-coverage panel: search + every applied property, grouped ---- */
export function AllCssPanel({ style, set, remove }) {
  const [q, setQ] = useState("");
  const applied = Object.keys(style || {});
  const groups = {};
  for (const camel of applied) (groups[controlFor(camel).group || "Other"] ||= []).push(camel);

  const query = q.trim().toLowerCase();
  const results = query
    ? Object.values(catalog)
        .filter((e) => !(e.camel in (style || {})) && (e.camel.toLowerCase().includes(query) || e.name.includes(query)))
        .slice(0, 24)
    : [];

  return (
    <div className="bx-allcss">
      <input className="bx-allcss__search" placeholder={`Search ${PROP_COUNT} CSS properties…`} value={q} onChange={(e) => setQ(e.target.value)} />
      {query && (
        <div className="bx-allcss__results">
          {results.map((e) => (
            <button key={e.camel} className="bx-allcss__add" onClick={() => { set(e.camel, defaultFor(e)); setQ(""); }}>
              <span className="p">+ {e.name}</span><span className="g">{e.group}</span>
            </button>
          ))}
          {results.length === 0 && <div className="bx-allcss__none">No property matches “{q}”.</div>}
        </div>
      )}
      {Object.keys(groups).sort().map((g) => (
        <div key={g} className="bx-allcss__group">
          <div className="bx-allcss__glabel">{g}</div>
          {groups[g].sort().map((camel) => (
            <PropRow key={camel} camel={camel} value={style[camel]} onChange={(v) => set(camel, v)} onRemove={() => remove(camel)} />
          ))}
        </div>
      ))}
      {applied.length === 0 && !query && <div className="bx-allcss__none">No properties set — search above to add any of {PROP_COUNT}.</div>}
    </div>
  );
}
