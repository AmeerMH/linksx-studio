"use client";
// QuickAdd.js — a keyboard-first command palette (⌘K / "/"). Type to filter elements
// (+ structural commands), ↑↓ to navigate, ↵ to run. Inserting nests the new element
// under the current selection context (insertContext), so you can build deep structure
// without the mouse: ⌘K → "container" → ↵ → ⌘K → "container" → ↵ → …
import { useState, useRef, useEffect, useMemo } from "react";
import { Icon } from "@/components/icons";
import { PALETTE, LAYOUT_PALETTE } from "./nodes";

const COMMANDS = [
  { kind: "cmd", id: "wrap", name: "Wrap in container", tag: "⌘G", icon: "box", need: 1 },
  { kind: "cmd", id: "duplicate", name: "Duplicate", tag: "⌘D", icon: "copy", need: 1 },
  { kind: "cmd", id: "delete", name: "Delete", tag: "⌫", icon: "trash", need: 1 },
];
const ELEMENTS = [...PALETTE, ...LAYOUT_PALETTE].map((e) => ({ kind: "el", type: e.type, name: e.name, tag: e.tag, icon: e.icon }));

export function QuickAdd({ open, onClose, onAdd, onCommand, selCount = 0 }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);

  const items = useMemo(() => {
    const all = [...ELEMENTS, ...COMMANDS.filter((c) => selCount >= (c.need || 0))];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((i) => i.name.toLowerCase().includes(q) || (i.type || "").includes(q));
  }, [query, selCount]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const t = setTimeout(() => inputRef.current && inputRef.current.focus(), 0);
    return () => clearTimeout(t);
  }, [open]);
  useEffect(() => { setActive(0); }, [query]);

  if (!open) return null;

  const run = (item) => {
    if (!item) return;
    if (item.kind === "el") onAdd(item.type);
    else onCommand(item.id);
    onClose();
  };
  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); run(items[active]); }
    else if (e.key === "Escape") { e.preventDefault(); onClose(); }
  };

  return (
    <div className="bx-qa__scrim" onPointerDown={onClose}>
      <div className="bx-qa" onPointerDown={(e) => e.stopPropagation()}>
        <div className="bx-qa__inputrow">
          <Icon.search style={{ width: 16, height: 16, opacity: 0.55, flexShrink: 0 }} />
          <input ref={inputRef} className="bx-qa__input" placeholder="Add an element or run a command…"
            value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKeyDown} />
          {selCount > 0 && <span className="bx-qa__sel">{selCount} selected</span>}
        </div>
        <div className="bx-qa__list">
          {items.length === 0 && <div className="bx-qa__empty">No matches</div>}
          {items.map((it, i) => {
            const E = Icon[it.icon] || Icon.box;
            return (
              <button key={it.kind + (it.type || it.id)} type="button"
                className={"bx-qa__item" + (i === active ? " active" : "") + (it.kind === "cmd" ? " is-cmd" : "")}
                onMouseEnter={() => setActive(i)} onClick={() => run(it)}>
                <span className="bx-qa__icon"><E /></span>
                <span className="bx-qa__name">{it.name}</span>
                <span className="bx-qa__tag">{it.tag}</span>
              </button>
            );
          })}
        </div>
        <div className="bx-qa__foot"><span><b>↑↓</b> navigate</span><span><b>↵</b> insert</span><span><b>esc</b> close</span></div>
      </div>
    </div>
  );
}
