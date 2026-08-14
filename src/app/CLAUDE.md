# src/app/ — routing, layout, CSS, theming, auth wiring

App Router. Pages are Server Components unless they need hooks. See the root
`/CLAUDE.md` for project-wide conventions.

## Routes

| Route        | File                         | Renders            | Notes                                   |
| ------------ | ---------------------------- | ------------------ | --------------------------------------- |
| `/`          | `page.js`                    | `LandingScreen`    | public marketing; nav/CTAs are real links |
| `/login`     | `login/page.js`              | `LoginScreen`      | `auth()` → redirect to `/dashboard` if signed in |
| `/dashboard` | `dashboard/page.js`          | `DashboardScreen`  | `auth()` reads the session → passes `user`; protected |
| `/editor`    | `editor/page.js`             | `EditorScreen`     | protected                               |
| `/p/[slug]`  | `p/[slug]/page.js`           | `PageRenderer`     | **public** hosted page; renders the stored node tree (Redis-cached, counts views). Drafts/unknown slugs 404 |
| API          | `api/auth/[...nextauth]`, `api/register`, `api/pages` | route handlers (Node runtime) | |

Full-viewport surfaces wrap the screen in `.bx-route`; tall scrolling pages
(landing, published) use `.bx-route--scroll` (see `routes.css`).

## layout.js

Imports the global CSS **in cascade order**: `tokens.css` → `builder.css` →
`routes.css` → `editor.css` → `themes.css`. Injects a no-flash theme `<script>`
into `<head>` and sets `<html suppressHydrationWarning>` (the script mutates the
`<html>` class list before React hydrates).

## CSS architecture (all global, ported from the design)

- **`tokens.css`** — design tokens: `:root` (dark) + `.theme-light`, the modular
  type scale, spacing, the Google-Fonts `@import` (Space Grotesk / Inter / JetBrains
  Mono). Ported from `colors_and_type.css`.
- **`builder.css`** — every `bx-` (chrome/app) and `cp-` (page-content) style.
  Ported from `cascade.css`; the only edits are logo `url()`s → `/assets/…`. **Don't
  restructure this file** — add overrides in routes/editor/themes css instead.
- **`routes.css`** — `.bx-route` (100vh app surfaces), `.bx-route--scroll` (tall pages).
- **`editor.css`** — editor-only interaction styles (color picker, range overlay,
  editable padding, layer delete, drop hints).
- **`themes.css`** — accent palettes + light-mode fixes + the switcher styles.

## Theming

Light/dark + 4 accents (violet, ocean, emerald, sunset). State lives as classes on
`<html>`:

- `theme-light` → the light token set (from `tokens.css`).
- `accent-<name>` → overrides `--accent-violet`, `--accent-magenta`, `--gradient-brand*`
  (defined `:root.accent-*` in `themes.css`).

`ThemeSwitcher` (`src/components/ThemeSwitcher.js`, a client island, currently in the
landing nav) toggles the classes and persists `{mode, accent}` to `localStorage`
(`linksx-theme`). The `layout.js` script re-applies it before paint. **Theming is
global** — applies to every page once set. Gotcha already fixed: toggle mode and accent
**independently** (each writes only its own class + merges persistence) — don't re-apply
both from one handler or a stale closure wipes the other.

## Auth wiring (Auth.js v5)

Core files live at `src/` root: **`auth.js`** (full config: Credentials provider →
MongoDB + bcrypt; exports `{ handlers, auth, signIn, signOut }`), **`auth.config.js`**
(edge-safe base, shared with proxy — no mongoose), **`proxy.js`** (Next 16's
"middleware"; gates `/dashboard` + `/editor`, redirects to `/login?callbackUrl=…`).

Under `app/`:
- `api/auth/[...nextauth]/route.js` — exports the Auth.js handlers (Node runtime).
- `api/register/route.js` — create an account (also exposed as a server action).
- `login/actions.js` — **server actions** `signInAction` / `registerAction`. This is
  how the form signs in. **Do not** switch back to the client `signIn()` helper without
  adding a `SessionProvider` — it failed silently here without one.
- `login/page.js` / `dashboard/page.js` read the session with `await auth()`.

Read the session in a Server Component via `await auth()`. Logout is a server-action
form in `SidebarUser`. Keycloak SSO is a placeholder button — wire as an OAuth provider
later. Demo login: **amelia@ross.fm / linksx123**.
