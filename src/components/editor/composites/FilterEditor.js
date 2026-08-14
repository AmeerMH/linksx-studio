"use client";

import { useState } from "react";

/* ------------------------------------------------------------------ *
 * FilterEditor — edits `filter` (and `backdrop-filter`) values.
 *
 * A filter value is a SPACE-separated list of filter functions, e.g.
 *   "blur(4px) brightness(120%) hue-rotate(90deg)"
 * Each row is one function: a function picker + the right-typed input.
 * Empty list serializes to "none".
 * ------------------------------------------------------------------ */

// per-function metadata: how to default + which input kind to render
const FUNCS = {
  blur:          { kind: "len",  unit: "px",  def: "4px" },
  brightness:    { kind: "num",  def: "1" },
  contrast:      { kind: "pct",  def: "100%" },
  grayscale:     { kind: "pct",  def: "100%" },
  sepia:         { kind: "pct",  def: "100%" },
  saturate:      { kind: "pct",  def: "100%" },
  invert:        { kind: "pct",  def: "100%" },
  opacity:       { kind: "pct",  def: "100%" },
  "hue-rotate":  { kind: "len",  unit: "deg", def: "90deg" },
};
const FUNC_NAMES = Object.keys(FUNCS);

// length units offered per length-kind function
const LEN_UNITS = { px: ["px", "em", "rem", "vw", "vh"], deg: ["deg", "rad", "turn", "grad"] };

// split a numeric+unit token like "4px" / "90deg" / "1.5" → { n, unit }
function splitLen(raw, fallbackUnit) {
  const m = String(raw == null ? "" : raw).trim().match(/^(-?[\d.]+)\s*([a-z%]*)$/i);
  if (!m) return { n: "", unit: fallbackUnit };
  return { n: m[1], unit: m[2] || fallbackUnit };
}

// Parse "fn(arg)" → { fn, arg } or null if it isn't a recognized filter function.
function parseOne(token) {
  const m = String(token).trim().match(/^([a-z-]+)\s*\(([^)]*)\)$/i);
  if (!m) return null;
  const fn = m[1].toLowerCase();
  if (!FUNCS[fn]) return null;
  return { fn, arg: m[2].trim() };
}

// Parse a whole filter string into an array of { fn, arg }.
// Defensive: splits on top-level whitespace (args have no spaces in our set),
// drops anything unrecognized, never throws.
function parse(value) {
  const s = String(value == null ? "" : value).trim();
  if (s === "" || s.toLowerCase() === "none") return [];
  const out = [];
  // match every `name( ... )` chunk anywhere in the string
  const re = /([a-z-]+)\s*\(([^)]*)\)/gi;
  let m;
  while ((m = re.exec(s)) !== null) {
    const fn = m[1].toLowerCase();
    if (!FUNCS[fn]) continue;
    out.push({ fn, arg: (m[2] || "").trim() });
  }
  return out;
}

// Serialize an arg for a row, coercing to something valid for its kind.
function argFor(row) {
  const meta = FUNCS[row.fn] || {};
  const arg = (row.arg || "").trim();
  if (arg === "") return meta.def != null ? meta.def : "";
  return arg;
}

function serialize(rows) {
  const parts = rows
    .map((r) => `${r.fn}(${argFor(r)})`)
    .filter(Boolean);
  return parts.length ? parts.join(" ") : "none";
}

export default function FilterEditor({ value, onChange }) {
  // local rows mirror the incoming value; we re-derive on each render from props
  // so the round-trip stays stable (parse(serialize(x)) === x for our shape).
  const rows = parse(value);

  const emit = (next) => onChange(serialize(next));

  const setRow = (i, patch) => {
    const next = rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r));
    emit(next);
  };

  const changeFn = (i, fn) => {
    // switching function resets the arg to that function's default
    setRow(i, { fn, arg: FUNCS[fn] ? FUNCS[fn].def : "" });
  };

  const removeRow = (i) => emit(rows.filter((_, idx) => idx !== i));

  const addRow = () => emit([...rows, { fn: "blur", arg: FUNCS.blur.def }]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {rows.map((row, i) => {
        const meta = FUNCS[row.fn] || { kind: "num" };
        return (
          <div className="bx-field" key={i}>
            <label>{i === 0 ? "Filter" : ""}</label>
            <div className="bx-control" style={{ flexWrap: "wrap" }}>
              <select
                className="bx-select"
                value={row.fn}
                onChange={(e) => changeFn(i, e.target.value)}
              >
                {FUNC_NAMES.map((fn) => (
                  <option key={fn} value={fn}>{fn}</option>
                ))}
              </select>

              <FuncInput meta={meta} arg={row.arg} onChange={(arg) => setRow(i, { arg })} />

              <button
                className="bx-prop__rm"
                title="Remove"
                onClick={() => removeRow(i)}
              >×</button>
            </div>
          </div>
        );
      })}

      <div className="bx-field">
        <label>{rows.length === 0 ? "Filter" : ""}</label>
        <div className="bx-control">
          <button
            className="bx-select"
            onClick={addRow}
            style={{ cursor: "pointer", textAlign: "left", color: "var(--accent-violet)" }}
          >
            + Add filter
          </button>
        </div>
      </div>
    </div>
  );
}

/* the value input for one filter function, chosen by kind */
function FuncInput({ meta, arg, onChange }) {
  if (meta.kind === "len") {
    // blur (px-family) or hue-rotate (deg-family): number + unit
    const units = LEN_UNITS[meta.unit] || LEN_UNITS.px;
    const { n, unit } = splitLen(arg, meta.unit);
    const u = units.includes(unit) ? unit : units[0];
    return (
      <div className="bx-len" style={{ flex: 1, minWidth: 96 }}>
        <input
          className="bx-len__num"
          inputMode="decimal"
          value={n}
          placeholder="0"
          onChange={(e) => {
            const t = e.target.value;
            onChange(t === "" ? `0${u}` : `${t}${u}`);
          }}
        />
        <select
          className="bx-len__unit"
          value={u}
          onChange={(e) => onChange(`${n === "" ? "0" : n}${e.target.value}`)}
        >
          {units.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </div>
    );
  }

  if (meta.kind === "num") {
    // brightness/saturate accept a unitless number (or %) — keep it a bare number here
    const { n } = splitLen(arg, "");
    return (
      <div className="bx-len" style={{ flex: 1, minWidth: 96 }}>
        <input
          className="bx-len__num"
          inputMode="decimal"
          value={n}
          placeholder="1"
          onChange={(e) => {
            const t = e.target.value;
            onChange(t === "" ? "1" : t);
          }}
        />
        <span className="bx-len__unit" style={{ cursor: "default" }}>num</span>
      </div>
    );
  }

  // pct: a percentage value (number + locked % unit)
  const { n } = splitLen(arg, "%");
  return (
    <div className="bx-len" style={{ flex: 1, minWidth: 96 }}>
      <input
        className="bx-len__num"
        inputMode="decimal"
        value={n}
        placeholder="100"
        onChange={(e) => {
          const t = e.target.value;
          onChange(t === "" ? "0%" : `${t}%`);
        }}
      />
      <span className="bx-len__unit" style={{ cursor: "default" }}>%</span>
    </div>
  );
}
