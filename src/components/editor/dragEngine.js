"use client";
// dragEngine.js — a pointer-events drag engine for the canvas (replaces native HTML5
// DnD). One hook drives: a floating ghost that follows the cursor at 60fps (imperative
// DOM, no React state per move), drop hit-testing via elementFromPoint, edge autoscroll,
// and MULTI-drag (the whole selection moves together with a count badge). Works with
// mouse / touch / pen (pointer events) — touch needs `touch-action:none` on .bx-node.
import { useState, useRef, useMemo } from "react";
import { TYPE_META, findNode, isSelfOrDescendant } from "./nodes";

const THRESHOLD2 = 16; // start a drag only past 4px (²) — taps stay clicks
const EDGE = 64;       // autoscroll band at the top/bottom of the scroll area

// where, given the pointer, would a drop land? returns { id, pos } with
//   pos ∈ before | after | inside (a node) · "root" (empty canvas) · "none" (forbidden)
function computeDrop(x, y, payload, doc) {
  const el = typeof document !== "undefined" ? document.elementFromPoint(x, y) : null;
  if (!el) return null;
  const nodeEl = el.closest("[data-node-id]");
  if (!nodeEl) return el.closest(".bx-canvas-page") ? { id: null, pos: "root" } : null;
  const id = nodeEl.getAttribute("data-node-id");
  // moves can't land on themselves or inside their own subtree
  if (payload.kind === "move") {
    for (const dragId of payload.ids) {
      if (isSelfOrDescendant(findNode(doc, dragId), id)) return { id: null, pos: "none" };
    }
  }
  const node = findNode(doc, id);
  const meta = TYPE_META[node ? node.type : ""] || {};
  const isContainer = meta.kind === "container";
  const isEmpty = isContainer && (!node.children || node.children.length === 0);
  const r = nodeEl.getBoundingClientRect();
  const ry = y - r.top, h = r.height || 1;
  let pos;
  if (isContainer) {
    if (isEmpty) pos = "inside";
    else if (ry < h * 0.28) pos = "before";
    else if (ry > h * 0.72) pos = "after";
    else pos = "inside";
  } else {
    pos = ry < h / 2 ? "before" : "after";
  }
  return { id, pos };
}

export function useDragEngine({ stateRef, cmd, dispatch }) {
  const [drag, setDrag] = useState(null);   // { kind, ids?, elType?, label, count } | null
  const [dropAt, setDropAt] = useState(null); // { id, pos } | null (drives the indicators)
  const eng = useRef({ pending: false, active: false, payload: null, sx: 0, sy: 0, x: 0, y: 0, raf: 0, scroll: null, ghost: null, dropKey: "" });

  const api = useMemo(() => {
    const g = () => eng.current;

    function makeGhost(payload) {
      const el = document.createElement("div");
      el.className = "bx-drag-ghost";
      const label = document.createElement("span");
      label.className = "bx-drag-ghost__label";
      label.textContent = payload.label || "Element";
      el.appendChild(label);
      const count = payload.kind === "move" ? payload.ids.length : 1;
      if (count > 1) {
        const b = document.createElement("span");
        b.className = "bx-drag-ghost__count";
        b.textContent = String(count);
        el.appendChild(b);
      }
      el.style.transform = `translate3d(${g().x + 14}px, ${g().y + 14}px, 0)`;
      document.body.appendChild(el);
      return el;
    }

    function commitDrop(payload, drop) {
      if (!drop || drop.pos === "none") return;
      const st = stateRef.current;
      const target = drop.pos === "root" ? null : drop.id;
      const pos = drop.pos === "root" ? "after" : drop.pos;
      if (payload.kind === "move") {
        if (payload.ids.length > 1) cmd.moveMany(st, payload.ids, target, pos);
        else cmd.move(st, payload.ids[0], target, pos);
      } else {
        cmd.insertNew(st, payload.elType, target, pos);
      }
    }

    function loop() {
      const s = g();
      if (!s.active) return;
      if (s.ghost) s.ghost.style.transform = `translate3d(${s.x + 14}px, ${s.y + 14}px, 0)`;
      if (s.scroll) {
        const r = s.scroll.getBoundingClientRect();
        if (s.y < r.top + EDGE) s.scroll.scrollTop -= Math.ceil((r.top + EDGE - s.y) / 5);
        else if (s.y > r.bottom - EDGE) s.scroll.scrollTop += Math.ceil((s.y - (r.bottom - EDGE)) / 5);
      }
      const drop = computeDrop(s.x, s.y, s.payload, stateRef.current.doc);
      const key = drop ? `${drop.id}:${drop.pos}` : "";
      if (key !== s.dropKey) {
        s.dropKey = key;
        setDropAt(drop && (drop.pos === "before" || drop.pos === "after" || drop.pos === "inside") ? drop : drop && drop.pos === "root" ? { id: null, pos: "root" } : null);
      }
      s.raf = requestAnimationFrame(loop);
    }

    function onMove(e) {
      const s = g();
      if (!s.pending && !s.active) return;
      s.x = e.clientX; s.y = e.clientY;
      if (!s.active) {
        const dx = s.x - s.sx, dy = s.y - s.sy;
        if (dx * dx + dy * dy < THRESHOLD2) return;
        s.active = true;
        s.scroll = document.querySelector(".bx-artboard-wrap");
        s.ghost = makeGhost(s.payload);
        document.body.classList.add("bx-dragging");
        setDrag({ ...s.payload, count: s.payload.kind === "move" ? s.payload.ids.length : 1 });
        s.raf = requestAnimationFrame(loop);
      }
    }

    function cleanup() {
      const s = g();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      cancelAnimationFrame(s.raf);
      if (s.ghost) { s.ghost.remove(); s.ghost = null; }
      document.body.classList.remove("bx-dragging");
      s.pending = false; s.active = false; s.payload = null; s.dropKey = "";
      setDrag(null); setDropAt(null);
    }

    function onUp() {
      const s = g();
      const wasActive = s.active;
      const payload = s.payload;
      if (wasActive && payload) {
        commitDrop(payload, computeDrop(s.x, s.y, payload, stateRef.current.doc));
        // a click always follows pointerup — swallow it so it doesn't re-select
        const supp = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
        window.addEventListener("click", supp, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", supp, { capture: true }), 300);
      }
      cleanup();
    }

    function beginPending(e, payload) {
      const s = g();
      s.pending = true; s.active = false; s.payload = payload;
      s.sx = e.clientX; s.sy = e.clientY; s.x = e.clientX; s.y = e.clientY; s.dropKey = "";
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    }

    return {
      onNodePointerDown(e, node) {
        if (e.button != null && e.button !== 0) return;          // left button only
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;        // modifier → it's a selection click
        const st = stateRef.current;
        const inSel = st.sel.includes(node.id);
        const ids = inSel ? st.sel.slice() : [node.id];
        if (!inSel) dispatch({ type: "select", id: node.id, mode: "replace" }); // grab selects
        beginPending(e, { kind: "move", ids, label: node.label || node.type });
      },
      onChipPointerDown(e, elType, label) {
        if (e.button != null && e.button !== 0) return;
        beginPending(e, { kind: "new", elType, label });
      },
    };
  }, [stateRef, cmd, dispatch]);

  return { drag, dropAt, onNodePointerDown: api.onNodePointerDown, onChipPointerDown: api.onChipPointerDown };
}
