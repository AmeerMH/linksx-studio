"use client";
// TransitionEditor — a multi-part editor for the CSS `transition` shorthand.
//   value: a CSS transition string ("", "none", or a comma list of
//          "<property> <duration> <timing-function> <delay>" items).
//   onChange(css): the re-serialized, valid transition string ("" with no rows).
// Self-contained: parses defensively (never throws), round-trips stably
// (parsing our own serialized output reproduces the same UI state).
import { useState } from "react";

const TIME_UNITS = ["s", "ms"];
const TIMINGS = ["ease", "linear", "ease-in", "ease-out", "ease-in-out", "step-start", "step-end"];
const PROPERTIES = [
  "all", "opacity", "transform", "background-color",
  "color", "width", "height", "box-shadow", "border-color",
];
const DEFAULT_ROW = { prop: "all", dur: { n: "200", unit: "ms" }, timing: "ease", delay: { n: "0", unit: "s" } };

// "200ms" → {n:"200", unit:"ms"}; "0.3s" → {n:"0.3", unit:"s"}; bad → null.
function parseTime(tok) {
  const m = /^(-?[\d.]+)(ms|s)$/i.exec(String(tok ?? "").trim());
  if (!m) return null;
  return { n: m[1], unit: m[2].toLowerCase() };
}
// {n,unit} → "200ms"; empty number → "" (caller decides a fallback).
function joinTime(part, fallback) {
  if (!part || part.n === "" || part.n == null) return fallback;
  return `${part.n}${TIME_UNITS.includes(part.unit) ? part.unit : "s"}`;
}

// Split a comma list while respecting parentheses (e.g. cubic-bezier(...), steps(...)).
function splitTopLevel(str) {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of String(str)) {
    if (ch === "(") { depth++; cur += ch; }
    else if (ch === ")") { depth = Math.max(0, depth - 1); cur += ch; }
    else if (ch === "," && depth === 0) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  if (cur.trim() !== "" || out.length) out.push(cur);
  return out.map((s) => s.trim()).filter((s) => s !== "");
}

// Tokenize one transition item into words, keeping function calls as single tokens.
function tokenize(str) {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of String(str).trim()) {
    if (ch === "(") { depth++; cur += ch; }
    else if (ch === ")") { depth = Math.max(0, depth - 1); cur += ch; }
    else if (/\s/.test(ch) && depth === 0) { if (cur !== "") { out.push(cur); cur = ""; } }
    else cur += ch;
  }
  if (cur !== "") out.push(cur);
  return out;
}

// Parse one item → { prop, dur:{n,unit}, timing, delay:{n,unit} }.
// Order-tolerant: the FIRST time token is duration, the SECOND is delay, a
// recognized keyword is the timing-function, and the first non-time/non-timing
// token is the property. Missing pieces fall back to the row default.
function parseItem(str) {
  const toks = tokenize(str);
  const row = {
    prop: "",
    dur: { n: "", unit: "ms" },
    timing: "",
    delay: { n: "", unit: "s" },
  };
  let timeCount = 0;
  let gotProp = false;
  for (const tok of toks) {
    const t = parseTime(tok);
    if (t) {
      if (timeCount === 0) row.dur = t;
      else if (timeCount === 1) row.delay = t;
      timeCount++;
      continue;
    }
    if (TIMINGS.includes(tok)) {
      if (!row.timing) row.timing = tok;
      continue;
    }
    if (!gotProp) { row.prop = tok; gotProp = true; }
  }
  if (!row.prop) row.prop = "all";
  if (!row.timing) row.timing = "ease";
  if (row.dur.n === "") row.dur = { n: "200", unit: "ms" };
  if (row.delay.n === "") row.delay = { n: "0", unit: "s" };
  return row;
}

function parse(value) {
  const s = String(value ?? "").trim();
  if (s === "" || s.toLowerCase() === "none") return [];
  return splitTopLevel(s).map(parseItem);
}

function serializeItem(row) {
  const prop = (row.prop || "").trim() || "all";
  const dur = joinTime(row.dur, "0s");
  const timing = TIMINGS.includes(row.timing) ? row.timing : "ease";
  const delay = joinTime(row.delay, "0s");
  return `${prop} ${dur} ${timing} ${delay}`;
}

function serialize(rows) {
  if (!rows.length) return "";
  return rows.map(serializeItem).join(", ");
}

// A compact label + duration/delay time field (number input + s/ms unit select).
function TimeField({ label, part, onChange }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 3, flex: "1 1 88px", minWidth: 0 }}>
      <span style={{ fontSize: 10, color: "var(--fg-4)" }}>{label}</span>
      <div className="bx-len">
        <input
          className="bx-len__num"
          inputMode="decimal"
          value={part.n}
          onChange={(e) => onChange({ n: e.target.value, unit: part.unit || "s" })}
        />
        <select
          className="bx-len__unit"
          value={TIME_UNITS.includes(part.unit) ? part.unit : "s"}
          onChange={(e) => onChange({ n: part.n, unit: e.target.value })}
        >
          {TIME_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
      </div>
    </label>
  );
}

export default function TransitionEditor({ value, onChange }) {
  const [rows, setRows] = useState(() => parse(value));

  // Re-sync from props when the incoming value diverges from what we'd serialize
  // (e.g. an external reset). Keeps the round-trip stable without clobbering edits.
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    if ((value ?? "") !== serialize(rows)) setRows(parse(value));
  }

  function commit(next) {
    setRows(next);
    setLastValue(serialize(next)); // our own emit shouldn't trigger a re-parse next render
    onChange(serialize(next));
  }

  function patchRow(i, patch) {
    commit(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function addRow() {
    commit([...rows, { ...DEFAULT_ROW, dur: { ...DEFAULT_ROW.dur }, delay: { ...DEFAULT_ROW.delay } }]);
  }
  function removeRow(i) {
    commit(rows.filter((_, idx) => idx !== i));
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {rows.length === 0 && (
        <div style={{ fontSize: 11.5, color: "var(--fg-4)", fontFamily: "var(--font-mono)" }}>none</div>
      )}

      {rows.map((row, i) => (
        <div
          key={i}
          style={{
            display: "flex", flexDirection: "column", gap: 8,
            border: "1px solid var(--ink-4)", borderRadius: 8, padding: 8,
            background: "var(--ink-1)",
          }}
        >
          <div className="bx-field">
            <label>Property</label>
            <div className="bx-control">
              <input
                className="bx-len__num"
                list={`tr-props-${i}`}
                style={{
                  flex: 1, minWidth: 0, background: "var(--ink-0)",
                  border: "1px solid var(--ink-4)", borderRadius: 6,
                  color: "var(--fg-1)", fontFamily: "var(--font-mono)",
                  fontSize: 12, padding: "6px 8px", outline: "none",
                }}
                placeholder="all"
                value={row.prop}
                onChange={(e) => patchRow(i, { prop: e.target.value })}
              />
              <datalist id={`tr-props-${i}`}>
                {PROPERTIES.map((p) => <option key={p} value={p} />)}
              </datalist>
              <span style={{ flex: "0 0 auto" }} />
              <button
                type="button"
                className="bx-prop__rm"
                title="Remove transition"
                onClick={() => removeRow(i)}
              >
                ×
              </button>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            <TimeField label="Duration" part={row.dur} onChange={(p) => patchRow(i, { dur: p })} />
            <TimeField label="Delay" part={row.delay} onChange={(p) => patchRow(i, { delay: p })} />
          </div>

          <div className="bx-field">
            <label>Timing</label>
            <div className="bx-control">
              <select
                className="bx-select"
                value={TIMINGS.includes(row.timing) ? row.timing : "ease"}
                onChange={(e) => patchRow(i, { timing: e.target.value })}
              >
                {TIMINGS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
        </div>
      ))}

      <button
        type="button"
        className="bx-seg-mini"
        onClick={addRow}
        style={{
          justifyContent: "center", cursor: "pointer",
          color: "var(--accent-violet)", fontSize: 12, padding: "7px 0",
        }}
      >
        + Add transition
      </button>
    </div>
  );
}
