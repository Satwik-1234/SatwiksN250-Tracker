# ⚙️ Configuration

All settings are environment variables. Locally they live in `.env.local` (copy
[`.env.local.example`](../.env.local.example)); on Vercel, under **Settings → Environment Variables**.

<img src="assets/divider.svg" width="100%" height="18" alt="">

Legend: ✅ required · ⭐ strongly recommended · blank = optional.

## Database

| Variable | | Notes |
| :-- | :-: | :-- |
| `DATABASE_URL` | ✅ | `postgresql://user:pass@host:5432/db?sslmode=require`. Pooled through `pg` with SSL. |
| `POSTGRES_URL` | | Used if `DATABASE_URL` is not set (Vercel Postgres names it this way). |

## Owner login

| Variable | | Notes |
| :-- | :-: | :-- |
| `OWNER_PIN` | ✅ | PIN that unlocks owner mode. Dev server falls back to `2500`; production has no fallback. |
| `OWNER_PASSWORD` | | A second way in. Dev fallback `n250owner`. |
| `OWNER_SESSION_SECRET` | ⭐ | HMAC-SHA256 key for owner sessions. If unset it is derived from `DATABASE_URL`, so it is never guessable from a short PIN — but a dedicated long random value is cleaner. Changing it signs every device out. |
| `OWNER_SESSION_TTL_HOURS` | | How long a session lasts. Default `168` (7 days), so the phone does not lose write access every day. |

See [security.md](security.md) for how sessions are checked.

## Supabase

| Variable | | Notes |
| :-- | :-: | :-- |
| `NEXT_PUBLIC_SUPABASE_URL` | | Project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | | Public anon key — used for invoice/photo uploads to Storage. |

Bike papers do **not** use Storage: they sit in Postgres and are only served to the owner.

## Photo scan

| Variable | | Notes |
| :-- | :-: | :-- |
| `GEMINI_API_KEY` | | Lets the fuel form read a photo of the pump display (litres, amount, rate, density) or of the odometer. Images up to 5 MB, JPEG/PNG/WebP. Retries across models when Gemini is busy. |

## GitHub backup

| Variable | | Notes |
| :-- | :-: | :-- |
| `GITHUB_TOKEN` | | Fine-grained PAT for this repo with **Contents: read and write**. Never sent to the browser. |
| `GITHUB_REPO` | | `owner/name`. Defaults to `Satwik-1234/SatwiksN250-Tracker`. |
| `GITHUB_BRANCH` | | Defaults to the repo's default branch. |

## Push alerts

| Variable | | Notes |
| :-- | :-: | :-- |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | | Public key (`VAPID_PUBLIC_KEY` also read on the server). |
| `VAPID_PRIVATE_KEY` | | Private key. |
| `VAPID_SUBJECT` | | `mailto:` address push services can contact. |

Generate a pair once:

```bash
npx web-push generate-vapid-keys
```

## Cron

| Variable | | Notes |
| :-- | :-: | :-- |
| `CRON_SECRET` | | When set, `/api/keepalive` and `GET /api/notify` require `Authorization: Bearer <secret>`. Vercel adds this header to its own cron calls automatically. |

## GitHub Actions secrets (not env vars)

The [keep-alive workflow](../.github/workflows/keepalive.yml) reads two repository secrets. Without
them it skips and still passes.

| Secret | Value |
| :-- | :-- |
| `SUPABASE_URL` | `https://xxxx.supabase.co` |
| `SUPABASE_ANON_KEY` | the project's anon key |
