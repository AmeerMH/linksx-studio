# src/components/editor/ — the builder engine

The centerpiece: a data-driven page builder. The canvas renders from a **JSON node
tree**; the inspector edits the selected node's style and the canvas re-renders live.
All three files are client components (`"use client"`).

## Files

- **`nodes.js`** — the document model + pure helpers (no JSX):
  - A node: `{ id, type, tag, label, text?, style, props?, children: [] }`.
  - `style` is a **real React style object** — camelCase CSS property names + CSS
    values (`backgroundColor`, `paddingTop`, `letterSpacing: "-0.02em"`, `opacity: 1`).
    This deliberately removes the old curated-vocabulary ceiling so the inspector can
    grow to **100% CSS coverage**. React turns bare numbers into px; unitless props
    (`lineHeight`, `opacity`, `fontWeight`) stay bare.
  - `props` holds **non-CSS element data** (never put these in `style`): `src`
    (image/video), `loop` (video), `slot`/`fill` (ad). Edited via `setProp` /
    `updateNodeProp`.
  - Schema is **state-ready**: per-state (hover/focus) + responsive overrides will live
    in sibling keys later (`node.states` / `node.breakpoints`); `style` stays the base.
  - `TYPE_META` — per type: `tag`, `icon`, `label`, `kind` (`container|text|media|ad`),
    default `style`, default `text`.
  - `PALETTE` / `LAYOUT_PALETTE` — the insert chips.
  - `makeNode(type)` — factory for new nodes. **Generates ids client-side** (counter +
    `Math.random`); never call it during SSR render. `STARTER_DOC` uses fixed ids so
    hydration matches.
  - Tree helpers (immutable): `findNode`, `updateNodeStyle`, `removeNodeStyle`,
    `updateNodeProp`, `updateNodeText`, `removeNode`, `addNode(nodes, node, parentId|null)`,
    `flattenLayers`. **Reorder/move:** `moveNode(nodes, dragId, targetId, pos)` and
    `insertNodeAt(nodes, node, targetId, pos)` with `pos` ∈ `before|after|inside`
    (`targetId` null → append to root); `isSelfOrDescendant(node, id)` guards a container
    from being dropped into its own subtree.
  - **Multi-select / nesting helpers (Phase: pro editor):** `cloneTree` (deep clone, fresh
    ids), `getParent`/`siblingIdsOf`, `moveNodes` (multi-move, preserves order, dedupes
    parent+child), `duplicateNodes`, `wrapNodes`/`ungroupNode` (transform the holding array
    directly — never remove-then-reinsert shared ids), and `insertContext(nodes, primaryId)`
    (container → inside · leaf → after · none → root) — the engine of "insert into selection".

- **`EditorParts.js`**:
  - `toCSS(style)` — now a near pass-through: `style` is already real CSS, so it only
    resolves the friendly font name → the `--font-*` token var (React handles px).
  - `CanvasNode` — renders one node by `kind` with selection chrome (`bx-node`,
    handles, `data-label`). Media/ad render as styled `<div>`s (an `<img>`/`<svg>`
    can't host the handles).
  - `CanvasStage` — the page (root nodes) + the drag-drop surface. Clicking empty canvas
    deselects; dropping on the empty area appends to the root. Each `CanvasNode` is
    `draggable` and shows a violet **insertion line** (`.bx-drop-line` before/after) or an
    **inside** highlight (`.is-dropinside`) while a drag is over it. All drag state and the
    move/insert dispatch live in a `dnd` bundle passed down from `EditorScreen` (native
    HTML5 DnD, no library) — see *Drag & drop* below.
  - `Inspector` — the CSS controls, **editable**, calling `set(key,value)` /
    `setProp(key,value)` (element data) / `removeKey(key)` / `setText(text)`. Curated
    sections: Content, Layout (Width/Height/Gap are unit-aware `LengthInput`s),
    Typography, Source/Embed (media), Ad, Background, Border, Effects, Position — **plus
    an `All CSS properties` section** (the catalog-driven `AllCssPanel`) for full coverage.
  - `CodeView` — the live `style{{}}` JSON; Copy uses `navigator.clipboard`.

- **`cssControls.js` + `css-catalog.json`** — the **metadata-driven CSS engine** behind
  the `All CSS properties` panel, giving the inspector **100% CSS coverage**.
  `css-catalog.json` is generated from **mdn-data** at build time
  (`scripts/gen-css-catalog.mjs` · `npm run gen:css`): every standard CSS property with a
  heuristic control (length/color/enum/number/url/raw) + units/options. `controlFor(prop)`
  merges the catalog with curated `OVERRIDES`; `isValid` validates any value via
  **`CSS.supports`** (zero runtime deps). Primitives: `LengthInput`, `ColorField`,
  `ValueInput` (combobox + validity dot), `PropRow`; `AllCssPanel` = search ~484 props +
  edit every applied prop, grouped by spec. (Project memory: `editor-css-engine`.)

- **`EditorScreen.js`** — owns state via `useReducer`: **`{ doc, sel, past, future, tag }`**.
  `sel` is now an **ordered id array** (multi-select; **primary = last**). Reducer actions:
  `select` (mode `replace|toggle|range`), `selectIds`/`selectAll`/`clearSel`, the edit ops
  (`setStyle`/`removeStyle` **fan out to every selected node**, `setText`/`setProp` hit the
  primary), a generic **`commitDoc`** (the doc was minted by a command), and `undo`/`redo`.
  - **History** is `{ doc, sel }` snapshots in `past`/`future` (so undo restores selection
    too). `commit()` pushes the prev snapshot, clears `future`, and **coalesces** consecutive
    edits with the same `tag` (e.g. a slider drag) into one step. Selection never touches history.
  - **Commands** (`cmd`, a stable `useMemo`) compute a new doc that may mint ids — `add`
    (nests via `insertContext`), `insertNew`, `move`/`moveMany`, `remove`, `duplicate`,
    `wrap`/`ungroup`, `copy`/`paste` — then dispatch the pure `commitDoc`, keeping the reducer pure.
  - **Keyboard** (one window `keydown`, guarded by `isEditableTarget`): ⌘Z/⌘⇧Z undo·redo,
    ⌘D duplicate, ⌘G/⌘⇧G wrap·ungroup, ⌘A select-siblings, ⌘C/⌘V copy·paste, Delete,
    arrows = tree-focus nav (↑↓ siblings · ← parent · → first child), ⌘K or `/` opens the
    **quick-add palette** (`QuickAdd.js`), Esc clears. The listener is kept fresh via a ref.
  - Renders the chrome (incl. undo/redo buttons + inspector quick actions), the Insert/Layers
    panels, the stage, the inspector (or CodeView), and the `<QuickAdd>` overlay.

- **`dragEngine.js`** — the **pointer-events drag engine** (`useDragEngine`). Replaces native
  HTML5 DnD: a floating **ghost** follows the cursor at 60fps (imperative DOM, no per-move
  React state), drop targets are hit-tested with `document.elementFromPoint` → nearest
  `[data-node-id]`, edge **autoscroll**, and **multi-drag** (grabbing a selected node drags the
  whole selection, with a count badge). Returns `{ drag, dropAt, onNodePointerDown, onChipPointerDown }`.

- **`QuickAdd.js`** — the keyboard-first **command palette** (⌘K / `/`): filter elements +
  structural commands (wrap/duplicate/delete), ↑↓/↵, inserting nests under the selection.

## Editing flow

select a node (canvas click, ⌘/⇧ for multi, Layers row) → inspector edits the primary's
`style` (and **fans the change out to every selected node**) → `CanvasStage` re-renders live
→ `CodeView` reflects the JSON. Add via palette click / quick-add (**nests under the
selected container**, else after the selected leaf, else root) **or** drag. ⌘Z undoes
anything structural. Delete via Delete key, the Layers trash, or the inspector action row.

## Drag & drop (pointer engine — `dragEngine.js`, no library)

Each `CanvasNode` is `data-node-id`-tagged and starts a (potential) drag on **`onPointerDown`**
(`dnd.onNodePointerDown`); chips use `onChipPointerDown`. A small move threshold keeps a plain
tap a click (→ select). The engine then:
- mounts a floating **ghost** (`.bx-drag-ghost`) positioned imperatively each `rAF` frame;
- on each frame **hit-tests** `elementFromPoint` → nearest `[data-node-id]`, computes
  `before|after|inside` from the pointer's Y band (reuses the old leaf/container logic), and
  sets `dropAt` (drives the same `.bx-drop-line` / `.is-dropinside` indicators). Page
  background → `{ id:null }` (root append, page shows `.is-droptarget`); self/own-subtree → no drop;
- **autoscrolls** when near the top/bottom of `.bx-artboard-wrap`;
- on `pointerup` dispatches `cmd.move` (single) / `cmd.moveMany` (multi) / `cmd.insertNew` (chip),
  then suppresses the trailing click so it doesn't re-select.

The dragged subtree gets `pointer-events:none` (via `body.bx-dragging .is-dragging`) so the
hit-test resolves the target behind it; `.bx-node { touch-action:none }` lets touch drag work.
**No native HTML5 DnD, no `dropPos`/bubbling rule anymore** — global hit-testing replaced them.

## Adding a new element type

1. Add an entry to `TYPE_META` (tag, icon, label, kind, default style/text).
2. Add it to `PALETTE` (or `LAYOUT_PALETTE`).
3. If it renders specially, handle its `type` in `CanvasNode`.
4. If it has type-specific controls, branch in `Inspector` (like media/ad do).

## Known limitations (intended next work)

The canvas now has a **pointer drag engine** (ghost · multi-drag · autoscroll · touch),
**multi-select**, **undo/redo**, a **keyboard system**, and a **quick-add palette**. Still
pending: **Layers-panel drag reordering** (rows select but don't drag yet); **inline canvas
text editing** (text still edits via the inspector Content box; Enter currently dives into a
container); applying a style edit across a multi-selection shows the **primary's value** (no
"Mixed" affordance yet); ad-slot visuals are managed (generic CSS sections don't all apply);
the doc is in-memory (persistence per `slug` is a later milestone).

**CSS coverage:** the inspector now supports **100% of CSS** (curated rich controls +
the `All CSS properties` engine), but **default state only** — per-state (hover/focus) +
responsive breakpoints are the next phase and will need scoped-stylesheet rendering
(React inline style can't express `:hover`/media/`!important`).
