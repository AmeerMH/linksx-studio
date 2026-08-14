"use client";
// TransformEditor — edits the CSS `transform` property as an ordered list of
// functions. Parses a space-separated function list defensively, renders one
// row per function (type picker + the right input(s)), and serializes back to a
// stable space-separated string. Empty list → "none".
import { useState } from "react";

// ---- function catalog: how each supported function is edited ----
// kind: "len"   → single length+unit  (translateX/Y/Z, perspective)
// kind: "len2"  → two length+unit      (translate)
// kind: "num"   → single unitless number (scale*, scaleX/Y)
// kind: "num2"  → two unitless numbers (scale)
// kind: "ang"   → single angle+unit    (rotate*, skewX/Y)
const LEN_UNITS = ["px", "em", "rem", "%"];
const ANG_UNITS = ["deg", "rad", "turn"];

const FUNCS = {
  translateX: { kind: "len", def: ["0px"] },
  translateY: { kind: "len", def: ["0px"] },
  translateZ: { kind: "len", def: ["0px"] },
  translate: { kind: "len2", def: ["0px", "0px"] },
  scale: { kind: "num2", def: ["1", "1"] },
  scaleX: { kind: "num", def: ["1"] },
  scaleY: { kind: "num", def: ["1"] },
  rotate: { kind: "ang", def: ["0deg"] },
  rotateX: { kind: "ang", def: ["0deg"] },
  rotateY: { kind: "ang", def: ["0deg"] },
  rotateZ: { kind: "ang", def: ["0deg"] },
  skewX: { kind: "ang", def: ["0deg"] },
  skewY: { kind: "ang", def: ["0deg"] },
  perspective: { kind: "len", def: ["0px"] },
};
const FUNC_NAMES = Object.keys(FUNCS);

// "320px" → {n:"320", unit:"px"};  "1.5" → {n:"1.5", unit:""};  "" → {n:"", unit}
function splitVal(raw, units) {
  const s = String(raw ?? "").trim();
  const m = /^(-?[\d.]+)\s*([a-z%]*)$/i.exec(s);
  if (m) return { n: m[1], unit: m[2] || units[0] };
  return { n: "", unit: units[0] };
}

// Parse "translateX(10px) rotate(45deg)" → [{ fn, args:[...] }, ...].
// Defensive: unknown/garbled functions are dropped; missing args are padded
// from the function's defaults so a row always has a usable value.
function parse(value) {
  const s = String(value ?? "").trim();
  if (s === "" || s.toLowerCase() === "none") return [];
  const rows = [];
  const re = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const fn = m[1];
    if (!FUNCS[fn]) continue;
    const meta = FUNCS[fn];
    const parts = m[2]
      .split(",")
      .map((p) => p.trim())
      .filter((p) => p !== "");
    const want = meta.def.length;
    const args = [];
    for (let i = 0; i < want; i++) args.push(parts[i] != null ? parts[i] : meta.def[i]);
    rows.push({ fn, args });
  }
  return rows;
}

// Per-row clean argument string (so our own output re-parses identically).
function cleanArgs(fn, args) {
  const meta = FUNCS[fn];
  const units = meta.kind === "ang" ? ANG_UNITS : LEN_UNITS;
  const isNum = meta.kind === "num" || meta.kind === "num2";
  return args.map((a) => {
    if (isNum) {
      const p = splitVal(a, [""]);
      return p.n === "" ? "0" : p.n;
    }
    const p = splitVal(a, units);
    return (p.n === "" ? "0" : p.n) + p.unit;
  });
}

function serialize(rows) {
  const out = rows
    .filter((r) => FUNCS[r.fn])
    .map((r) => `${r.fn}(${cleanArgs(r.fn, r.args).join(", ")})`)
    .join(" ")
    .trim();
  return out === "" ? "none" : out;
}

// length / angle input bound to one slot of one row
function LenInput({ value, units, onChange }) {
  const { n, unit } = splitVal(value, units);
  return (
    <div className="bx-len">
      <input
        className="bx-len__num"
        inputMode="decimal"
        value={n}
        onChange={(e) => onChange(`${e.target.value}${unit}`)}
      />
      <select
        className="bx-len__unit"
        value={unit}
        onChange={(e) => onChange(`${n || "0"}${e.target.value}`)}
      >
        {units.map((u) => (
          <option key={u} value={u}>{u}</option>
        ))}
      </select>
    </div>
  );
}

function NumInput({ value, onChange }) {
  const { n } = splitVal(value, [""]);
  return (
    <div className="bx-len">
      <input
        className="bx-len__num"
        inputMode="decimal"
        value={n}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export default function TransformEditor({ value, onChange }) {
  const [rows, setRows] = useState(() => parse(value));

  // Reflect external value changes (e.g. selecting a different node) when the
  // incoming string no longer matches what we'd serialize from local state.
  const [seen, setSeen] = useState(value);
  if (value !== seen && value !== serialize(rows)) {
    setRows(parse(value));
    setSeen(value);
    return null; // re-render with synced state
  }

  function commit(next) {
    setRows(next);
    const css = serialize(next);
    setSeen(css);
    onChange(css);
  }

  function setFn(i, fn) {
    const next = rows.slice();
    next[i] = { fn, args: FUNCS[fn].def.slice() };
    commit(next);
  }

  function setArg(i, j, v) {
    const next = rows.slice();
    const args = next[i].args.slice();
    args[j] = v;
    next[i] = { ...next[i], args };
    commit(next);
  }

  function addRow() {
    commit([...rows, { fn: "translateX", args: FUNCS.translateX.def.slice() }]);
  }

  function removeRow(i) {
    commit(rows.filter((_, idx) => idx !== i));
  }

  function renderInputs(row, i) {
    const meta = FUNCS[row.fn];
    if (meta.kind === "num") {
      return <NumInput value={row.args[0]} onChange={(v) => setArg(i, 0, v)} />;
    }
    if (meta.kind === "num2") {
      return (
        <>
          <NumInput value={row.args[0]} onChange={(v) => setArg(i, 0, v)} />
          <NumInput value={row.args[1]} onChange={(v) => setArg(i, 1, v)} />
        </>
      );
    }
    if (meta.kind === "ang") {
      return <LenInput value={row.args[0]} units={ANG_UNITS} onChange={(v) => setArg(i, 0, v)} />;
    }
    if (meta.kind === "len2") {
      return (
        <>
          <LenInput value={row.args[0]} units={LEN_UNITS} onChange={(v) => setArg(i, 0, v)} />
          <LenInput value={row.args[1]} units={LEN_UNITS} onChange={(v) => setArg(i, 1, v)} />
        </>
      );
    }
    // kind === "len"
    return <LenInput value={row.args[0]} units={LEN_UNITS} onChange={(v) => setArg(i, 0, v)} />;
  }

  return (
    <div className="bx-field">
      <label>transform</label>
      <div className="bx-control" style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "stretch" }}>
        {rows.length === 0 && (
          <div style={{ color: "var(--fg-3)", fontSize: "11px" }}>No transforms — add one below.</div>
        )}
        {rows.map((row, i) => (
          <div key={i} style={{ display: "flex", flexWrap: "wrap", gap: "4px", alignItems: "center" }}>
            <select
              className="bx-select"
              value={row.fn}
              onChange={(e) => setFn(i, e.target.value)}
              style={{ flex: "1 1 110px", minWidth: "100px" }}
            >
              {FUNC_NAMES.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            {renderInputs(row, i)}
            <button className="bx-prop__rm" title="Remove" onClick={() => removeRow(i)}>×</button>
          </div>
        ))}
        <button
          className="bx-select"
          onClick={addRow}
          style={{ cursor: "pointer", color: "var(--accent-violet)", textAlign: "left" }}
        >
          + Add transform
        </button>
      </div>
    </div>
  );
}
