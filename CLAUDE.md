# CLAUDE.md

Guidance for Claude (and humans) working in this repo. This is the **root** guide.
The project is large, so each subsystem has its **own nested `CLAUDE.md`** — read
the one for the area you're touching (see *Subsystem guides* below).

## What this is

**linksx Studio** — a Figma-like, drag-and-drop **web page builder**. A user
composes a page visually; every element is a **JSON node** the app renders by
type (`section`, `div`, `h1/h2`, `p`, image/video via URL, button, icon). Each
node has a full **CSS control panel** (the inspector) plus a live `style{{}}`
JSON view. Finished pages publish to a hosted URL (`/p/[slug]`). The business
model is ads: creators place ad slots, the **platform** fills and monetizes them
(page owners are not paid) — that's what keeps the product free.

Origin: a Claude Design handoff (5 screens). The original requirements chat was
in Arabic; the user is the developer and communicates in Arabic + English.

## Stack

- **Next.js 16** (App Router) · **React 19** · **JavaScript** (not TypeScript)
- **MongoDB** via **Mongoose 9**; auth via **Auth.js v5** (`next-auth@beta`)
- Styling: the design's **hand-written CSS, ported verbatim** as global CSS
  (`src/app/tokens.css` + `builder.css`). **No Tailwind, no CSS Modules.**

These choices were decided with the user. Don't introduce TypeScript or a CSS
framework without asking.

## Running it

> ⚠️ The machine's default `node` is **v16** — too old for Next 16. Use Node 20:
> ```bash
> export PATH="$HOME/.nvm/versions/node/v20.19.4/bin:$PATH"
> ```

```bash
docker start linksx-mongo    # local MongoDB (first time: docker run -d -p 27017:27017 --name linksx-mongo mongo:7)
npm run dev                  # http://localhost:3000
npm run build                # production build (good pre-push check)
npm run seed                 # sample pages + demo user
```

`.env.local` needs `MONGODB_URI` and `AUTH_SECRET` (see `.env.example`; secret via
`openssl rand -base64 32`). Demo login after seeding: **amelia@ross.fm / linksx123**.
The landing page renders without a DB; `/dashboard` and `/editor` require sign-in.

## Conventions (project-wide)

- **Language:** JavaScript. **Imports:** `@/` alias → `src/`.
- **Components:** screens with no hooks are **Server Components**; anything
  interactive starts with `"use client"`.
- **CSS:** `bx-` prefix for builder/app chrome; `cp-` for page-content blocks
  rendered on the canvas/published page. Prefer existing tokens/classes over new
  CSS. Use `var(--gradient-brand)` / `var(--accent-violet)` rather than hardcoded
  `#8B5CF6`/`#EC4899` so new UI follows the active theme accent.
- **Icons:** `Icon.<name>` from `components/icons.js`.
- **Verify** observable changes in the browser (preview tools) before finishing.

## Project map

```
src/
  auth.js  auth.config.js  proxy.js   Auth.js setup + route gating  → see app guide
  app/                                routes, layout, CSS, api      → src/app/CLAUDE.md
  components/
    icons.js                          Lucide-style SVG icon set
    ThemeSwitcher.js                  light/dark + accent control
    editor/                           the builder engine            → src/components/editor/CLAUDE.md
    screens/                          the product screens           → src/components/screens/CLAUDE.md
  lib/mongodb.js                      cached Mongoose connection
  models/                             Page + User schemas           → src/models/CLAUDE.md
public/assets/                        linksx logo SVGs
scripts/seed.mjs                      seeds sample pages + demo user
```

## Subsystem guides (nested CLAUDE.md)

- **`src/app/CLAUDE.md`** — routing, `layout.js`, the CSS/token architecture,
  **theming** (light/dark + accents), and **auth wiring** (server actions, proxy).
- **`src/components/editor/CLAUDE.md`** — the builder engine: the JSON node tree,
  the renderer, the editable inspector, and how to add an element type.
- **`src/components/screens/CLAUDE.md`** — the five product screens + how they map
  to routes and the pixel-fidelity rule.
- **`src/models/CLAUDE.md`** — the data layer: Mongoose connection, schemas, seed.

## Status / roadmap

Done: 5 screens pixel-perfect; editor is data-driven with live CSS editing,
add/delete, and **canvas drag-to-reorder** (move nodes, drop into containers, insert
between siblings); **email/password auth** (login, register, logout, protected routes);
landing page fully wired + **light/dark + accent theming**.

**The publish loop is complete and end-to-end verified** — this is the product's
core: a creator builds a page and it goes live for anyone to view.
- **Page-aware editor**: `/editor?slug=<slug>` loads that page's stored node tree (owner-only);
  `/editor` opens a blank page. The breadcrumb hosts an **editable title** + a draft/live
  pill. **Save** persists in place keeping the publish state; **Publish** makes it live and
  opens its public URL. A brand-new page mints a unique slug on first save (`editor/actions.js`
  → `publishPage` / `saveEdits`, both owner-scoped).
- **Public pages**: `/p/[slug]` renders the stored tree via `published/PageRenderer.js`
  (security-hardened), Redis-cached (`lib/pageStore.js`), view-counted (`lib/viewCounter.js`).
  Live pages are public to anyone (no auth); **drafts + unknown slugs 404**.
- **Dashboard** lists the owner's real pages; each card opens the editor, links to its live
  URL, and can be **deleted** (`dashboard/actions.js`, removes doc + invalidates cache).
- **New app pages**: `/analytics` (real per-page views, incl. Redis pending), `/settings`
  (editable display name), `/domains` (public URLs + custom-domain placeholder) — all share
  `DashSidebar` and are auth-gated by `proxy.js`.
- **Resilience**: `lib/mongodb.js` now self-heals from a transient Mongo outage (never caches
  a failed/rejected connection; reconnects on a dropped pool).

Next: Layers-panel drag reordering + touch/autoscroll for the canvas DnD, Keycloak SSO,
the theme switcher in the app chrome (dashboard/editor) not just the landing nav, **real**
custom domains, and per-state (hover/focus) + responsive CSS.

## Memory

Durable project facts live in Claude's memory dir for this project
(`ui-builder-project`, `node-version`). Update them when decisions change.
