# 🔐 Security

The model is simple: **the main logs are public to read, everything else is owner-only.**

<img src="assets/divider.svg" width="100%" height="18" alt="">

## Who can do what

| | Visitor | Owner |
| :-- | :-: | :-: |
| See fuel logs, trips, services, gear, console lamps | ✅ | ✅ |
| Add, edit or delete anything | ❌ | ✅ |
| See documents, parts, notes | ❌ | ✅ |
| Photo scan, push alerts, backups, dedupe | ❌ | ✅ |

The rule is enforced **on the server** by `requireOwner()` in every route that needs it — hiding a
button is never the only guard. See the auth column in [api.md](api.md).

## Owner sessions

```mermaid
sequenceDiagram
  participant D as Device
  participant A as /api/auth/owner
  participant R as Any owner route
  D->>A: POST { pin }
  A->>A: locked? (per address + global)
  A->>A: constant-time compare
  A-->>D: token v1.iat.exp.HMAC
  D->>R: Authorization: Bearer token
  R->>R: verify HMAC-SHA256 + expiry
  R-->>D: 200 / 401
```

- Tokens are `v1.<issued>.<expires>.<signature>`, signed with HMAC-SHA256
  ([`ownerSession.ts`](../src/lib/ownerSession.ts)). They last 7 days by default
  (`OWNER_SESSION_TTL_HOURS`).
- The signing key is `OWNER_SESSION_SECRET`. If that is unset, it is derived from `DATABASE_URL` —
  a long server-only secret — so it can never be brute-forced from a short PIN.
- Rotating the secret signs out every device.
- PIN and password are compared in constant time.
- When a token expires, [`ownerFetch`](../src/lib/ownerFetch.ts) signs in once more with the PIN the
  device remembers, then retries. A signed-in device can read the PIN back from
  `GET /api/auth/owner` for that purpose.

## Brute-force lock

A short PIN has few combinations, so [`loginGuard.ts`](../src/lib/loginGuard.ts) counts failures:

| Scope | Limit | Then |
| :-- | :-- | :-- |
| One address | 5 wrong in 15 min | locked 15 min |
| All addresses | 40 wrong in 15 min | locked 15 min |

Counts live in Postgres (`auth_attempts`) so the limit holds across serverless instances. If the
database is down it falls back to per-instance memory.

## Production defaults

- No built-in PIN in production: without `OWNER_PIN` / `OWNER_PASSWORD`, owner login is off.
- `GITHUB_TOKEN`, `VAPID_PRIVATE_KEY`, `GEMINI_API_KEY` and the database URL are only read on the
  server; none reach the browser.
- Cron routes check `CRON_SECRET` when it is set, and the keep-alive returns no table data.

## Private papers

Bike documents are stored as bytes inside Postgres and are only returned by owner routes.
They are **not** in the public Supabase Storage bucket. Uploaded HTML opens in a sandboxed frame with
no scripts and no access to the app's storage.

## Checklist for your own deploy

- [ ] Set a non-trivial `OWNER_PIN` (or use `OWNER_PASSWORD`).
- [ ] Set a long random `OWNER_SESSION_SECRET`.
- [ ] Set `CRON_SECRET`.
- [ ] Use a fine-grained GitHub token limited to this repo, *Contents* only.
- [ ] Never commit `.env.local`.
