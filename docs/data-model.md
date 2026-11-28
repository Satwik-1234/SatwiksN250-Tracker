# 🗄️ Data model

PostgreSQL. The source of truth for the schema is [`src/lib/dbSchema.ts`](../src/lib/dbSchema.ts)
plus `/api/init-db`; [`schema.sql`](../schema.sql) is a generated copy. Every statement is
idempotent (`IF NOT EXISTS`), so re-running is safe.

<img src="assets/divider.svg" width="100%" height="18" alt="">

```mermaid
erDiagram
  fuel_logs {
    uuid id PK
    timestamptz date
    numeric odometer
    numeric fuel_amount
    numeric total_cost
    numeric price_per_litre
    boolean is_full_tank
    varchar brand
    smallint fuel_bars
  }
  trips {
    uuid id PK
    varchar name
    varchar from_location
    varchar to_location
    numeric start_odometer
    numeric end_odometer
    numeric avg_fuel_economy
    numeric calculated_fuel_economy
  }
  service_logs {
    uuid id PK
    timestamptz date
    numeric odometer
    varchar service_type
    numeric total_cost
    text document_url
  }
  accessories_gear {
    uuid id PK
    timestamptz date_purchased
    varchar item_name
    varchar category
    numeric cost
    text photo_url
  }
  care_state {
    varchar task_id PK
    date last_done_date
    numeric last_done_odometer
  }
  care_history {
    bigserial id PK
    varchar task_id
    date done_date
    numeric odometer
  }
  care_state ||--o{ care_history : "task_id"
  bike_documents {
    varchar id PK
    varchar title
    varchar category
    bytea content
    date expiry_date
  }
  bike_parts {
    varchar id PK
    varchar name
    date installed_date
    numeric installed_odometer
    numeric life_km
    date removed_date
  }
  bike_notes {
    varchar id PK
    varchar title
    varchar category
    date note_date
    smallint rating
  }
```

## Logs

| Table | Holds | Notes |
| :-- | :-- | :-- |
| `fuel_logs` | Every refill | `is_full_tank` drives the mileage maths. `fuel_bars` (0–8) is what the cluster showed after filling. `distance_calculated`, `mileage_calculated`, `cost_per_km_calculated` are stored snapshots; the app recomputes from raw values. `trip_type` defaults to `Commute`. |
| `trips` | Rides and tours | `avg_fuel_economy` is what the cluster MID said; `calculated_fuel_economy` is the real figure. Dates and times are stored separately (`DATE` + `TIME`). |
| `service_logs` | Services, repairs, washes | `document_url` points at the invoice in Supabase Storage. |
| `accessories_gear` | Gear and upgrades | `photo_url` optional. |

## Console

| Table | Holds |
| :-- | :-- |
| `care_state` | One row per lamp: when and at what odometer it was last done. |
| `care_history` | Every "mark done", newest first. |

Lamp definitions (labels, intervals, icons) live in code, not the database, so they can be tuned
without a migration.

## Private records

| Table | Holds | Notes |
| :-- | :-- | :-- |
| `bike_documents` | RC, insurance, PUC… | File bytes in `content` (`BYTEA`), with `mime_type`, `size_bytes`, `expiry_date`. Served only through owner routes, never from a public bucket. |
| `bike_parts` | Fitted parts | `life_km` + `installed_odometer` give the wear bar; `removed_*` closes it. |
| `bike_notes` | Notes | `category`, optional `odometer`, `rating`, `cost`. |

## System

| Table | Holds |
| :-- | :-- |
| `app_settings` | Key → JSONB settings. |
| `push_subscriptions` | Browser push endpoints (`endpoint`, `p256dh`, `auth`). |
| `alert_log` | When each alert was last sent, so it repeats at most every 3 days. |
| `auth_attempts` | Failed PIN attempts per address, the window start and lock time. |

## Files in the repo

The GitHub backup writes snapshots you can read without a database:

| Path | Format |
| :-- | :-- |
| `data/fuel-logs.json`, `trips.json`, `service-logs.json`, `accessories.json`, `chain-lube.json` | JSON |
| `exports/fuel-logs.csv`, `trips.csv`, `service-logs.csv`, `accessories.csv` | CSV (RFC 4180) |
| `data/sync-manifest.json` | Row counts per table, to cross-check a backup |
