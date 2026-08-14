<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/assets/logo-wordmark.svg">
  <img src="public/assets/logo-wordmark-light.svg" alt="linksx" height="34">
</picture>

# linksx Studio

**A Figma-like, drag-and-drop web page builder — built as a real product, not a demo.**

Compose a page visually, style every element with a full CSS inspector, hit **Publish**,
and the page is live on its own URL for anyone to open.

[![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=next.js&logoColor=white)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%209-47A248?logo=mongodb&logoColor=white)](https://mongoosejs.com)
[![Auth.js](https://img.shields.io/badge/Auth.js-v5-8B5CF6)](https://authjs.dev)
[![Redis](https://img.shields.io/badge/Redis-cache%20%2B%20counters-DC382D?logo=redis&logoColor=white)](https://redis.io)
![JavaScript](https://img.shields.io/badge/JavaScript-no%20TS%2C%20no%20Tailwind-F7DF1E?logo=javascript&logoColor=000)

</div>

![The editor](docs/screenshots/editor.png)

---

## What it is

Every element on the canvas is a **JSON node** — `section`, `div`, `h1/h2`, `p`, image,
video, button, icon, ad slot. The editor renders that tree, the inspector edits the
selected node's `style`, and the canvas re-renders live. The same tree is what gets stored
in MongoDB and server-rendered at `/p/<slug>` when you publish.

```js
// one node — this is the whole data model
{
  id: "d-hero",
  type: "section",
  tag: "section",
  label: "Hero",
  style: {                       // a real React style object — 100% of CSS is reachable
    display: "flex",
    flexDirection: "column",
    paddingTop: 72,
    background: "linear-gradient(160deg,#0A0A0F,#241539)",
    color: "#FFFFFF",
  },
  children: [ /* … */ ],
}
```

No page-builder library, no drag-and-drop library, no CSS framework. The drag engine,
the CSS inspector engine, the history stack and the renderer are all written here.

---

## Highlights

| | |
| --- | --- |
| 🎨 **100% CSS inspector** | Curated sections (Layout, Typography, Background, Border, Shadow, Position) **plus** a catalog-driven `All CSS properties` panel generated from **mdn-data** (~484 properties), with live validation through `CSS.supports` — zero runtime deps. |
| 🖱️ **Pointer drag engine** | Written from scratch: a 60fps floating ghost, `elementFromPoint` hit-testing, `before / after / inside` drop bands, edge autoscroll, **multi-drag** with a count badge, and touch support. No HTML5 DnD, no library. |
| ⌨️ **Pro editing** | Multi-select (⌘/⇧ click), **undo/redo** with coalesced steps and restored selection, ⌘D duplicate, ⌘G/⌘⇧G wrap/ungroup, ⌘C/⌘V, arrow-key tree navigation, and a **⌘K quick-add palette**. |
| 🚀 **Real publish loop** | Save keeps the draft, Publish mints a unique slug and takes the page live at `/p/<slug>` — server-rendered from the stored tree, Redis-cached, view-counted. Drafts and unknown slugs 404. |
| 🔐 **Auth + ownership** | Email/password via **Auth.js v5**, hashed with bcrypt. Every load/save/delete is owner-scoped; the public page needs no session. |
| 🛡️ **Hardened renderer** | `Page.nodes` is attacker-controlled stored JSON, so the published renderer pins element tags by `type` (never by `node.tag`), allow-lists iframe embed hosts, and blocks `javascript:`/`data:` media URLs. |
| 📊 **Analytics + Redis** | Views are buffered in Redis and flushed to Mongo with an atomic `GETDEL`, so the counter stays correct across multiple pods. |
| 🎭 **Theming** | Light/dark + swappable accent, driven entirely by CSS custom properties. |

---

## Screens

### Editor — canvas, layers, and the CSS inspector

Select any node on the canvas or in the Layers tree; the inspector drives that node's real
style object, and the canvas updates as you type.

![Editor](docs/screenshots/editor.png)

### The live `style{{}}` JSON

Every control writes to plain CSS-in-JS. Flip the inspector to the JSON view to see exactly
what the node holds — and copy it out.

![JSON style view](docs/screenshots/editor-json.png)

### Published page — `/p/<slug>`

Server-rendered from the stored node tree. Real content, real ad slot fill, no editor
chrome, no client JS shipped for the page itself.

![Published page](docs/screenshots/published.png)

### Dashboard

Your pages, with live/draft state, view counts and public URLs.

![Dashboard](docs/screenshots/dashboard.png)

### Analytics

Per-page views — including counts still pending in the Redis buffer.

![Analytics](docs/screenshots/analytics.png)

### Landing

![Landing](docs/screenshots/landing.png)

<details>
<summary><b>More screens</b> — sign in, domains, settings</summary>

<br>

**Sign in** — email/password today, Keycloak SSO is wired in the UI for later.

![Login](docs/screenshots/login.png)

**Domains** — every published page on its public URL; custom domains are the next step.

![Domains](docs/screenshots/domains.png)

**Settings**

![Settings](docs/screenshots/settings.png)

</details>

---

## The business model

Pages are free to build and free to host. Creators drop **ad slots** into a page; the
**platform** fills and monetizes them (page owners are not paid). That's what keeps the
product free — and why the ad slot is a first-class element type in the builder rather
than a script you paste in.

---

## Stack

- **Next.js 16** (App Router) · **React 19** · plain **JavaScript**
- **MongoDB** via **Mongoose 9** — pages and users
- **Auth.js v5** (`next-auth@beta`) — credentials provider, bcrypt hashes, route gating in `proxy.js`
- **Redis** (ioredis) — published-page read cache + buffered view counters
- **Hand-written CSS**, ported verbatim from the design handoff (`tokens.css` + `builder.css`).
  No Tailwind, no CSS Modules, no component library.

Server Components by default; only interactive surfaces are `"use client"`.

---

## Run it locally

> **Node 20+ required** (Next 16 won't run on Node 16).

```bash
git clone https://github.com/AmeerMH/linksx-studio.git
cd linksx-studio
npm install
```

Start the datastores:

```bash
docker run -d -p 27017:27017 --name linksx-mongo mongo:7
docker run -d -p 6379:6379 --name linksx-redis redis:7
```

Configure the environment:

```bash
cp .env.example .env.local
# then set AUTH_SECRET — openssl rand -base64 32
```

Seed sample pages + a demo user, and go:

```bash
npm run seed
npm run dev          # http://localhost:3000
```

Demo login: **amelia@ross.fm** / **linksx123**

The landing page renders without a database. `/dashboard` and `/editor` require sign-in.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build (good pre-push check) |
| `npm run seed` | Sample pages + demo user |
| `npm run gen:css` | Regenerate the CSS property catalog from mdn-data |

---

## Routes

| Route | Screen | Auth |
| --- | --- | --- |
| `/` | Landing | public |
| `/login` | Sign in / register | public |
| `/dashboard` | Your pages | required |
| `/editor` · `/editor?slug=<slug>` | The builder (blank / an existing page) | required, owner-scoped |
| `/analytics` · `/domains` · `/settings` | Workspace | required |
| `/p/<slug>` | The published page | public — live pages only, drafts 404 |

---

## Project map

```
src/
  auth.js  auth.config.js  proxy.js     Auth.js setup + route gating
  app/
    tokens.css  builder.css  themes.css  design tokens + ported CSS
    editor/     dashboard/    p/[slug]/   routes + server actions
    api/        auth · pages · register
  components/
    editor/                              the builder engine
      nodes.js         the JSON document model + pure tree helpers
      EditorScreen.js  useReducer state, history, commands, keyboard
      EditorParts.js   canvas, inspector, live JSON view
      dragEngine.js    pointer drag engine (ghost · multi-drag · autoscroll)
      cssControls.js   metadata-driven CSS engine (mdn-data catalog)
      QuickAdd.js      ⌘K command palette
    published/PageRenderer.js            hardened server renderer
    screens/                             landing, dashboard, analytics, …
  lib/       mongodb.js · pageStore.js (Redis) · viewCounter.js
  models/    Page.js · User.js
```

Each subsystem carries its own `CLAUDE.md` with the details.

---

## Roadmap

- Layers-panel drag reordering
- Inline text editing on the canvas
- Per-state (`hover` / `focus`) and responsive breakpoint styles
- Real custom domains
- Keycloak SSO
- A real ad network behind the ad slots

---

<div align="center">
<sub>Built with Next.js · MongoDB · Redis — and a lot of hand-written CSS.</sub>
</div>
