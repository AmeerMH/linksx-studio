"use client";
// ShadowEditor — a multi-layer box-shadow editor.
//   value: a CSS box-shadow string ("", "none", or "<inset>? <x> <y> <blur>? <spread>? <color>, ...").
//   onChange(css): the re-serialized, valid box-shadow string ("none" when there are no layers).
// Self-contained: parses defensively (never throws), round-trips stably.
import { useState } from "react";

const LEN_UNITS = ["px", "em", "rem"];
const DEFAULT_LAYER = "0px 4px 12px 0px rgba(0,0,0,0.2)";

// "12px" → {n:"12", unit:"px"}; "0" → {n:"0", unit:"px"}; "" → {n:"", unit:"px"}.
function splitLen(tok) {
  const s = String(tok ?? "").trim();
  const m = /^(-?[\d.]+)([a-z%]*)$/i.exec(s);
  if (m) return { n: m[1], unit: LEN_UNITS.includes(m[2]) ? m[2] : (m[2] || "px") };
  return { n: "", unit: "px" };
}
function joinLen(p) {
  if (p.n === "" || p.n == null) return "";
  return `${p.n}${p.unit || "px"}`;
}
function isLenTok(tok) {
  return /^-?[\d.]+[a-z%]*$/i.test(String(tok ?? "").trim());
}

// Split a shadow list on top-level commas (commas inside rgb()/rgba()/hsl()/etc. are ignored).
function splitLayers(str) {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of str) {
    if (ch === "(") { depth++; cur += ch; }
    else if (ch === ")") { depth = Math.max(0, depth - 1); cur += ch; }
    else if (ch === "," && depth === 0) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  if (cur.trim() !== "") out.push(cur);
  return out;
}

// Tokenize one layer into words, keeping function calls (rgba(…)) as single tokens.
function tokenizeLayer(str) {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of str.trim()) {
    if (ch === "(") { depth++; cur += ch; }
    else if (ch === ")") { depth = Math.max(0, depth - 1); cur += ch; }
    else if (/\s/.test(ch) && depth === 0) { if (cur !== "") { out.push(cur); cur = ""; } }
    else cur += ch;
  }
  if (cur !== "") out.push(cur);
  return out;
}

// One layer → { inset, x, y, blur, spread, color } where x/y/blur/spread are {n,unit}.
function parseLayer(str) {
  const layer = {
    inset: false,
    x: { n: "0", unit: "px" },
    y: { n: "0", unit: "px" },
    blur: { n: "", unit: "px" },
    spread: { n: "", unit: "px" },
    color: "",
  };
  const toks = tokenizeLayer(str);
  const lens = [];
  for (const t of toks) {
    if (/^inset$/i.test(t)) layer.inset = true;
    else if (isLenTok(t)) lens.push(t);
    else if (t !== "") layer.color = layer.color ? layer.color + " " + t : t; // color (may be multi-token, e.g. a var())
  }
  const slots = ["x", "y", "blur", "spread"];
  lens.slice(0, 4).forEach((tok, i) => { layer[slots[i]] = splitLen(tok); });
  return layer;
}

function parse(value) {
  const s = String(value ?? "").trim();
  if (s === "" || s.toLowerCase() === "none") return [];
  return splitLayers(s)
    .map((seg) => seg.trim())
    .filter((seg) => seg !== "")
    .map(parseLayer);
}

function serializeLayer(layer) {
  const parts = [];
  if (layer.inset) parts.push("inset");
  parts.push(joinLen(layer.x) || "0px");
  parts.push(joinLen(layer.y) || "0px");
  const blur = joinLen(layer.blur);
  const spread = joinLen(layer.spread);
  if (blur) parts.push(blur);
  else if (spread) parts.push("0px"); // spread requires a preceding blur to be valid CSS
  if (spread) parts.push(spread);
  if (layer.color) parts.push(layer.color);
  return parts.join(" ");
}

function serialize(layers) {
  if (!layers.length) return "none";
  return layers.map(serializeLayer).join(", ");
}

function LenField({ label, part, onChange }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 3, flex: "1 1 64px", minWidth: 0 }}>
      <span style={{ fontSize: 10, color: "var(--fg-4)" }}>{label}</span>
      <div className="bx-len">
        <input
          className="bx-len__num"
          inputMode="decimal"
          value={part.n}
          onChange={(e) => onChange({ n: e.target.value, unit: part.unit || "px" })}
        />
        <select
          className="bx-len__unit"
          value={part.unit || "px"}
          onChange={(e) => onChange({ n: part.n, unit: e.target.value })}
        >
          {LEN_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
      </div>
    </label>
  );
}

export default function ShadowEditor({ value, onChange }) {
  const [layers, setLayers] = useState(() => parse(value));

  // Re-sync from props when the incoming value diverges from what we'd serialize
  // (e.g. an external reset). Keeps the round-trip stable without clobbering edits.
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    if ((value ?? "") !== serialize(layers)) setLayers(parse(value));
  }

  function commit(next) {
    setLayers(next);
    setLastValue(serialize(next)); // our own emit shouldn't trigger a re-parse next render
    onChange(serialize(next));
  }

  function patchLayer(i, patch) {
    commit(layers.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }
  function addLayer() {
    commit([...layers, parseLayer(DEFAULT_LAYER)]);
  }
  function removeLayer(i) {
    commit(layers.filter((_, idx) => idx !== i));
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {layers.length === 0 && (
        <div style={{ fontSize: 11.5, color: "var(--fg-4)", fontFamily: "var(--font-mono)" }}>none</div>
      )}

      {layers.map((layer, i) => {
        const hex = /^#[0-9a-f]{6}$/i.test(String(layer.color || "")) ? layer.color : "#000000";
        return (
          <div
            key={i}
            style={{
              display: "flex", flexDirection: "column", gap: 8,
              border: "1px solid var(--ink-4)", borderRadius: 8, padding: 8,
              background: "var(--ink-1)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div className="bx-seg-mini" style={{ flex: "0 0 auto" }}>
                <button
                  type="button"
                  className={!layer.inset ? "active" : ""}
                  title="Outer shadow"
                  onClick={() => patchLayer(i, { inset: false })}
                  style={{ padding: "5px 8px", fontSize: 10.5 }}
                >
                  outer
                </button>
                <button
                  type="button"
                  className={layer.inset ? "active" : ""}
                  title="Inner (inset) shadow"
                  onClick={() => patchLayer(i, { inset: true })}
                  style={{ padding: "5px 8px", fontSize: 10.5 }}
                >
                  inset
                </button>
              </div>
              <span style={{ flex: 1 }} />
              <button
                type="button"
                className="bx-prop__rm"
                title="Remove shadow"
                onClick={() => removeLayer(i)}
              >
                ×
              </button>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              <LenField label="X" part={layer.x} onChange={(p) => patchLayer(i, { x: p })} />
              <LenField label="Y" part={layer.y} onChange={(p) => patchLayer(i, { y: p })} />
              <LenField label="Blur" part={layer.blur} onChange={(p) => patchLayer(i, { blur: p })} />
              <LenField label="Spread" part={layer.spread} onChange={(p) => patchLayer(i, { spread: p })} />
            </div>

            <div className="bx-field">
              <label>Color</label>
              <div className="bx-control">
                <input
                  type="color"
                  className="bx-colorf__pick"
                  value={hex}
                  onChange={(e) => patchLayer(i, { color: e.target.value })}
                />
                <input
                  className="bx-colorf__text"
                  style={{
                    flex: 1, minWidth: 0, background: "var(--ink-0)",
                    border: "1px solid var(--ink-4)", borderRadius: 6,
                    color: "var(--fg-1)", fontFamily: "var(--font-mono)",
                    fontSize: 12, padding: "6px 8px", outline: "none",
                  }}
                  placeholder="rgba(0,0,0,0.2)"
                  value={layer.color}
                  onChange={(e) => patchLayer(i, { color: e.target.value })}
                />
              </div>
            </div>
          </div>
        );
      })}

      <button
        type="button"
        className="bx-seg-mini"
        onClick={addLayer}
        style={{
          justifyContent: "center", cursor: "pointer",
          color: "var(--accent-violet)", fontSize: 12, padding: "7px 0",
        }}
      >
        + Add shadow
      </button>
    </div>
  );
}
