<p align="center">
  <img src="docs/assets/hero.svg" alt="N250 Tracker: an animated Pulsar N250 style instrument cluster that pulls through the gears, with tachometer, shift light, LCD speed and gear" width="100%">
</p>

<p align="center">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-15171c?style=for-the-badge&logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-1f56d6?style=for-the-badge&logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-1f56d6?style=for-the-badge&logo=typescript&logoColor=white">
  <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind-v4-15171c?style=for-the-badge&logo=tailwindcss&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-Supabase%20%7C%20Neon-1f56d6?style=for-the-badge&logo=postgresql&logoColor=white">
  <img alt="Installable PWA" src="https://img.shields.io/badge/PWA-installable-15171c?style=for-the-badge&logo=pwa&logoColor=white">
  <img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-d4a942?style=for-the-badge">
</p>

<p align="center">
  <b>A personal logbook for one Bajaj Pulsar N250 — pearl white, blue decals, gold forks.</b><br>
  Every refill, every service, every ride and every paper, read like the bike's own instrument cluster.
</p>

<p align="center">
  <a href="#-features">Features</a> ·
  <a href="#-how-mileage-is-worked-out">Mileage maths</a> ·
  <a href="#-architecture">Architecture</a> ·
  <a href="#-quick-start">Quick start</a> ·
  <a href="#-configuration">Configuration</a> ·
  <a href="#-deploy">Deploy</a> ·
  <a href="docs/README.md">Full docs</a>
</p>

<img src="docs/assets/divider.svg" width="100%" height="18" alt="">

## 🏍️ What this is

**N250 Tracker** is a full-stack Next.js app that I use as the logbook for my own Pulsar N250
(delivered 24 May 2026, 14 L tank, 5-year / 75,000 km warranty). It is built around three ideas:

1. **The numbers must be right.** Mileage uses the full-tank-to-full-tank method, never the bike's
   own MID guess, and every km/L figure goes through one module ([`src/lib/metrics.ts`](src/lib/metrics.ts)).
2. **The bike tells you what it needs.** Seventeen care lamps — taken from the owner manual's
   maintenance chart — light up amber or red by distance or by days, and the phone gets a push alert.
3. **Anyone can look, only the owner can write.** The dashboard is public; every write needs a
   signed owner session.

<p align="center">
  <img src="docs/assets/telltales.svg" alt="Feature telltales: fuel, console, service, trips, analytics and papers lamps doing an ignition self-test" width="100%">
</p>

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

### ⛽ Fuel
- Full-tank and partial fills, brand, station, fuel-gauge bars
- True **km/L**, **₹/km** and distance since last fill, worked out per segment
- **Photo scan:** snap the pump display or the odometer and Gemini fills the form
- Fuel-range and next-fill estimates on the home screen

</td>
<td width="50%" valign="top">

### 🟠 Console
- 17 care lamps: engine oil, chain lube, tyre pressure, brake fluid, fork oil…
- Each lamp runs on **km or days**, straight from the owner manual's chart
- Logging a service renews the lamps that service covered
- Pre-ride check, warranty guardian and vehicle readiness cards

</td>
</tr>
<tr>
<td valign="top">

### 🔧 Service & expenses
- Periodic services, repairs and invoices (PDF, HTML or image)
- The manual's checklist for each service, in plain words
- Monthly spend, receipts and cost-of-ownership

</td>
<td valign="top">

### 🧭 Trips
- From → To, departure and arrival, start and end odometer
- **Cluster MID vs actual economy** — see how far off the meter is
- Ticket-style trip cards and Google Maps directions

</td>
</tr>
<tr>
<td valign="top">

### 📈 Analytics
- Economy trend, monthly spend, brand comparison, records and trophies
- Mileage insights that point at upkeep that hurts km/L
- Shareable ride poster

</td>
<td valign="top">

### 📄 Papers, parts & notes
- RC, insurance, PUC and licence stored in Postgres, served only to the owner
- **Expiry alerts** 30 days ahead
- Parts with fitted-at odometer and expected life; breakdown and ride notes

</td>
</tr>
<tr>
<td valign="top">

### 📱 Installable PWA
- Add to home screen on Android and iOS
- Opens offline with the last known data; the API is never cached
- **Web Push** alerts for due service and expiring papers

</td>
<td valign="top">

### 🔐 Backups everywhere
- One-tap commit of every log to this repo as JSON + CSV
- Full-state push to a Google Sheet
- CSV exports and a duplicate cleaner

</td>
</tr>
</table>

<img src="docs/assets/divider.svg" width="100%" height="18" alt="">

## 🧮 How mileage is worked out

<p align="center">
  <img src="docs/assets/mileage.svg" alt="Full tank to full tank: 420 km divided by 11.0 litres gives 38.2 km/L" width="100%">
</p>

A segment opens at a full tank and closes at the next full tank. Every litre added in between —
partial fills included — is counted, and the distance is the odometer difference between the two
full fills. The overall average is fuel-weighted (Σ km ÷ Σ L), and a single tank outside
15–50 km/L is flagged *suspect* and kept out of best/worst records. The open stretch since the last
full tank is estimated by fusing the cluster's fuel bars with your history, with an honest error bar.

| Rating | km/L |
| :-- | :-- |
| 🟢 Excellent | ≥ 40 |
| 🔵 Good | 35 – 40 |
| 🟡 Average | 25 – 35 |
| 🔴 Poor | < 25 |

More in [docs/fuel-and-mileage.md](docs/fuel-and-mileage.md).

<img src="docs/assets/divider.svg" width="100%" height="18" alt="">

## 🏗️ Architecture

<p align="center">
  <img src="docs/assets/architecture.svg" alt="Architecture: phone and browser to Next.js, API routes to PostgreSQL, Gemini, GitHub, Google Sheets and Web Push, with Vercel Cron driving keepalive and notify" width="100%">
</p>

| Layer | What it uses |
| :-- | :-- |
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 |
| Styling | Tailwind CSS v4 with "Pearl Day" design tokens (decal blue, silver, graphite; red only for warnings) |
| Charts | Recharts, MUI X Charts, Plotly |
| Database | PostgreSQL through `pg` with pooling and SSL — Supabase, Neon or CockroachDB |
| Files | Bike papers as `BYTEA` in Postgres; service invoices in Supabase Storage |
| AI | Gemini Flash for reading pump displays and odometers |
| Jobs | Vercel Cron (`/api/keepalive`, `/api/notify`) + a GitHub Actions keep-alive |
| Hosting | Vercel |

Deep dive: [docs/architecture.md](docs/architecture.md).

<img src="docs/assets/divider.svg" width="100%" height="18" alt="">

## 🚀 Quick start

```bash
git clone https://github.com/Satwik-1234/SatwiksN250-Tracker.git
cd SatwiksN250-Tracker
npm install
cp .env.local.example .env.local   # then fill in DATABASE_URL at least
npm run db:init                    # creates every table (safe to re-run)
npm run dev                        # http://localhost:3000
```

> [!TIP]
> On a local dev server the owner PIN falls back to `2500` when `OWNER_PIN` is not set.
> In production there is no fallback — owner login stays off until you set it.

Step-by-step guide: [docs/getting-started.md](docs/getting-started.md).

## ⚙️ Configuration

| Variable | Needed | What it does |
| :-- | :-: | :-- |
| `DATABASE_URL` | ✅ | Postgres connection string (`?sslmode=require`). `POSTGRES_URL` also works. |
| `OWNER_PIN` | ✅ | PIN that unlocks owner mode. |
| `OWNER_PASSWORD` | | Optional password that also unlocks owner mode. |
| `OWNER_SESSION_SECRET` | ⭐ | Signs owner sessions. Derived from `DATABASE_URL` if unset; set a long random value. |
| `OWNER_SESSION_TTL_HOURS` | | Session length. Default `168` (7 days). |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | | Supabase client and invoice storage. |
| `GEMINI_API_KEY` | | Turns on photo scan of pump displays and odometers. |
| `GITHUB_TOKEN` / `GITHUB_REPO` / `GITHUB_BRANCH` | | Commits logs to the repo (fine-grained PAT, *Contents: read & write*). |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | | Web Push. Generate with `npx web-push generate-vapid-keys`. |
| `CRON_SECRET` | | If set, cron routes require `Authorization: Bearer <secret>` (Vercel sends it). |

Full reference: [docs/configuration.md](docs/configuration.md).

## ☁️ Deploy

1. Import the repo in [Vercel](https://vercel.com/new).
2. Add the environment variables above.
3. Deploy. [`vercel.json`](vercel.json) registers two daily crons: the database keep-alive at
   03:00 UTC and the alert sender at 03:30 UTC.
4. Open the site once as owner — missing tables are created on first use.

Details, free-tier tips and the GitHub Actions keep-alive: [docs/deployment.md](docs/deployment.md).

## 🗂️ Project layout

```text
src/
├─ app/
│  ├─ api/            # 17 route handlers — fuel-logs, trips, services, care, documents, notify…
│  ├─ layout.tsx      # fonts, theme, service-worker registration
│  └─ page.tsx        # single-page shell that switches between views
├─ components/
│  ├─ views/          # Home, Console, Fuel, Trips, Service, Analytics, Documents, Parts, Notes…
│  ├─ cards/          # dashboard cards (fuel range, care, journey, warranty, trophies…)
│  ├─ ui/             # cluster gauge, telltales, digital meter, fuel gauge
│  └─ modals/         # quick log, add service, owner unlock, document viewer
├─ lib/               # pure logic: metrics, care, maintenance chart, alerts, owner session
├─ services/          # client wrappers for the API, Sheets, GitHub sync, Supabase
└─ types/
data/ · exports/      # JSON + CSV snapshots committed by the GitHub sync
schema.sql            # generated copy of src/lib/dbSchema.ts for the SQL editor
```

## 📚 Documentation

| Guide | Covers |
| :-- | :-- |
| [Getting started](docs/getting-started.md) | Local setup, database, first owner login |
| [Configuration](docs/configuration.md) | Every environment variable |
| [Features tour](docs/features.md) | Each screen and what it does |
| [Fuel & mileage](docs/fuel-and-mileage.md) | The maths behind km/L, ₹/km and range |
| [Console & care lamps](docs/console-and-care.md) | The 17 lamps, intervals and the manual chart |
| [Architecture](docs/architecture.md) | Data flow, offline cache, sync, push |
| [API reference](docs/api.md) | Every route, method and auth rule |
| [Data model](docs/data-model.md) | Tables and columns |
| [Security](docs/security.md) | Owner sessions, brute-force lock, private papers |
| [Deployment](docs/deployment.md) | Vercel, crons, keep-alive, backups |

## 📄 Licence

MIT — see [LICENSE](LICENSE).

<p align="center"><sub>Built for one bike. Ride safe. 🏍️💙</sub></p>
