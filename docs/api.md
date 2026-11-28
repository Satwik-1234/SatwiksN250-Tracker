# 🔌 API reference

All routes live under [`src/app/api`](../src/app/api), return JSON and run with
`dynamic = 'force-dynamic'` (never cached).

<img src="assets/divider.svg" width="100%" height="18" alt="">

## Auth in one minute

- 🌐 **Public** — anyone can call it.
- 🔒 **Owner** — send `Authorization: Bearer <token>`, where the token comes from
  `POST /api/auth/owner`. Without a valid token the route answers `401`.
- ⏰ **Cron** — if `CRON_SECRET` is set, send `Authorization: Bearer <CRON_SECRET>`.

```bash
# get a token
curl -X POST https://your-app.vercel.app/api/auth/owner \
  -H 'Content-Type: application/json' -d '{"pin":"YOUR_PIN"}'
# → { "success": true, "token": "v1.<iat>.<exp>.<sig>", ... }

# use it
curl -X DELETE 'https://your-app.vercel.app/api/fuel-logs?id=<uuid>' \
  -H 'Authorization: Bearer v1.…'
```

Details in [security.md](security.md).

## Routes

### Owner session

| Method | Path | Auth | Does |
| :-- | :-- | :-: | :-- |
| `POST` | `/api/auth/owner` | 🌐 | Body `{ pin }` or `{ password }`. Returns a signed token. 5 failures per address (40 overall) in 15 min → locked for 15 min. |
| `GET` | `/api/auth/owner` | 🔒 | Checks the token is still valid. |

### Logs

| Method | Path | Auth | Does |
| :-- | :-- | :-: | :-- |
| `GET` | `/api/fuel-logs` | 🌐 | All fuel logs |
| `POST` | `/api/fuel-logs` | 🔒 | Add a fill (JSON body) |
| `DELETE` | `/api/fuel-logs?id=` | 🔒 | Remove a fill |
| `GET` | `/api/trips` | 🌐 | All trips |
| `POST` · `PUT` | `/api/trips` | 🔒 | Add / update a trip (JSON body, `id` in body for PUT) |
| `DELETE` | `/api/trips?id=` | 🔒 | Remove a trip |
| `GET` | `/api/services` | 🌐 | All service logs |
| `POST` · `PUT` | `/api/services` | 🔒 | Add / update a service |
| `DELETE` | `/api/services?id=` | 🔒 | Remove a service |
| `GET` | `/api/accessories` | 🌐 | All gear |
| `POST` · `PUT` | `/api/accessories` | 🔒 | Add / update gear |
| `DELETE` | `/api/accessories?id=` | 🔒 | Remove gear |

### Private records

| Method | Path | Auth | Does |
| :-- | :-- | :-: | :-- |
| `GET` · `POST` · `PUT` | `/api/notes` | 🔒 | List / add / update notes |
| `DELETE` | `/api/notes?id=` | 🔒 | Remove a note |
| `GET` · `POST` · `PUT` | `/api/parts` | 🔒 | List / add / update parts |
| `DELETE` | `/api/parts?id=` | 🔒 | Remove a part |
| `GET` | `/api/documents` | 🔒 | List papers (metadata only) |
| `POST` | `/api/documents` | 🔒 | Upload a paper — `multipart/form-data`, up to 8 MB |
| `DELETE` | `/api/documents?id=` | 🔒 | Remove a paper |
| `GET` | `/api/documents/[id]` | 🔒 | Download a paper's file |

### Console

| Method | Path | Auth | Does |
| :-- | :-- | :-: | :-- |
| `GET` | `/api/care` | 🌐 | Lamp state and the last 300 history entries |
| `PUT` | `/api/care` | 🔒 | Save lamp state / mark done |

### Photo scan

| Method | Path | Auth | Does |
| :-- | :-- | :-: | :-- |
| `POST` | `/api/receipt` | 🔒 | `multipart/form-data` with `file` (JPEG/PNG/WebP ≤ 5 MB) and `kind` = `pump` or `odometer`. Returns `{ litres, amount, rate, density }` or `{ odometer }`; unreadable values are `null`. Needs `GEMINI_API_KEY`. |

### Push alerts

| Method | Path | Auth | Does |
| :-- | :-- | :-: | :-- |
| `POST` | `/api/push` | 🔒 | Save a browser push subscription |
| `DELETE` | `/api/push?endpoint=` | 🔒 | Remove a subscription |
| `GET` | `/api/notify` | ⏰ | Build alerts and push them (daily cron). Each alert repeats at most every 3 days. |
| `POST` | `/api/notify` | 🔒 | Send a test notification |

### Data & maintenance

| Method | Path | Auth | Does |
| :-- | :-- | :-: | :-- |
| `GET` | `/api/init-db` | 🌐 | Is the database connected, which tables exist |
| `POST` | `/api/init-db` | 🔒 | Create / migrate tables (idempotent) |
| `GET` | `/api/dedupe` | 🔒 | Count duplicate rows per table |
| `POST` | `/api/dedupe` | 🔒 | Delete duplicates, keeping the row that has an attachment |
| `GET` | `/api/sync/github` | 🌐 | Is GitHub backup configured, which repo and branch |
| `POST` | `/api/sync/github` | 🔒 | Commit `data/*.json` + `exports/*.csv` to the repo |
| `GET` | `/api/keepalive` | ⏰ | Tiny query that keeps a free database awake. Returns no table data. |

## Errors

Failures return a JSON body with `error` (or `message`) and a status code:

| Code | Means |
| :-- | :-- |
| `400` | Bad input (wrong file type, missing field) |
| `401` | Owner token missing, wrong or expired |
| `413` | File too large |
| `422` | Photo could not be read |
| `429` | Too many wrong PINs — try again later |
| `503` | Database not connected, or a feature's keys are missing |
