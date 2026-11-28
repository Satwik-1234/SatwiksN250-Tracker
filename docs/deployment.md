# ☁️ Deployment

The app is built for **Vercel + a free Postgres**. API routes need a server, so a static host
(GitHub Pages and the like) cannot run it.

<img src="assets/divider.svg" width="100%" height="18" alt="">

## Vercel

1. Push the repo to GitHub.
2. **Add New → Project** in [Vercel](https://vercel.com/new) and import it. The framework is detected
   as Next.js; no build settings to change.
3. Add environment variables (see [configuration.md](configuration.md)). Minimum:
   `DATABASE_URL`, `OWNER_PIN`, `OWNER_SESSION_SECRET`.
4. Deploy.
5. Open the site, unlock owner mode, and the tables are created on first use. Or run
   `npm run db:init` locally against the same database beforehand.

> [!IMPORTANT]
> Use your provider's **pooled** connection string. Serverless functions open many short-lived
> connections; a direct connection can run out of slots.

## Crons

[`vercel.json`](../vercel.json) registers two jobs:

| Path | Schedule (UTC) | IST | Does |
| :-- | :-- | :-- | :-- |
| `/api/keepalive` | `0 3 * * *` | 08:30 | Keeps a free database from pausing |
| `/api/notify` | `30 3 * * *` | 09:00 | Push alerts for due upkeep and expiring papers |

Set `CRON_SECRET` and Vercel sends it automatically; anyone else calling these routes gets `401`.

## Keeping a free Supabase project awake

Free Supabase projects pause after a week without activity. Two independent pings prevent that:

1. The Vercel cron above.
2. [`.github/workflows/keepalive.yml`](../.github/workflows/keepalive.yml) — every 3 days it queries
   the Supabase REST API. Add repository secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY` to turn it on.
   Without them it skips and still passes.

## Turning features on

| Feature | Add |
| :-- | :-- |
| Invoice uploads | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| Photo scan | `GEMINI_API_KEY` |
| Push alerts | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (HTTPS required) |
| GitHub backup | `GITHUB_TOKEN`, optionally `GITHUB_REPO`, `GITHUB_BRANCH` |
| Google Sheet sync | Deploy the Apps Script from the in-app setup guide and paste its web-app URL |

Redeploy after changing environment variables — Vercel reads them at build and start.

## Backups and restore

- **GitHub:** each sync is one commit with `data/*.json`, `exports/*.csv` and a manifest of row
  counts. To roll back, check out an older commit and re-import the CSVs.
- **Google Sheet:** always the latest full state.
- **Database:** your provider's own backups (Supabase keeps daily backups on paid plans).

## Updating the phone app

The service worker fetches the app shell network-first, so after a deploy the installed PWA picks
up the new version the next time it is opened online. No reinstall needed.
