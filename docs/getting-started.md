# 🏁 Getting started

From a fresh clone to a running dashboard with owner mode unlocked.

<img src="assets/divider.svg" width="100%" height="18" alt="">

## What you need

| Tool | Version | Why |
| :-- | :-- | :-- |
| Node.js | 20 or newer | Next.js 16 needs it |
| npm | comes with Node | installs dependencies |
| A PostgreSQL database | any recent | where every log lives — [Supabase](https://supabase.com), [Neon](https://neon.tech) and CockroachDB free tiers all work |

You do **not** need Supabase Storage, Gemini, GitHub or Web Push to start. Each one switches on
when you add its keys.

## 1 · Clone and install

```bash
git clone https://github.com/Satwik-1234/SatwiksN250-Tracker.git
cd SatwiksN250-Tracker
npm install
```

## 2 · Point it at a database

```bash
cp .env.local.example .env.local
```

Open `.env.local` and set at least:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/postgres?sslmode=require"
OWNER_PIN="pick-a-pin"
```

> [!NOTE]
> On Supabase, copy the connection string from **Project settings → Database**. Use the
> *pooler* string if you deploy to Vercel — serverless functions open many short connections.

Every other variable is described in [configuration.md](configuration.md).

## 3 · Create the tables

Pick one:

```bash
npm run db:init
```

…or paste [`schema.sql`](../schema.sql) into the Supabase SQL editor. Both are idempotent, so
running them again is safe. The extra tables (care, documents, notes, parts, push) are also created
automatically the first time a route needs them.

## 4 · Run it

```bash
npm run dev
```

Open <http://localhost:3000>. The dashboard is readable by anyone; to add or edit anything, tap the
lock and enter your PIN.

> [!TIP]
> With no `OWNER_PIN` set, a **local dev server** accepts `2500` (and the password `n250owner`).
> A production build has no fallback, so owner login stays off until you set one.

## 5 · Install it on your phone (optional)

Deploy it (see [deployment.md](deployment.md)), open the site on your phone and choose
**Add to Home screen**. It opens full-screen, works offline with the last data it saw, and can send
push alerts once you switch them on from the **Console**.

## Scripts

| Command | Does |
| :-- | :-- |
| `npm run dev` | Dev server with Turbopack on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run db:init` | Apply the schema to `DATABASE_URL` (reads `.env.local`) |

## Something not working?

| Symptom | Likely cause |
| :-- | :-- |
| Dashboard shows sample data | The app cannot reach the database — check `DATABASE_URL` and `?sslmode=require` |
| "Owner login is not set up on the server" | `OWNER_PIN` is missing in a production build |
| "Too many attempts" | Five wrong PINs from one address lock it for 15 minutes |
| Photo scan says it is not set up | Add `GEMINI_API_KEY` |
| Push toggle does nothing | VAPID keys are missing, or the site is not on HTTPS |
