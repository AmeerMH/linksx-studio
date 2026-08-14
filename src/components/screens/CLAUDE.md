# src/components/screens/ — the product screens

One component per screen, mounted by the matching route in `src/app/`. The design is
the source of truth: **recreate it pixel-perfectly**; reuse the ported `bx-`/`cp-`
classes and tokens rather than inventing styles.

## The screens

- **`LandingScreen.js`** — marketing site (Server Component). Nav/CTAs are real `Link`s
  (`/login`, `/login?mode=register`, `/p/spring-launch`) and in-page anchors (`#features`,
  `#demo`, `#pricing`, `#top`); the nav hosts `ThemeSwitcher`. Section `id`s back the
  nav anchors. Uses `var(--gradient-brand*)`/`var(--accent-violet)` so it follows the theme.
- **`LoginScreen.js`** — sign-in / register (**client**). Submits via the server actions
  in `app/login/actions.js` (uncontrolled inputs + `name`s; `useFormStatus` for pending;
  reads `?error` / `?mode`). Keycloak SSO button is a placeholder.
- **`DashboardScreen.js`** — pages list (Server Component). Takes a `user` prop
  (`{ name, email }`) from the route's `auth()` and renders `SidebarUser`.
- **`SidebarUser.js`** — the sidebar account row + **sign-out** (a server-action `<form>`,
  the reliable Auth.js v5 logout).
- **The published page** (`/p/[slug]`) is no longer a screen here — it's rendered by
  **`src/components/published/PageRenderer.js`**, a pure Server Component that walks the
  page's stored JSON node tree (security-hardened: element tags pinned by `node.type`, iframe
  embeds allow-listed, media URLs scheme-checked) and fills creator ad slots. The old static
  `PublishedScreen.js` mockup was removed once the real renderer landed.

## Page content vs chrome

Screens use `bx-` classes for app/marketing chrome. The **rendered page content** (hero,
cards, ad slot, video) on the canvas/published page uses `cp-` classes (defined in
`builder.css`). The website-content areas are intentionally their own (often light) design
and use hardcoded colors — they do **not** flip with the global theme, which is correct.

## Server vs client

Default to Server Components. Only `LoginScreen` (form state) is a client component here;
`SidebarUser` is a Server Component using a server action. `DashboardScreen`/`Landing` are
server-rendered, as is the published page (`../published/PageRenderer.js`). The editor screen
lives in `../editor/`.
