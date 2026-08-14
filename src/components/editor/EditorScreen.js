"use client";
// EditorScreen.js — the builder shell. Owns the document + (multi-)selection +
// undo/redo history, and wires selection → live CSS editing → canvas re-render →
// JSON view. Structural ops that mint ids run in `commands` (client-side) and
// dispatch a pure { commitDoc } so the reducer stays pure & strict-mode-safe.
import { useReducer, useState, useEffect, useRef, useMemo } from "react";
import { Icon } from "@/components/icons";
import {
  PALETTE, LAYOUT_PALETTE, TYPE_META, STARTER_DOC,
  makeNode, updateNodeStyle, removeNodeStyle, updateNodeText, updateNodeProp,
  removeNode, insertNodeAt, moveNode, moveNodes, duplicateNodes, wrapNodes, ungroupNode,
  cloneTree, insertContext, siblingIdsOf, getParent,
  flattenLayers, findNode,
} from "./nodes";
import { CanvasStage, Inspector, CodeView } from "./EditorParts";
import { useDragEngine } from "./dragEngine";
import { QuickAdd } from "./QuickAdd";
import { publishPage, saveEdits } from "@/app/editor/actions";

const HISTORY_CAP = 100;

// build the initial reducer state from the (optional) loaded page. A loaded page
// uses its own stored node tree; a brand-new page starts from STARTER_DOC.
function makeInitialState(initial) {
  const doc = initial && Array.isArray(initial.nodes) && initial.nodes.length ? initial.nodes : STARTER_DOC;
  const firstId = doc[0] && doc[0].id;
  return { doc, sel: firstId ? [firstId] : [], past: [], future: [], tag: null };
}

const primaryOf = (st) => st.sel[st.sel.length - 1] || null;

// drop ids that no longer exist in `doc` (after a remove / undo)
function revalidateSel(doc, sel) {
  return sel.filter((id) => findNode(doc, id));
}

// commit a structurally-new doc into history. history snapshots are { doc, sel } pairs
// so undo/redo restore the selection too (Figma-like). a pure selection change never
// pushes history; `tag` coalesces consecutive edits of the same kind (e.g. dragging a
// slider) into ONE undo step.
function commit(state, nextDoc, { tag = null, sel } = {}) {
  if (nextDoc === state.doc) return sel ? { ...state, sel } : state;
  const coalesce = tag != null && tag === state.tag;
  const past = coalesce ? state.past : [...state.past, { doc: state.doc, sel: state.sel }].slice(-HISTORY_CAP);
  const nextSel = revalidateSel(nextDoc, sel !== undefined ? sel : state.sel);
  return { doc: nextDoc, sel: nextSel, past, future: [], tag };
}

// click-modifier → selection mode
function modeFromEvent(e) {
  if (!e) return "replace";
  if (e.shiftKey) return "range";
  if (e.metaKey || e.ctrlKey) return "toggle";
  return "replace";
}

// apply a selection mode to the current set
function applySelect(st, id, mode) {
  if (id == null) return [];
  const cur = st.sel;
  if (mode === "toggle") return cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
  if (mode === "range") {
    const order = flattenLayers(st.doc).map((l) => l.id);
    const anchor = primaryOf(st);
    const a = order.indexOf(anchor), b = order.indexOf(id);
    if (a === -1 || b === -1) return [id];
    const [lo, hi] = a < b ? [a, b] : [b, a];
    return order.slice(lo, hi + 1);
  }
  return [id];
}

function reducer(state, act) {
  const primary = primaryOf(state);
  switch (act.type) {
    // ---- selection (never touches history; resets the coalesce tag) ----
    case "select":
      return { ...state, sel: applySelect(state, act.id, act.mode), tag: null };
    case "selectIds":
      return { ...state, sel: act.ids, tag: null };
    case "selectAll":
      return { ...state, sel: siblingIdsOf(state.doc, primary), tag: null };
    case "clearSel":
      return { ...state, sel: [], tag: null };

    // ---- style/content edits — fan out to ALL selected, coalesce by tag ----
    case "setStyle": {
      let doc = state.doc;
      for (const id of state.sel) doc = updateNodeStyle(doc, id, act.key, act.value);
      return commit(state, doc, { tag: `style:${act.key}`, sel: state.sel });
    }
    case "removeStyle": {
      let doc = state.doc;
      for (const id of state.sel) doc = removeNodeStyle(doc, id, act.key);
      return commit(state, doc, { tag: `rm:${act.key}`, sel: state.sel });
    }
    case "setText":
      return primary ? commit(state, updateNodeText(state.doc, primary, act.text), { tag: `text:${primary}`, sel: state.sel }) : state;
    case "setProp":
      return primary ? commit(state, updateNodeProp(state.doc, primary, act.key, act.value), { tag: `prop:${primary}:${act.key}`, sel: state.sel }) : state;

    // ---- generic structural commit (doc minted by a command) ----
    case "commitDoc":
      return commit(state, act.doc, { sel: act.sel, tag: act.tag });

    // ---- history (snapshots are { doc, sel }) ----
    case "undo": {
      if (!state.past.length) return state;
      const prev = state.past[state.past.length - 1];
      const future = [{ doc: state.doc, sel: state.sel }, ...state.future].slice(0, HISTORY_CAP);
      return { doc: prev.doc, sel: revalidateSel(prev.doc, prev.sel), past: state.past.slice(0, -1), future, tag: null };
    }
    case "redo": {
      if (!state.future.length) return state;
      const next = state.future[0];
      const past = [...state.past, { doc: state.doc, sel: state.sel }].slice(-HISTORY_CAP);
      return { doc: next.doc, sel: revalidateSel(next.doc, next.sel), past, future: state.future.slice(1), tag: null };
    }
    default:
      return state;
  }
}

// breadcrumb path of labels down to `id`
function getPath(nodes, id, trail = []) {
  for (const n of nodes) {
    const here = [...trail, n.label];
    if (n.id === id) return here;
    if (n.children) { const r = getPath(n.children, id, here); if (r) return r; }
  }
  return null;
}

function isEditableTarget(el) {
  if (!el) return false;
  const t = el.tagName;
  return t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || el.isContentEditable;
}

export default function EditorScreen({ initial = null }) {
  const [state, dispatch] = useReducer(reducer, initial, makeInitialState);
  const { doc, sel } = state;
  const [mode, setMode] = useState("style");
  const [leftTab, setLeftTab] = useState("insert");
  const [device, setDevice] = useState("desktop");
  const [zoom, setZoom] = useState(100);
  const [preview, setPreview] = useState(false);
  const [shared, setShared] = useState(false);
  const [pubState, setPubState] = useState("idle"); // idle | working | done | error
  const [saveState, setSaveState] = useState("idle"); // idle | working | done | error
  const [quickAdd, setQuickAdd] = useState(false);
  // identity of the page being edited (null slug = a brand-new, never-saved page)
  const [slug, setSlug] = useState(initial?.slug || null);
  const [title, setTitle] = useState(initial?.title || "Untitled page");
  const [status, setStatus] = useState(initial?.status || "draft");
  const [theme] = useState(initial?.theme || "dark");
  const I = Icon;

  const primary = primaryOf(state);
  const layers = flattenLayers(doc);
  const node = primary ? findNode(doc, primary) : null;
  const meta = node ? TYPE_META[node.type] || {} : {};
  const path = primary ? getPath(doc, primary) || [] : [];
  const canUndo = state.past.length > 0;
  const canRedo = state.future.length > 0;

  const select = (id, e) => dispatch({ type: "select", id, mode: modeFromEvent(e) });
  const set = (key, value) => dispatch({ type: "setStyle", key, value });
  const setText = (text) => dispatch({ type: "setText", text });
  const setProp = (key, value) => dispatch({ type: "setProp", key, value });
  const removeKey = (key) => dispatch({ type: "removeStyle", key });

  // ---- commands: compute a new doc (may mint ids) then dispatch a pure commit ----
  const clip = useRef([]);
  const cmd = useMemo(() => ({
    add: (st, elType) => {
      const n = makeNode(elType);
      const { targetId, pos } = insertContext(st.doc, primaryOf(st));
      dispatch({ type: "commitDoc", doc: insertNodeAt(st.doc, n, targetId, pos), sel: [n.id] });
    },
    insertNew: (st, elType, targetId, pos) => {
      const n = makeNode(elType);
      dispatch({ type: "commitDoc", doc: insertNodeAt(st.doc, n, targetId, pos), sel: [n.id] });
    },
    move: (st, dragId, targetId, pos) =>
      dispatch({ type: "commitDoc", doc: moveNode(st.doc, dragId, targetId, pos), sel: [dragId] }),
    moveMany: (st, ids, targetId, pos) =>
      dispatch({ type: "commitDoc", doc: moveNodes(st.doc, ids, targetId, pos), sel: ids }),
    remove: (st, ids = st.sel) => {
      if (!ids.length) return;
      let d = st.doc;
      for (const id of ids) d = removeNode(d, id);
      dispatch({ type: "commitDoc", doc: d, sel: [] });
    },
    duplicate: (st) => {
      if (!st.sel.length) return;
      const { doc: d, newIds } = duplicateNodes(st.doc, st.sel);
      dispatch({ type: "commitDoc", doc: d, sel: newIds });
    },
    wrap: (st) => {
      const r = wrapNodes(st.doc, st.sel);
      if (r) dispatch({ type: "commitDoc", doc: r.doc, sel: [r.containerId] });
    },
    ungroup: (st) => {
      const r = ungroupNode(st.doc, primaryOf(st));
      if (r) dispatch({ type: "commitDoc", doc: r.doc, sel: r.childIds });
    },
    copy: (st) => { clip.current = st.sel.map((id) => findNode(st.doc, id)).filter(Boolean); },
    paste: (st) => {
      if (!clip.current.length) return;
      const { targetId, pos } = insertContext(st.doc, primaryOf(st));
      let d = st.doc, last = targetId, lastPos = pos, ids = [];
      for (const orig of clip.current) {
        const copy = cloneTree(orig);
        d = insertNodeAt(d, copy, last, lastPos === "inside" ? "inside" : "after");
        if (lastPos !== "inside") { last = copy.id; lastPos = "after"; }
        ids.push(copy.id);
      }
      dispatch({ type: "commitDoc", doc: d, sel: ids });
    },
  }), []);

  const addEl = (elType) => cmd.add(state, elType);
  const remove = (id) => cmd.remove(state, [id]);
  const runCmd = (id) => {
    if (id === "wrap") cmd.wrap(state);
    else if (id === "duplicate") cmd.duplicate(state);
    else if (id === "delete") cmd.remove(state);
  };

  // ---- keyboard: focus nav, undo/redo, duplicate, wrap, copy/paste, delete ----
  const navFocus = (st, dir) => {
    const ids = flattenLayers(st.doc).map((l) => l.id);
    const p = primaryOf(st);
    if (dir === "up" || dir === "down") {
      const i = ids.indexOf(p);
      const target = i === -1 ? ids[0] : ids[Math.max(0, Math.min(ids.length - 1, i + (dir === "up" ? -1 : 1)))];
      if (target) dispatch({ type: "select", id: target, mode: "replace" });
    } else if (dir === "left") {
      const par = getParent(st.doc, p);
      if (par) dispatch({ type: "select", id: par.id, mode: "replace" });
    } else if (dir === "right") {
      const n = findNode(st.doc, p);
      if (n && n.children && n.children.length) dispatch({ type: "select", id: n.children[0].id, mode: "replace" });
    }
  };

  const onKey = (e) => {
    const st = state;
    const meta2 = e.metaKey || e.ctrlKey;
    const k = e.key;
    // ⌘K / "/" opens the quick-add palette (but not while typing in a field)
    if (!isEditableTarget(e.target) && ((meta2 && (k === "k" || k === "K")) || k === "/")) { e.preventDefault(); setQuickAdd(true); return; }
    if (isEditableTarget(e.target)) {
      if (k === "Escape") e.target.blur();
      return;
    }
    if (meta2 && (k === "z" || k === "Z")) { e.preventDefault(); dispatch({ type: e.shiftKey ? "redo" : "undo" }); return; }
    if (meta2 && (k === "y" || k === "Y")) { e.preventDefault(); dispatch({ type: "redo" }); return; }
    if (meta2 && (k === "d" || k === "D")) { e.preventDefault(); cmd.duplicate(st); return; }
    if (meta2 && (k === "g" || k === "G")) { e.preventDefault(); e.shiftKey ? cmd.ungroup(st) : cmd.wrap(st); return; }
    if (meta2 && (k === "a" || k === "A")) { e.preventDefault(); dispatch({ type: "selectAll" }); return; }
    if (meta2 && (k === "c" || k === "C")) { cmd.copy(st); return; }
    if (meta2 && (k === "v" || k === "V")) { e.preventDefault(); cmd.paste(st); return; }
    if (k === "Delete" || k === "Backspace") { e.preventDefault(); cmd.remove(st); return; }
    if (k === "Escape") { dispatch({ type: "clearSel" }); return; }
    if (k === "ArrowUp") { e.preventDefault(); navFocus(st, "up"); return; }
    if (k === "ArrowDown") { e.preventDefault(); navFocus(st, "down"); return; }
    if (k === "ArrowLeft") { navFocus(st, "left"); return; }
    if (k === "ArrowRight" || k === "Enter") { e.preventDefault(); navFocus(st, "right"); return; }
  };
  // keep a fresh handler so the once-attached listener always sees current state
  const keyRef = useRef(onKey);
  keyRef.current = onKey;
  useEffect(() => {
    const h = (e) => keyRef.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  // ---- top-chrome actions (zoom / preview / share / save / publish) ----
  const ZOOM_MIN = 25, ZOOM_MAX = 200, ZOOM_STEP = 10;
  const clampZoom = (z) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
  const zoomOut = () => setZoom((z) => clampZoom(z - ZOOM_STEP));
  const zoomIn = () => setZoom((z) => clampZoom(z + ZOOM_STEP));

  // after the first save a brand-new page gets a real slug — adopt it for later
  // saves and reflect it in the URL (no reload) so a refresh re-opens this page.
  const adoptSaved = (res) => {
    if (!res || !res.slug) return;
    setSlug(res.slug);
    if (res.status) setStatus(res.status);
    try { window.history.replaceState(null, "", `/editor?slug=${res.slug}`); } catch (e) {}
  };

  const share = async () => {
    // a public URL needs a slug; if this page was never saved, save it first
    let s = slug;
    if (!s) {
      const res = await saveEdits({ slug: null, title, theme, nodes: doc });
      if (res?.ok) { adoptSaved(res); s = res.slug; }
    }
    if (!s) { setSaveState("error"); setTimeout(() => setSaveState("idle"), 1600); return; }
    const url = `${window.location.origin}/p/${s}`;
    try { navigator.clipboard && navigator.clipboard.writeText(url); } catch (e) {}
    setShared(true);
    setTimeout(() => setShared(false), 1600);
  };

  // persist the node tree to MongoDB under the signed-in user. `doPublish` makes
  // the page live + opens its public URL; otherwise it's saved in place (a new
  // page lands as a draft, an already-live page stays live).
  const persist = async (doPublish) => {
    if (pubState === "working" || saveState === "working") return;
    const setBusy = doPublish ? setPubState : setSaveState;
    setBusy("working");
    try {
      const action = doPublish ? publishPage : saveEdits;
      const res = await action({ slug, title, theme, nodes: doc });
      if (res?.ok) {
        adoptSaved(res);
        setBusy("done");
        if (doPublish) { try { window.open(res.url, "_blank", "noopener"); } catch (e) {} }
      } else setBusy("error");
    } catch (e) { setBusy("error"); }
    setTimeout(() => setBusy("idle"), 2200);
  };
  const publish = () => persist(true);
  const save = () => persist(false);

  // ---- pointer-based drag engine (floating ghost, multi-drag, autoscroll; no native DnD) ----
  const stateRef = useRef(state);
  stateRef.current = state;
  const eng = useDragEngine({ stateRef, cmd, dispatch });
  const dnd = { drag: eng.drag, dropAt: eng.dropAt, onNodePointerDown: eng.onNodePointerDown };

  const Chip = (el) => (
    <div className="bx-chip" key={el.type}
      onClick={() => addEl(el.type)}
      onPointerDown={(e) => eng.onChipPointerDown(e, el.type, el.name)}>
      <span className="bx-chip__grip"><I.grip style={{ width: 12, height: 12, opacity: 0.5 }} /></span>
      <div className="bx-chip__icon">{(() => { const E = I[el.icon]; return <E />; })()}</div>
      <div><div className="bx-chip__name">{el.name}</div><div className="bx-chip__tag">{el.tag}</div></div>
    </div>
  );

  const LayerRow = (l) => (
    <div key={l.id} className={"bx-layer" + (sel.includes(l.id) ? " sel" : "") + (primary === l.id ? " sel-primary" : "")} data-depth={Math.min(l.depth, 2)} onClick={(e) => select(l.id, e)}>
      {l.depth > 0 && <span className="bx-layer__guide" />}
      <span className="bx-layer__icon">{(() => { const E = I[l.icon]; return <E />; })()}</span>{l.name}
      <span className="bx-layer__tag">{l.tag}</span>
      <button className="bx-layer__del" title="Delete element" onClick={(e) => { e.stopPropagation(); remove(l.id); }}><I.trash /></button>
    </div>
  );

  return (
    <div className="bx-screen bx"><div className={"bx-editor" + (preview ? " bx-editor--preview" : "")}>
      {/* ===== top chrome ===== */}
      <div className="bx-chrome">
        <div className="bx-chrome__left">
          <span className="bx-chrome__logo bx-wordmark" style={{ width: 73, height: 18 }} role="img" aria-label="linksx" />
          <span className="bx-mono" style={{ fontSize: 11, color: "var(--fg-4)" }}>STUDIO</span>
          <div className="bx-chrome__divider" />
          <div className="bx-crumb">
            <span>Workspace</span><span className="chev"><I.chevronR /></span>
            <input className="bx-title-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Untitled page" aria-label="Page title" spellCheck={false} />
            <span className={"bx-statuspill" + (status === "live" ? " is-live" : "")}>{status === "live" ? "Live" : "Draft"}</span>
          </div>
        </div>
        <div className="bx-chrome__center">
          <div className="bx-segment">
            <button className={device === "desktop" ? "active" : ""} onClick={() => setDevice("desktop")}><I.monitor /></button>
            <button className={device === "tablet" ? "active" : ""} onClick={() => setDevice("tablet")}><I.tablet /></button>
            <button className={device === "phone" ? "active" : ""} onClick={() => setDevice("phone")}><I.phone /></button>
          </div>
          <div className="bx-zoom">
            <button type="button" className="bx-zoom__btn" onClick={zoomOut} disabled={zoom <= ZOOM_MIN} aria-label="Zoom out"><I.minus style={{ width: 13, height: 13 }} /></button>
            <button type="button" className="bx-zoom__pct" onClick={() => setZoom(100)} title="Reset to 100%">{zoom}%</button>
            <button type="button" className="bx-zoom__btn" onClick={zoomIn} disabled={zoom >= ZOOM_MAX} aria-label="Zoom in"><I.plus style={{ width: 13, height: 13 }} /></button>
          </div>
        </div>
        <div className="bx-chrome__right">
          <div className="bx-undo">
            <button type="button" className="bx-zoom__btn" onClick={() => dispatch({ type: "undo" })} disabled={!canUndo} title="Undo (⌘Z)" aria-label="Undo"><I.undo style={{ width: 15, height: 15 }} /></button>
            <button type="button" className="bx-zoom__btn" onClick={() => dispatch({ type: "redo" })} disabled={!canRedo} title="Redo (⌘⇧Z)" aria-label="Redo"><I.redo style={{ width: 15, height: 15 }} /></button>
          </div>
          <button className={"bx-btn bx-btn--ghost" + (preview ? " is-active" : "")} onClick={() => setPreview((v) => !v)} aria-pressed={preview}><I.eye />{preview ? "Exit preview" : "Preview"}</button>
          <button className="bx-btn bx-btn--ghost" onClick={share} title="Copy the public page link">{shared ? <I.check /> : <I.share />}{shared ? "Copied!" : "Share"}</button>
          <button className="bx-btn bx-btn--secondary" onClick={save} disabled={saveState === "working"} title="Save (keeps the page's draft/live state)">
            <I.save />{saveState === "working" ? "Saving…" : saveState === "done" ? "Saved ✓" : saveState === "error" ? "Retry" : "Save"}
          </button>
          <button className="bx-btn bx-btn--primary" onClick={publish} disabled={pubState === "working"} title="Publish — make this page public at /p/your-slug">
            {pubState === "working" ? "Publishing…" : pubState === "done" ? "Published ✓" : pubState === "error" ? "Retry" : "Publish"}
          </button>
          <div className="bx-chrome__divider" />
          <div className="bx-avatar" />
        </div>
      </div>

      {/* ===== body ===== */}
      <div className="bx-body">
        {/* --- left: palette + layers --- */}
        <div className="bx-left">
          <div className="bx-left__tabs">
            <div className={"bx-left__tab" + (leftTab === "insert" ? " active" : "")} onClick={() => setLeftTab("insert")}>Insert</div>
            <div className={"bx-left__tab" + (leftTab === "layers" ? " active" : "")} onClick={() => setLeftTab("layers")}>Layers</div>
          </div>
          {leftTab === "insert" ? (
            <>
              <div className="bx-panel-head"><span className="bx-eyebrow">Drag onto canvas · or click to add</span></div>
              <div className="bx-palette">{PALETTE.map(Chip)}</div>
              <div className="bx-panel-head" style={{ paddingTop: 4 }}><span className="bx-eyebrow">Layout</span></div>
              <div className="bx-palette" style={{ paddingTop: 4 }}>{LAYOUT_PALETTE.map(Chip)}</div>
              <div className="bx-layers" style={{ borderTop: "1px solid var(--ink-4)", marginTop: "auto" }}>
                <div className="bx-panel-head" style={{ padding: "12px 6px 6px" }}><span className="bx-eyebrow">Layers</span><span className="bx-mono" style={{ fontSize: 10, color: "var(--fg-4)" }}>{layers.length}</span></div>
                {layers.slice(0, 6).map(LayerRow)}
              </div>
            </>
          ) : (
            <div className="bx-layers">{layers.map(LayerRow)}</div>
          )}
        </div>

        {/* --- center: stage --- */}
        <div className="bx-stage">
          <div className="bx-stage__bar">
            <span className="nm">landing.page</span>
            <span className="w">{device === "desktop" ? "720" : device === "tablet" ? "600" : "380"} px</span>
          </div>
          <div className="bx-artboard-wrap">
            <CanvasStage doc={doc} sel={sel} primary={primary} setSel={select} device={device} dnd={dnd} zoom={zoom} preview={preview} />
          </div>
        </div>

        {/* --- right: inspector --- */}
        <div className="bx-right">
          <div className="bx-insp__head">
            <div className="bx-insp__title">
              <span className="ic">{(() => { const E = I[meta.icon || "box"]; return <E />; })()}</span>
              <span className="nm">{node ? node.label : sel.length > 1 ? `${sel.length} selected` : "No selection"}</span>
              {node && <span className="tag">{node.tag}</span>}
              {sel.length > 1 && <span className="tag" style={{ background: "var(--accent-violet)", color: "#fff" }}>{sel.length}</span>}
            </div>
            <div className="bx-insp__path bx-mono" style={{ fontSize: 10, color: "var(--fg-4)" }}>{["Page", ...path].join("  ›  ")}</div>
            <div className="bx-insp__modes">
              <button className={mode === "style" ? "active" : ""} onClick={() => setMode("style")}>Style</button>
              <button className={mode === "code" ? "active" : ""} onClick={() => setMode("code")}>JSON · style&#123;&#123;&#125;&#125;</button>
            </div>
            {sel.length > 0 && (
              <div className="bx-insp__actions">
                <button type="button" title="Duplicate (⌘D)" onClick={() => cmd.duplicate(state)}><I.copy />Duplicate</button>
                <button type="button" title="Wrap in container (⌘G)" onClick={() => cmd.wrap(state)}><I.box />Wrap</button>
                <button type="button" title="Delete (⌫)" onClick={() => cmd.remove(state)}><I.trash />Delete</button>
              </div>
            )}
          </div>
          {node ? (
            mode === "style" ? <Inspector node={node} set={set} setProp={setProp} removeKey={removeKey} setText={setText} key={primary} /> : <CodeView node={node} />
          ) : (
            <div className="bx-insp__body" style={{ padding: 24, color: "var(--fg-3)", fontSize: 13 }}>
              Select an element on the canvas or in Layers to edit its style.
            </div>
          )}
        </div>
      </div>
      <QuickAdd open={quickAdd} onClose={() => setQuickAdd(false)} onAdd={(t) => cmd.add(state, t)} onCommand={runCmd} selCount={sel.length} />
    </div></div>
  );
}
