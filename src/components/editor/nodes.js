// nodes.js — the builder's document model.
// A page is a tree of nodes. Every node is JSON the app renders by `type`:
//   { id, type, tag, label, text?, style, props?, children: [] }
// `style` is a REAL React style object — camelCase CSS property names + CSS values
// (e.g. backgroundColor, paddingTop, letterSpacing). This is deliberate: it removes
// the old "curated vocabulary" ceiling so the inspector engine can support 100% of
// CSS. Non-CSS element data (src, loop, ad slot…) lives in `props`, never in `style`.
// The schema is STATE-READY: per-state/responsive overrides will later live in
// sibling keys (node.states / node.breakpoints) — `style` stays the base/default.

// ---- per-type metadata: how a palette element becomes a node ----
export const TYPE_META = {
  section: {
    tag: "section", icon: "section", label: "Section", kind: "container",
    style: { display: "flex", flexDirection: "column", width: "auto", height: "auto",
      paddingTop: 48, paddingRight: 48, paddingBottom: 48, paddingLeft: 48, gap: 16,
      background: "#FFFFFF", color: "#16161F",
      borderRadius: 0, borderWidth: 0, boxShadow: "none", opacity: 1, position: "relative" },
  },
  container: {
    tag: "div", icon: "box", label: "Container", kind: "container",
    style: { display: "flex", flexDirection: "column", width: "auto", height: "auto",
      paddingTop: 20, paddingRight: 20, paddingBottom: 20, paddingLeft: 20, gap: 12,
      background: "#F4F4F7", color: "#16161F",
      borderRadius: 10, borderWidth: 1, borderColor: "#E6E6EF", borderStyle: "solid",
      boxShadow: "none", opacity: 1, position: "static" },
  },
  columns: {
    tag: "div", icon: "layout", label: "Columns", kind: "container",
    style: { display: "flex", flexDirection: "row", width: "auto", height: "auto",
      paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, gap: 16,
      background: "transparent", color: "#16161F",
      borderRadius: 0, borderWidth: 0, boxShadow: "none", opacity: 1, position: "static" },
  },
  heading: {
    tag: "h1", icon: "heading", label: "Heading", kind: "text",
    text: "Build the page. Skip the code.",
    style: { display: "block", width: "auto", height: "auto",
      paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, gap: 0,
      fontFamily: "Space Grotesk", fontSize: 40, fontWeight: 600, lineHeight: 1.1, letterSpacing: "-0.02em",
      color: "#16161F", textAlign: "left",
      background: "transparent", borderRadius: 0, borderWidth: 0, boxShadow: "none", opacity: 1, position: "static" },
  },
  paragraph: {
    tag: "p", icon: "paragraph", label: "Paragraph", kind: "text",
    text: "Drag elements onto the canvas and style each one with a full control panel — no markup, no build step.",
    style: { display: "block", width: "auto", height: "auto",
      paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, gap: 0,
      fontFamily: "Inter", fontSize: 15, fontWeight: 400, lineHeight: 1.55, letterSpacing: "0em",
      color: "#4A4A5A", textAlign: "left", maxWidth: "52ch",
      background: "transparent", borderRadius: 0, borderWidth: 0, boxShadow: "none", opacity: 1, position: "static" },
  },
  button: {
    tag: "button", icon: "button", label: "Button", kind: "text",
    text: "Get started",
    style: { display: "inline-flex", width: "auto", height: "auto",
      paddingTop: 11, paddingRight: 20, paddingBottom: 11, paddingLeft: 20, gap: 8,
      fontFamily: "Inter", fontSize: 14, fontWeight: 600, lineHeight: 1.2, letterSpacing: "0em", color: "#FFFFFF", textAlign: "center",
      background: "linear-gradient(135deg, #8B5CF6, #EC4899)", borderRadius: 8, borderWidth: 0,
      boxShadow: "0 8px 24px rgba(139,92,246,.35)", opacity: 1, position: "static" },
  },
  image: {
    tag: "img", icon: "image", label: "Image", kind: "media",
    props: { src: "https://cdn.linksx.co/u/amelia/hero.jpg" },
    style: { display: "block", width: "auto", height: 220, objectFit: "cover",
      paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, gap: 0,
      background: "linear-gradient(135deg,#1F1F2B,#0A0A0F)", borderRadius: 10, borderWidth: 0,
      boxShadow: "none", opacity: 1, position: "relative" },
  },
  video: {
    tag: "video", icon: "video", label: "Video", kind: "media",
    props: { src: "youtube.com/embed/r9aF7Tt2x", loop: true },
    style: { display: "block", width: "auto", height: 220,
      paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, gap: 0,
      background: "#0A0A0F", borderRadius: 10, borderWidth: 0,
      boxShadow: "0 12px 40px rgba(0,0,0,.45)", opacity: 1, position: "relative" },
  },
  icon: {
    tag: "svg", icon: "star", label: "Icon", kind: "media",
    style: { display: "inline-flex", width: 48, height: 48,
      paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, gap: 0,
      color: "#8B5CF6", background: "transparent",
      borderRadius: 0, borderWidth: 0, boxShadow: "none", opacity: 1, position: "static" },
  },
  spacer: {
    tag: "div", icon: "minus", label: "Spacer", kind: "media",
    style: { display: "block", width: "auto", height: 40,
      paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, gap: 0,
      background: "transparent", borderRadius: 0, borderWidth: 0, boxShadow: "none", opacity: 1, position: "static" },
  },
  ad: {
    tag: "div", icon: "megaphone", label: "Ad Slot", kind: "ad",
    props: { slot: "linksx-ads · 728×110", fill: "auto · contextual" },
    style: { display: "flex", width: "auto", height: 110,
      paddingTop: 0, paddingRight: 48, paddingBottom: 0, paddingLeft: 48, gap: 0,
      background: "#FAFAFB", borderRadius: 10, borderWidth: 1.5, borderColor: "#C4C4CE", borderStyle: "dashed",
      color: "#6B6B7C", boxShadow: "none", opacity: 1, position: "relative" },
  },
};

// ---- element palette (left "Insert" panel) ----
export const PALETTE = [
  { type: "section", name: "Section", tag: "section", icon: "section" },
  { type: "container", name: "Container", tag: "div", icon: "container" },
  { type: "heading", name: "Heading", tag: "h1 / h2", icon: "heading" },
  { type: "paragraph", name: "Paragraph", tag: "p", icon: "paragraph" },
  { type: "image", name: "Image", tag: "img · url", icon: "image" },
  { type: "video", name: "Video", tag: "video · url", icon: "video" },
  { type: "button", name: "Button", tag: "button", icon: "button" },
  { type: "icon", name: "Icon", tag: "svg", icon: "star" },
];
export const LAYOUT_PALETTE = [
  { type: "columns", name: "Columns", tag: "grid", icon: "layout" },
  { type: "spacer", name: "Spacer", tag: "div", icon: "minus" },
];

// ---- node factory (client-side ids; never called during SSR render) ----
let _seq = 0;
function genId() {
  _seq += 1;
  return `n${_seq}-${Math.random().toString(36).slice(2, 7)}`;
}
export function makeNode(type) {
  const meta = TYPE_META[type] || TYPE_META.container;
  const node = {
    id: genId(),
    type,
    tag: meta.tag,
    label: meta.label,
    style: { ...meta.style },
    children: meta.kind === "container" ? [] : undefined,
  };
  if (meta.props) node.props = { ...meta.props };
  if (meta.text != null) node.text = meta.text;
  return node;
}

// ---- starter document (stable ids → no hydration mismatch) ----
export const STARTER_DOC = [
  {
    id: "n-hero", type: "section", tag: "section", label: "Hero",
    style: { ...TYPE_META.section.style,
      background: "linear-gradient(160deg,#0A0A0F,#1F1F2B)", color: "#FFFFFF",
      paddingTop: 56, paddingRight: 48, paddingBottom: 44, paddingLeft: 48, gap: 14 },
    children: [
      { id: "n-h1", type: "heading", tag: "h1", label: "Heading",
        text: "Build the page. Skip the code.",
        style: { ...TYPE_META.heading.style, color: "#FFFFFF" } },
      { id: "n-lead", type: "paragraph", tag: "p", label: "Paragraph",
        text: "Drag headings, images, video and buttons onto the canvas. Style every element with a full control panel — no markup, no build step.",
        style: { ...TYPE_META.paragraph.style, color: "#C7C7D1" } },
      { id: "n-cta", type: "button", tag: "button", label: "Button",
        text: "Get started",
        style: { ...TYPE_META.button.style } },
    ],
  },
  { id: "n-img", type: "image", tag: "img", label: "Image",
    style: { ...TYPE_META.image.style }, props: { ...TYPE_META.image.props } },
  { id: "n-ad", type: "ad", tag: "div", label: "Ad Slot",
    style: { ...TYPE_META.ad.style }, props: { ...TYPE_META.ad.props } },
];

// ---- pure tree helpers (immutable) ----
export function findNode(nodes, id) {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.children) {
      const hit = findNode(n.children, id);
      if (hit) return hit;
    }
  }
  return null;
}

function mapTree(nodes, id, fn) {
  return nodes.map((n) => {
    if (n.id === id) return fn(n);
    if (n.children) return { ...n, children: mapTree(n.children, id, fn) };
    return n;
  });
}

export function updateNodeStyle(nodes, id, key, value) {
  return mapTree(nodes, id, (n) => ({ ...n, style: { ...n.style, [key]: value } }));
}

// delete a CSS property from a node's style (used by the All-CSS panel's remove ×)
export function removeNodeStyle(nodes, id, key) {
  return mapTree(nodes, id, (n) => {
    const style = { ...n.style };
    delete style[key];
    return { ...n, style };
  });
}

// element data / attributes (src, loop, ad slot…) — kept out of `style`
export function updateNodeProp(nodes, id, key, value) {
  return mapTree(nodes, id, (n) => ({ ...n, props: { ...(n.props || {}), [key]: value } }));
}

export function updateNodeText(nodes, id, text) {
  return mapTree(nodes, id, (n) => ({ ...n, text }));
}

export function removeNode(nodes, id) {
  return nodes
    .filter((n) => n.id !== id)
    .map((n) => (n.children ? { ...n, children: removeNode(n.children, id) } : n));
}

// append `node` to parent's children (if parentId is a container), else to root
export function addNode(nodes, node, parentId = null) {
  if (!parentId) return [...nodes, node];
  return nodes.map((n) => {
    if (n.id === parentId && n.children) return { ...n, children: [...n.children, node] };
    if (n.children) return { ...n, children: addNode(n.children, node, parentId) };
    return n;
  });
}

// is `id` the node itself or somewhere inside its subtree? guards self-/parent-into-child drops
export function isSelfOrDescendant(node, id) {
  if (!node) return false;
  if (node.id === id) return true;
  return (node.children || []).some((c) => isSelfOrDescendant(c, id));
}

// insert `node` relative to `targetId`:
//   pos "before" | "after" → as a sibling of the target (in whatever array holds it)
//   pos "inside"           → as the last child of the target (target must be a container)
//   targetId null          → append to the root
export function insertNodeAt(nodes, node, targetId, pos) {
  if (!targetId) return [...nodes, node];
  if (pos === "inside") {
    return nodes.map((n) => {
      if (n.id === targetId) return n.children ? { ...n, children: [...n.children, node] } : n;
      if (n.children) return { ...n, children: insertNodeAt(n.children, node, targetId, pos) };
      return n;
    });
  }
  const out = [];
  for (const n of nodes) {
    if (n.id === targetId) {
      if (pos === "before") out.push(node, n);
      else out.push(n, node);
    } else {
      out.push(n.children ? { ...n, children: insertNodeAt(n.children, node, targetId, pos) } : n);
    }
  }
  return out;
}

// move an existing node (dragId) to a position relative to targetId.
// no-ops on self-drops and on dropping a container into its own subtree.
export function moveNode(nodes, dragId, targetId, pos) {
  if (dragId === targetId) return nodes;
  const dragged = findNode(nodes, dragId);
  if (!dragged) return nodes;
  if (isSelfOrDescendant(dragged, targetId)) return nodes;
  return insertNodeAt(removeNode(nodes, dragId), dragged, targetId, pos);
}

// flatten to the Layers list: [{ id, name, icon, depth, tag }]
export function flattenLayers(nodes, depth = 0, out = []) {
  for (const n of nodes) {
    const meta = TYPE_META[n.type] || {};
    out.push({
      id: n.id,
      name: n.label || meta.label || n.type,
      icon: meta.icon || "box",
      depth,
      tag: n.tag,
    });
    if (n.children) flattenLayers(n.children, depth + 1, out);
  }
  return out;
}

// ---- multi-select / history / nesting helpers (all pure; client-side ids) ----

// deep-clone a subtree, assigning fresh ids to every node (duplicate / copy-paste)
export function cloneTree(node) {
  if (!node) return node;
  const copy = { ...node, id: genId(), style: { ...node.style } };
  if (node.props) copy.props = { ...node.props };
  if (node.children) copy.children = node.children.map(cloneTree);
  return copy;
}

// the parent NODE of `id`, or null if `id` is a root, or undefined if not found.
// (the {parent} wrapper disambiguates "root → null" from "not found".)
export function getParent(nodes, id) {
  function walk(arr, parent) {
    for (const n of arr) {
      if (n.id === id) return { parent };
      if (n.children) { const r = walk(n.children, n); if (r) return r; }
    }
    return null;
  }
  const r = walk(nodes, null);
  return r ? r.parent : undefined;
}

// ids of the siblings of `id` (the array that holds it). no id → the root array.
export function siblingIdsOf(nodes, id) {
  if (!id) return nodes.map((n) => n.id);
  const parent = getParent(nodes, id);
  if (parent === undefined) return nodes.map((n) => n.id);
  return (parent ? parent.children : nodes).map((n) => n.id);
}

// drop ids that are descendants of another id in the same set (so moving/duplicating
// a parent doesn't also act on its already-included children).
function topLevelOnly(nodes, ids) {
  return ids.filter((id) => !ids.some((o) => o !== id && isSelfOrDescendant(findNode(nodes, o), id)));
}

// order ids by document (flatten) position
function inDocOrder(nodes, ids) {
  const order = flattenLayers(nodes).map((l) => l.id);
  return ids.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

// move several existing nodes to a position relative to targetId, preserving their
// relative order. no-ops if any would land inside its own subtree.
export function moveNodes(nodes, ids, targetId, pos) {
  const picked0 = topLevelOnly(nodes, inDocOrder(nodes, (ids || []).filter((id) => id !== targetId)));
  if (!picked0.length) return nodes;
  for (const id of picked0) if (isSelfOrDescendant(findNode(nodes, id), targetId)) return nodes;
  const picked = picked0.map((id) => findNode(nodes, id)).filter(Boolean);
  let out = nodes;
  for (const id of picked0) out = removeNode(out, id);
  if (pos === "after") {
    for (let i = picked.length - 1; i >= 0; i--) out = insertNodeAt(out, picked[i], targetId, "after");
  } else {
    for (const n of picked) out = insertNodeAt(out, n, targetId, pos);
  }
  return out;
}

// duplicate each selected subtree (fresh ids) right after its original. returns the
// new doc + the ids of the clones (to select them).
export function duplicateNodes(nodes, ids) {
  const ordered = topLevelOnly(nodes, inDocOrder(nodes, (ids || []).filter((id) => findNode(nodes, id))));
  let out = nodes;
  const newIds = [];
  for (const id of ordered) {
    const orig = findNode(out, id);
    if (!orig) continue;
    const copy = cloneTree(orig);
    out = insertNodeAt(out, copy, id, "after");
    newIds.push(copy.id);
  }
  return { doc: out, newIds };
}

// wrap same-parent sibling nodes in a new container, placed where the first one was.
// returns { doc, containerId } or null if the ids aren't siblings. transforms the
// holding array directly — the selected nodes keep their ids (no remove/re-insert,
// which would strip the shared ids from inside the new container too).
export function wrapNodes(nodes, ids) {
  if (!ids || !ids.length) return null;
  const parents = ids.map((id) => getParent(nodes, id));
  if (parents.some((p) => p === undefined)) return null;
  const parentId = parents[0] ? parents[0].id : null;
  if (!parents.every((p) => (p ? p.id : null) === parentId)) return null;
  const idSet = new Set(ids);
  const container = makeNode("container");
  function walk(arr) {
    if (arr.some((n) => idSet.has(n.id))) {
      const selected = arr.filter((n) => idSet.has(n.id)); // sibling order
      container.children = selected;
      const out = [];
      for (const n of arr) {
        if (n.id === selected[0].id) out.push(container);   // container takes the first slot
        else if (!idSet.has(n.id)) out.push(n);             // others fold into the container
      }
      return out;
    }
    return arr.map((n) => (n.children ? { ...n, children: walk(n.children) } : n));
  }
  return { doc: walk(nodes), containerId: container.id };
}

// replace a container with its children, in place. returns { doc, childIds } or null.
export function ungroupNode(nodes, id) {
  const node = findNode(nodes, id);
  if (!node || !node.children || !node.children.length) return null;
  function walk(arr) {
    if (arr.some((n) => n.id === id)) {
      const out = [];
      for (const n of arr) {
        if (n.id === id) out.push(...n.children); // splice the children into this slot
        else out.push(n);
      }
      return out;
    }
    return arr.map((n) => (n.children ? { ...n, children: walk(n.children) } : n));
  }
  return { doc: walk(nodes), childIds: node.children.map((k) => k.id) };
}

// where a newly-added element should land, given the current primary selection:
//   container selected → inside it · leaf selected → after it · nothing → root end
export function insertContext(nodes, primaryId) {
  if (!primaryId) return { targetId: null, pos: "after" };
  const node = findNode(nodes, primaryId);
  if (!node) return { targetId: null, pos: "after" };
  const meta = TYPE_META[node.type] || {};
  return meta.kind === "container"
    ? { targetId: primaryId, pos: "inside" }
    : { targetId: primaryId, pos: "after" };
}
