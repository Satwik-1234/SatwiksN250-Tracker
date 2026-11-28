# 🏗️ Architecture

<p align="center">
  <img src="assets/architecture.svg" alt="Animated architecture diagram" width="100%">
</p>

## In one paragraph

A single Next.js 16 App Router page ([`src/app/page.tsx`](../src/app/page.tsx)) holds the app state
and switches between twelve views. It talks to route handlers under `src/app/api/*`, which read and
write PostgreSQL through a pooled `pg` client. Anyone can read the main logs; every write needs a
signed owner token. A service worker makes the installed PWA open offline. Vercel Cron keeps the
free database awake and sends daily push alerts. Backups go to this GitHub repo and a Google Sheet.

<img src="assets/divider.svg" width="100%" height="18" alt="">

## Layers

```mermaid
flowchart TB
  subgraph Client["Browser / installed PWA"]
    V[views/ · cards/ · ui/] --> P[page.tsx state]
    P --> S[services/*<br/>backendService · ownerFetch]
    P --> LS[(localStorage cache)]
    SW[sw.js] -. shell cache .- V
  end
  subgraph Server["Next.js route handlers"]
    A[/api/* routes/] --> G[requireOwner]
    A --> L[lib/*<br/>metrics · care · alerts]
    A --> DB[lib/db.ts pool]
  end
  S -->|fetch + Bearer token| A
  DB --> PG[(PostgreSQL)]
  A --> GM[Gemini]
  A --> GH[GitHub Git Data API]
  A --> WP[Web Push]
  P -->|Apps Script POST| GS[Google Sheet]
  CR[Vercel Cron] --> A
```

| Folder | Rule |
| :-- | :-- |
| [`src/lib`](../src/lib) | Pure logic and server helpers. No React state. The single source of truth for maths (`metrics.ts`), care (`care.ts`), constants (`bikeConstants.ts`). |
| [`src/services`](../src/services) | Client-side wrappers around the API and third parties. |
| [`src/components/views`](../src/components/views) | One file per tab. |
| [`src/components/cards`](../src/components/cards) | Dashboard cards. |
| [`src/components/ui`](../src/components/ui) | Cluster-style building blocks: gauges, telltales, digital meter. |
| [`src/app/api`](../src/app/api) | Route handlers. All `force-dynamic`, nothing cached. |

## Reading and writing

```mermaid
sequenceDiagram
  participant U as Phone
  participant API as /api/fuel-logs
  participant DB as PostgreSQL
  U->>API: GET (public)
  API->>DB: SELECT … ORDER BY date
  DB-->>API: rows
  API-->>U: JSON
  U->>API: POST + Authorization: Bearer v1.iat.exp.sig
  API->>API: requireOwner() verifies HMAC + expiry
  API->>DB: INSERT
  API-->>U: 201
  Note over U: debounced: Sheets push (3 s) and GitHub commit
```

If the server says the session expired, [`ownerFetch`](../src/lib/ownerFetch.ts) signs in once more
with the PIN this device remembers and retries, so the owner is not asked twice.

## Offline

[`public/sw.js`](../public/sw.js):

- The app shell (HTML and JS chunks) is fetched **network first**, so a new deploy reaches the phone
  the next time it opens; the cached copy is used only when offline.
- `/api/*` is **never cached** — reads and writes always hit the server.
- `localStorage` keeps the last data seen so the app opens with something on screen. It is a cache,
  never the source of truth, and writes to it never throw.

## Database connections

[`src/lib/db.ts`](../src/lib/db.ts) keeps one `pg` Pool on `globalThis`, so serverless instances
reuse connections instead of exhausting the database. SSL is on.

Core tables come from `/api/init-db` (or `npm run db:init`). Newer tables — care, documents, notes,
parts, push, alerts, login attempts — are created on first use by
[`ensureExtraTables`](../src/lib/dbSchema.ts) with `IF NOT EXISTS`, so no manual migration is needed.
[`schema.sql`](../schema.sql) is a generated copy for the SQL editor.

## Backups

| Where | How | When |
| :-- | :-- | :-- |
| GitHub repo | `POST /api/sync/github` reads the database and writes `data/*.json`, `exports/*.csv` and `data/sync-manifest.json` (row counts) in **one atomic commit** via the Git Data API (blobs → tree → commit → ref). The token never reaches the browser. | Debounced after each change, or by hand |
| Google Sheet | The browser posts the full state to an Apps Script, which clears and rewrites each tab. | 3 s after each change, or by hand |
| CSV | Built in the browser by [`csv.ts`](../src/lib/csv.ts) (RFC 4180 quoting). | On demand |

## Scheduled jobs

| Job | Schedule | Does |
| :-- | :-- | :-- |
| `/api/keepalive` | 03:00 UTC daily (Vercel) | A tiny query so a free Supabase project is never paused |
| `/api/notify` | 03:30 UTC daily (Vercel) | Sends push alerts for due upkeep and expiring papers |
| [`keepalive.yml`](../.github/workflows/keepalive.yml) | every 3 days (GitHub Actions) | A second, independent ping to Supabase REST |

## Design system

"Pearl Day" tokens in [`globals.css`](../src/app/globals.css) follow the bike: pearl white and
silver neutrals, graphite and black, **decal blue** `#1f56d6` as the accent, fork gold `#d4a942` as a
rare highlight, and red `#e5332a` only for warnings. Dark theme swaps to `#0c0e12` with a brighter
blue `#3d7dff`. Type is Barlow / Barlow Condensed with JetBrains Mono for numbers.
