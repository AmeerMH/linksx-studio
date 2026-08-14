"use client";
// EditorParts.js — the functional builder surface:
//   toCSS        node.style (real camelCase CSS) → React style (font tokens resolved)
//   CanvasNode   renders one node by type, with selection chrome
//   CanvasStage  the page (root nodes) + drag-drop target
//   Inspector    CSS controls that write REAL CSS props back to the selected node
//   CodeView     live style{{}} JSON
import { useState } from "react";
import { Icon } from "@/components/icons";
import { TYPE_META } from "./nodes";
import { AllCssPanel, LengthInput, controlFor } from "./cssControls";
import { toCSS } from "./styleUtils";

// toCSS moved to the shared styleUtils (the published-page renderer uses it too);
// re-exported here so any `import { toCSS } from "./EditorParts"` keeps working.
export { toCSS };

/* ============================================================
   Canvas renderer
   ============================================================ */
function Handles() {
  return (
    <>
      <span className="bx-handle tl" /><span className="bx-handle tr" />
      <span className="bx-handle bl" /><span className="bx-handle br" />
    </>
  );
}

// (drop-position math now lives in dragEngine.js's computeDrop — the pointer engine
//  hit-tests globally via elementFromPoint instead of per-node dragover handlers.)

function CanvasNode({ node, sel, primary, setSel, dnd }) {
  const meta = TYPE_META[node.type] || {};
  const isSel = sel.includes(node.id);
  const isPrimary = primary === node.id;
  const css = toCSS(node.style);
  const props = node.props || {};
  const isDragging = dnd.drag && dnd.drag.kind === "move" && dnd.drag.ids && dnd.drag.ids.includes(node.id);
  const at = dnd.dropAt && dnd.dropAt.id === node.id ? dnd.dropAt.pos : null;
  const dropLine = at === "before" || at === "after" ? <span className={"bx-drop-line " + at} /> : null;
  // handles only on the primary selection; secondary selections get a lighter outline
  const handles = (<>{isPrimary ? <Handles /> : null}{dropLine}</>);
  const common = {
    "data-label": `${node.tag} · ${node.label}`,
    "data-node-id": node.id,
    className: "bx-node" + (isSel ? (isPrimary ? " is-selected" : " is-selected-2") : "") + (isDragging ? " is-dragging" : "") + (at === "inside" ? " is-dropinside" : ""),
    // pointer engine: pointerDown starts a (potential) drag — see dragEngine.js. a plain
    // tap stays a click (threshold) → onClick selects; modifier clicks bypass the drag.
    onClick: (e) => { e.stopPropagation(); setSel(node.id, e); },
    onPointerDown: (e) => { e.stopPropagation(); dnd.onNodePointerDown(e, node); },
  };

  if (meta.kind === "container") {
    const Tag = node.tag;
    const kids = node.children || [];
    return (
      <Tag {...common} style={css}>
        {kids.map((c) => <CanvasNode key={c.id} node={c} sel={sel} primary={primary} setSel={setSel} dnd={dnd} />)}
        {kids.length === 0 && <div className="bx-empty-hint">Empty {node.label} — drag elements here</div>}
        {handles}
      </Tag>
    );
  }

  if (meta.kind === "text") {
    const Tag = node.tag;
    return <Tag {...common} style={css}>{node.text}{handles}</Tag>;
  }

  if (node.type === "image") {
    return (
      <div {...common} style={{ ...css, position: css.position || "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 70% 30%, rgba(139,92,246,.4), transparent 55%), radial-gradient(circle at 20% 80%, rgba(236,72,153,.3), transparent 50%)" }} />
        <div style={{ position: "absolute", left: 16, bottom: 12, fontFamily: "var(--font-mono)", fontSize: 11, color: "rgba(255,255,255,.6)" }}>{props.src}</div>
        {handles}
      </div>
    );
  }

  if (node.type === "video") {
    return (
      <div {...common} style={{ ...css, position: css.position || "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 40%, rgba(139,92,246,.25), transparent 60%)" }} />
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(255,255,255,.92)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1 }}>
          <Icon.play style={{ width: 22, height: 22, color: "#0A0A0F", fill: "#0A0A0F", marginLeft: 3 }} />
        </div>
        <div style={{ position: "absolute", bottom: 10, left: 12, fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(255,255,255,.6)", zIndex: 1 }}>{props.src}</div>
        {handles}
      </div>
    );
  }

  if (node.type === "icon") {
    const Star = Icon.star;
    return (
      <div {...common} style={{ ...css, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
        <Star style={{ width: "68%", height: "68%" }} />
        {handles}
      </div>
    );
  }

  if (node.type === "spacer") {
    return <div {...common} style={{ ...css, outline: isSel ? undefined : "1px dashed rgba(139,92,246,.35)", outlineOffset: -1 }}>{handles}</div>;
  }

  if (node.type === "ad") {
    const s = node.style;
    return (
      <div {...common} style={{ paddingTop: s.paddingTop, paddingRight: s.paddingRight, paddingBottom: s.paddingBottom, paddingLeft: s.paddingLeft, position: s.position && s.position !== "static" ? s.position : "relative" }}>
        <div className="cp-adslot" style={{ margin: 0 }}>
          <div className="t"><Icon.megaphone />Ad slot</div>
          <div className="s">Place where ads should appear — we fill and manage them. Ads keep linksx free.</div>
        </div>
        {handles}
      </div>
    );
  }

  return <div {...common} style={css}>{handles}</div>;
}

export function CanvasStage({ doc, sel, primary, setSel, device, dnd, zoom = 100, preview = false }) {
  const w = device === "desktop" ? 720 : device === "tablet" ? 600 : 380;
  // the pointer engine hit-tests the page background as the root target → it sets
  // dropAt to { id:null } when a drop would append to the page end.
  const rootTarget = dnd.drag && dnd.dropAt && dnd.dropAt.id === null;
  return (
    <div
      className={"bx-canvas-page" + (rootTarget ? " is-droptarget" : "") + (preview ? " is-preview" : "")}
      style={{ width: w, transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined, transformOrigin: "top center" }}
      onClick={() => { if (!preview) setSel(null); }}
    >
      {doc.map((n) => <CanvasNode key={n.id} node={n} sel={sel} primary={primary} setSel={setSel} dnd={dnd} />)}
      {doc.length === 0 && <div className="bx-empty-hint" style={{ margin: 24 }}>Drag elements from the left to start building</div>}
    </div>
  );
}

/* ============================================================
   Inspector — the (editable) CSS control panel
   ============================================================ */
function Field({ label, children }) {
  return <div className="bx-field"><label>{label}</label><div className="bx-control">{children}</div></div>;
}
function Num({ value, unit, onChange }) {
  return (
    <div className="bx-num">
      <input value={value ?? ""} onChange={onChange ? (e) => onChange(e.target.value) : undefined} readOnly={!onChange} />
      {unit ? <span className="u">{unit}</span> : null}
    </div>
  );
}
function normHex(v) {
  if (typeof v !== "string") return "#000000";
  const h = v.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(h)) return h;
  if (/^#[0-9a-fA-F]{3}$/.test(h)) return "#" + h.slice(1).split("").map((c) => c + c).join("");
  return "#000000";
}
function Color({ value, onChange }) {
  const isGrad = typeof value === "string" && value.includes("gradient");
  return (
    <div className="bx-color">
      {isGrad ? (
        <span className="sw" style={{ backgroundImage: value }} />
      ) : (
        <input type="color" className="bx-color__pick" value={normHex(value)} disabled={!onChange} onChange={onChange ? (e) => onChange(e.target.value) : undefined} />
      )}
      <span className="hex">{isGrad ? "linear-gradient" : value}</span>
      <span className="a">100%</span>
    </div>
  );
}
function Section({ icon, title, children, open = true }) {
  const [o, setO] = useState(open);
  const E = Icon[icon];
  return (
    <div className={"bx-sec" + (o ? "" : " collapsed")}>
      <div className="bx-sec__head" onClick={() => setO(!o)}>
        <span className="ttl"><E />{title}</span>
        <span className="chev"><Icon.chevron style={{ width: 14, height: 14 }} /></span>
      </div>
      <div className="bx-sec__body">{children}</div>
    </div>
  );
}
function SegMini({ options, value, onChange }) {
  return (
    <div className="bx-seg-mini">
      {options.map((o) => {
        const E = o.icon ? Icon[o.icon] : null;
        return (
          <button key={o.v} className={value === o.v ? "active" : ""} onClick={onChange ? () => onChange(o.v) : undefined}>
            {E ? <E /> : <span style={{ fontSize: 11, fontFamily: "var(--font-mono)" }}>{o.t}</span>}
          </button>
        );
      })}
    </div>
  );
}
function BoxModel({ s, setNum }) {
  const dims = (s.width ?? "auto") + "×" + (s.height ?? "auto");
  return (
    <div className="bx-box">
      <span className="lab m-tag">margin</span>
      <span className="lab p-tag">padding</span>
      <div className="ring">
        <div className="core">{dims}</div>
        <input className="v v-pt bx-box-edit" value={s.paddingTop ?? 0} onChange={(e) => setNum("paddingTop", e.target.value)} />
        <input className="v v-l bx-box-edit" value={s.paddingLeft ?? 0} onChange={(e) => setNum("paddingLeft", e.target.value)} />
        <input className="v v-r bx-box-edit" value={s.paddingRight ?? 0} onChange={(e) => setNum("paddingRight", e.target.value)} />
        <input className="v v-b bx-box-edit" value={s.paddingBottom ?? 0} onChange={(e) => setNum("paddingBottom", e.target.value)} />
      </div>
    </div>
  );
}

// numeric part of a length-ish value ("−0.02em" → "−0.02", 40 → 40, "auto" → "")
function numPart(v) {
  if (typeof v === "number") return v;
  const m = /^(-?[\d.]+)/.exec(String(v ?? ""));
  return m ? m[1] : "";
}

export function Inspector({ node, set, setProp, removeKey, setText }) {
  const s = node.style;
  const p = node.props || {};
  const setNum = (key, v) => set(key, v === "" ? 0 : isNaN(+v) ? v : +v);
  const hasType = s.fontFamily != null;
  const isMedia = node.type === "image" || node.type === "video";
  const isAd = node.type === "ad";
  const isText = node.text != null;
  const opacityPct = Math.round((s.opacity ?? 1) * 100);
  return (
    <div className="bx-insp__body">
      {isText && (
        <Section icon="type" title="Content">
          <textarea className="bx-textarea" value={node.text} onChange={(e) => setText(e.target.value)} />
        </Section>
      )}

      <Section icon="layout" title="Layout">
        <Field label="Display">
          <SegMini value={(s.display || "").includes("flex") ? "flex" : s.display} onChange={(v) => set("display", v)} options={[{ v: "block", t: "block" }, { v: "flex", t: "flex" }, { v: "grid", t: "grid" }]} />
        </Field>
        {(s.display || "").includes("flex") && (
          <Field label="Direction"><SegMini value={s.flexDirection || "row"} onChange={(v) => set("flexDirection", v)} options={[{ v: "row", t: "row" }, { v: "column", t: "col" }]} /></Field>
        )}
        <Field label="Width"><LengthInput desc={controlFor("width")} value={s.width} kebab="width" onChange={(v) => set("width", v)} /></Field>
        <Field label="Height"><LengthInput desc={controlFor("height")} value={s.height} kebab="height" onChange={(v) => set("height", v)} /></Field>
        <Field label="Gap"><LengthInput desc={controlFor("gap")} value={s.gap ?? 0} kebab="gap" onChange={(v) => set("gap", v)} /></Field>
        <div style={{ marginTop: 2 }}><BoxModel s={s} setNum={setNum} /></div>
      </Section>

      {hasType && (
        <Section icon="type" title="Typography">
          <Field label="Font"><select className="bx-select" value={s.fontFamily} onChange={(e) => set("fontFamily", e.target.value)}><option>Space Grotesk</option><option>Inter</option><option>JetBrains Mono</option></select></Field>
          <Field label="Size"><Num value={s.fontSize} unit="px" onChange={(v) => setNum("fontSize", v)} /><Num value={s.lineHeight} unit="lh" onChange={(v) => setNum("lineHeight", v)} /></Field>
          <Field label="Weight"><select className="bx-select" value={s.fontWeight} onChange={(e) => set("fontWeight", +e.target.value)}>{[300, 400, 500, 600, 700].map((w) => <option key={w} value={w}>{w}</option>)}</select></Field>
          <Field label="Tracking"><Num value={numPart(s.letterSpacing)} unit="em" onChange={(v) => set("letterSpacing", v === "" ? "0em" : `${v}em`)} /></Field>
          <Field label="Align"><SegMini value={s.textAlign} onChange={(v) => set("textAlign", v)} options={[{ v: "left", t: "L" }, { v: "center", t: "C" }, { v: "right", t: "R" }]} /></Field>
          <Field label="Color"><Color value={s.color} onChange={(v) => set("color", v)} /></Field>
        </Section>
      )}

      {isMedia && (
        <Section icon="globe" title={node.type === "image" ? "Source · URL" : "Embed · URL"}>
          <div className="bx-num" style={{ padding: "2px 2px 2px 0" }}><input value={p.src || ""} onChange={(e) => setProp("src", e.target.value)} style={{ fontSize: 11 }} /></div>
          {node.type === "image" && <Field label="Object-fit"><select className="bx-select" value={s.objectFit || "cover"} onChange={(e) => set("objectFit", e.target.value)}><option>cover</option><option>contain</option><option>fill</option></select></Field>}
          {node.type === "video" && <Field label="Loop"><SegMini value={p.loop ? "on" : "off"} onChange={(v) => setProp("loop", v === "on")} options={[{ v: "on", t: "on" }, { v: "off", t: "off" }]} /></Field>}
        </Section>
      )}

      {isAd && (
        <Section icon="megaphone" title="Ad placement">
          <Field label="Network"><select className="bx-select" defaultValue="linksx-ads"><option>linksx-ads</option></select></Field>
          <Field label="Size"><select className="bx-select" value={p.slot} onChange={(e) => setProp("slot", e.target.value)}><option>{p.slot}</option><option>300×250</option><option>fluid</option></select></Field>
          <Field label="Fill"><span className="bx-mono" style={{ fontSize: 11, color: "var(--success)" }}>contextual · auto</span></Field>
        </Section>
      )}

      <Section icon="fill" title="Background & fill">
        <Field label="Fill"><Color value={s.background} onChange={(v) => set("background", v)} /></Field>
        <Field label="Opacity">
          <div className="bx-slider">
            <span className="fill" style={{ width: opacityPct + "%" }} />
            <span className="knob" style={{ left: opacityPct + "%" }} />
            <input type="range" min="0" max="100" value={opacityPct} onChange={(e) => set("opacity", +e.target.value / 100)} className="bx-slider__range" />
          </div>
          <span className="bx-mono" style={{ fontSize: 11, color: "var(--fg-3)", width: 34, textAlign: "right" }}>{opacityPct}%</span>
        </Field>
      </Section>

      <Section icon="border" title="Border & radius" open={false}>
        <Field label="Radius"><Num value={s.borderRadius} unit="px" onChange={(v) => setNum("borderRadius", v)} /></Field>
        <Field label="Border"><Num value={s.borderWidth} unit="px" onChange={(v) => setNum("borderWidth", v)} />{s.borderColor && <Color value={s.borderColor} onChange={(v) => set("borderColor", v)} />}</Field>
        <Field label="Style"><select className="bx-select" value={s.borderStyle || "solid"} onChange={(e) => set("borderStyle", e.target.value)}><option>solid</option><option>dashed</option><option>dotted</option></select></Field>
      </Section>

      <Section icon="effects" title="Shadow & effects" open={false}>
        <Field label="Shadow"><span className="bx-mono" style={{ fontSize: 10.5, color: (!s.boxShadow || s.boxShadow === "none") ? "var(--fg-4)" : "var(--fg-2)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.boxShadow || "none"}</span></Field>
      </Section>

      <Section icon="position" title="Position" open={false}>
        <Field label="Position"><select className="bx-select" value={s.position} onChange={(e) => set("position", e.target.value)}><option>static</option><option>relative</option><option>absolute</option><option>fixed</option></select></Field>
      </Section>

      <Section icon="code" title="All CSS properties" open={false}>
        <AllCssPanel style={s} set={set} remove={removeKey} />
      </Section>
    </div>
  );
}

/* ============================================================
   CodeView — live style{{}} JSON (now reflects every real CSS key)
   ============================================================ */
function fmtVal(v) {
  if (typeof v === "number") return { v: String(v), type: "n" };
  const str = String(v);
  const shown = str.length > 30 ? str.slice(0, 30) + "…" : str;
  return { v: `"${shown}"`, type: "s" };
}
function styleLines(node) {
  return Object.entries(node.style || {}).map(([k, raw]) => ({ k, ...fmtVal(raw) }));
}
const NODE_CHILD = {
  Heading: "Build the page. Skip the code.",
  Paragraph: "Drag headings, images, video…",
  Button: "Get started",
  Card: "Drag & drop · …",
};

export function CodeView({ node }) {
  const lines = styleLines(node);
  const copyJson = () => {
    const body = lines.map((l) => `    ${l.k}: ${l.v},`).join("\n");
    const text = `<${node.tag}\n  style={{\n${body}\n  }}\n>`;
    try { navigator.clipboard && navigator.clipboard.writeText(text); } catch (e) {}
  };
  return (
    <>
      <div className="bx-code">
        <div className="ln"><span className="c">// node · {node.label}</span></div>
        <div className="ln"><span className="p">&lt;</span><span className="t">{node.tag}</span></div>
        <div className="ln"><span className="p">  style</span>=<span className="p">&#123;&#123;</span></div>
        {lines.map((l, i) => (
          <div className="ln" key={i}>{"    "}<span className="k">{l.k}</span><span className="p">: </span>
            <span className={l.type === "n" ? "n" : "s"}>{l.v}</span><span className="p">,</span></div>
        ))}
        <div className="ln"><span className="p">  &#125;&#125;</span></div>
        <div className="ln"><span className="p">&gt;</span></div>
        {NODE_CHILD[node.label] && <div className="ln">{"  "}<span style={{ color: "var(--fg-2)" }}>{NODE_CHILD[node.label]}</span></div>}
        <div className="ln"><span className="p">&lt;/</span><span className="t">{node.tag}</span><span className="p">&gt;</span></div>
      </div>
      <div className="bx-code__foot">
        <button className="bx-btn bx-btn--secondary" style={{ flex: 1 }} onClick={copyJson}><Icon.copy />Copy JSON</button>
        <span className="bx-mono" style={{ fontSize: 10, color: "var(--fg-4)" }}>live</span>
      </div>
    </>
  );
}
