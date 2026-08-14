# src/models/ + the data layer

Mongoose models. The connection helper lives at `src/lib/mongodb.js`.

## Connection — `src/lib/mongodb.js`

`connectDB()` caches the Mongoose connection on `global._mongoose` (dev re-runs modules
on every change; this avoids opening a new pool per hot reload). It throws if
`MONGODB_URI` is unset. Call `await connectDB()` at the top of any route handler / server
action that touches the DB.

## Models

- **`Page.js`** — a builder page: `slug` (unique, indexed), `title`, `status`
  (`draft|live`), `theme`, `accent[]`, **`nodes` (Mixed)** = the JSON element tree,
  `ads[]`, `ownerId`, `views`, timestamps. `nodes` is `Mixed` so the element schema can
  evolve freely (it mirrors the editor's node shape — see `components/editor/CLAUDE.md`).
- **`User.js`** — an account: `email` (unique, lowercased), `passwordHash` (bcrypt),
  `name`, timestamps. Used by Auth.js (`src/auth.js`) and `api/register`.

Each model guards against recompilation: `mongoose.models.X || mongoose.model("X", schema)`.

## Adding a model

1. Create `src/models/<Name>.js` with the `mongoose.models.X || …` guard.
2. `import` it where used after `await connectDB()`.
3. Mongoose connects lazily — nothing runs at build time.

## Seeding & graceful degradation

- `scripts/seed.mjs` (`npm run seed`) upserts the 5 sample pages + the demo user
  (amelia@ross.fm / linksx123). It loads `.env.local` itself (tiny parser, no dotenv).
- API routes that need the DB return **503 with a hint** when it's unavailable, so the
  public UI still renders without Mongo (see `app/api/pages/route.js`).
