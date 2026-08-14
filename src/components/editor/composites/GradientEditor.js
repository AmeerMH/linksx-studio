"use client";
// GradientEditor — edits a CSS gradient value for background / background-image.
//   type toggle linear|radial · angle (deg, linear only) · list of color stops
//   (min 2: color + hex text + optional %), + add / remove per stop.
//   Round-trips: serialize() of parse(value) reproduces the same UI state.
import { useState } from "react";

const DEFAULT_STOPS = [
  { color: "#8B5CF6", pos: "0", unit: "%" },
  { color: "#EC4899", pos: "100", unit: "%" },
];
const DEFAULT_STATE = { type: "linear", angle: "135", stops: DEFAULT_STOPS };

// "#8B5CF6 0%" → { color:"#8B5CF6", pos:"0", unit:"%" }; "red" → { color:"red", pos:"", unit:"%" }.
// Splits at the LAST whitespace so multi-word colors (rgb(...) is already a single token
// with no spaces after func-args strip) keep their value; a trailing length becomes the pos.
function parseStop(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  const m = /^(.*?)\s+(-?[\d.]+)([a-z%]*)$/i.exec(s);
  if (m && m[1].trim()) return { color: m[1].trim(), pos: m[2], unit: m[3] || "%" };
  return { color: s, pos: "", unit: "%" };
}

// Split a comma list while respecting parentheses (rgb(), hsl(), calc()).
function splitTopLevel(str) {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of String(str)) {
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  if (cur.trim() !== "" || out.length) out.push(cur);
  return out.map((p) => p.trim()).filter(Boolean);
}

// Defensive parse of any gradient string → editor state; falls back to DEFAULT_STATE.
function parseGradient(value) {
  const s = String(value || "").trim();
  const m = /^(linear|radial)-gradient\s*\(([\s\S]*)\)\s*$/i.exec(s);
  if (!m) return { ...DEFAULT_STATE, stops: DEFAULT_STATE.stops.map((x) => ({ ...x })) };
  const type = m[1].toLowerCase();
  let parts = splitTopLevel(m[2]);
  let angle = "135";
  // linear: an optional leading "<n>deg" (or "to <side>", which we ignore for the input)
  if (type === "linear" && parts.length) {
    const a = /^(-?[\d.]+)deg$/i.exec(parts[0]);
    if (a) { angle = a[1]; parts = parts.slice(1); }
    else if (/^to\b/i.test(parts[0])) { parts = parts.slice(1); }
  }
  const stops = parts.map(parseStop).filter(Boolean);
  while (stops.length < 2) stops.push({ color: stops.length ? "#EC4899" : "#8B5CF6", pos: "", unit: "%" });
  return { type, angle, stops };
}

function serialize(state) {
  const stops = state.stops.map((st) => {
    const color = (st.color || "").trim() || "#000000";
    const pos = String(st.pos || "").trim();
    return pos !== "" ? `${color} ${pos}${st.unit || "%"}` : color;
  });
  if (state.type === "radial") return `radial-gradient(${stops.join(", ")})`;
  const angle = String(state.angle || "").trim() || "0";
  return `linear-gradient(${angle}deg, ${stops.join(", ")})`;
}

const isHex = (c) => /^#[0-9a-f]{6}$/i.test(String(c || ""));

export default function GradientEditor({ value, onChange }) {
  const [state, setState] = useState(() => parseGradient(value));

  // Re-sync from props when the incoming value diverges from what we'd serialize
  // (e.g. selecting a different node with a different gradient) — without
  // clobbering an in-progress edit. Mirrors ShadowEditor's reconcile.
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    if ((value ?? "") !== serialize(state)) setState(parseGradient(value));
  }

  // Single mutation entry point: update local state AND emit the serialized string.
  function commit(next) {
    setState(next);
    setLastValue(serialize(next)); // our own emit shouldn't trigger a re-parse next render
    onChange(serialize(next));
  }

  function setType(type) {
    commit({ ...state, type });
  }
  function setAngle(angle) {
    commit({ ...state, angle });
  }
  function setStop(i, patch) {
    const stops = state.stops.map((st, idx) => (idx === i ? { ...st, ...patch } : st));
    commit({ ...state, stops });
  }
  function addStop() {
    const stops = [...state.stops, { color: "#EC4899", pos: "", unit: "%" }];
    commit({ ...state, stops });
  }
  function removeStop(i) {
    if (state.stops.length <= 2) return; // enforce min 2
    const stops = state.stops.filter((_, idx) => idx !== i);
    commit({ ...state, stops });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div className="bx-field">
        <label>type</label>
        <div className="bx-control">
          <div className="bx-seg-mini">
            <button type="button" className={state.type === "linear" ? "active" : ""} onClick={() => setType("linear")}>linear</button>
            <button type="button" className={state.type === "radial" ? "active" : ""} onClick={() => setType("radial")}>radial</button>
          </div>
        </div>
      </div>

      {state.type === "linear" && (
        <div className="bx-field">
          <label>angle</label>
          <div className="bx-control">
            <div className="bx-len">
              <input
                className="bx-len__num"
                inputMode="decimal"
                value={state.angle}
                onChange={(e) => setAngle(e.target.value)}
              />
              <select className="bx-len__unit" value="deg" onChange={() => {}}>
                <option value="deg">deg</option>
              </select>
            </div>
          </div>
        </div>
      )}

      <div className="bx-field">
        <label>stops</label>
        <div className="bx-control" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {state.stops.map((st, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
              <input
                type="color"
                className="bx-colorf__pick"
                value={isHex(st.color) ? st.color : "#000000"}
                onChange={(e) => setStop(i, { color: e.target.value })}
              />
              <input
                className="bx-select"
                style={{ flex: "1 1 70px", minWidth: 70, fontFamily: "var(--font-mono)" }}
                value={st.color}
                onChange={(e) => setStop(i, { color: e.target.value })}
              />
              <div className="bx-len" style={{ flex: "0 0 auto" }}>
                <input
                  className="bx-len__num"
                  inputMode="decimal"
                  placeholder="auto"
                  value={st.pos}
                  onChange={(e) => setStop(i, { pos: e.target.value })}
                />
                <select className="bx-len__unit" value={st.unit} onChange={(e) => setStop(i, { unit: e.target.value })}>
                  <option value="%">%</option>
                  <option value="px">px</option>
                  <option value="em">em</option>
                  <option value="rem">rem</option>
                </select>
              </div>
              <button
                type="button"
                className="bx-prop__rm"
                title="Remove stop"
                disabled={state.stops.length <= 2}
                onClick={() => removeStop(i)}
                style={state.stops.length <= 2 ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button"
            className="bx-seg-mini"
            onClick={addStop}
            style={{ alignSelf: "flex-start", color: "var(--accent-violet)", cursor: "pointer" }}
          >
            + Add stop
          </button>
        </div>
      </div>
    </div>
  );
}
