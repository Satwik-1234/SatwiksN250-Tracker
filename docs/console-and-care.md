# 🟠 Console & care lamps

The Console is a wall of warning lamps, drawn after the N250's real cluster glyphs. Each lamp is a
piece of upkeep that runs on a clock — kilometres or days — and changes colour as it gets close.

<img src="assets/divider.svg" width="100%" height="18" alt="">

## Lamp colours

Each lamp shows how far through its interval it is:

| Progress | Severity | Lamp |
| :-- | :-- | :-- |
| below 55 % | good | 🟢 |
| 55 – 79 % | fair | 🟢 dim |
| 80 – 99 % | warn | 🟡 due soon |
| 100 % or past | overdue | 🔴 |

Red is used **only** for overdue — never as decoration.

## The 17 lamps

Defined in [`src/lib/care.ts`](../src/lib/care.ts). The details are taken from the owner manual.

| Group | Lamp | Every | What to do |
| :-- | :-- | :-- | :-- |
| Engine | Periodic service | manual schedule | Follows the service chart (750 km, then every ~5,000 km) — not a reset clock |
| Engine | Engine oil | 10,000 km | Oil + filter, DTS-i 10000 20W50, 1,300 ml; top up every 5,000 km |
| Engine | Spark plug | 10,000 km | Clean, gap 0.8–0.9 mm; replace at 30,000 km |
| Engine | Air filter | 20,000 km | Replace the viscous element and O-ring |
| Engine | Throttle body | 5,000 km | Clean with throttle-body cleaner |
| Engine | Battery | 5,000 km | Load test, clean terminals, petroleum jelly |
| Brakes & tyres | Front brake pads | 5,000 km | Check wear; replace at 15,000 km |
| Brakes & tyres | Rear brake pads | 5,000 km | Check wear; replace at 15,000 km |
| Brakes & tyres | Brake fluid | 30,000 km | DOT 4; replace fluid and seals |
| Brakes & tyres | Tyre pressure | 14 days | Front 25 psi · rear 28 psi solo, 32 psi with pillion |
| Brakes & tyres | Alignment & balance | 10,000 km | Wheel alignment and balancing |
| Drive & suspension | Chain lube | 500 km | Clean and lube (more often in the monsoon) |
| Drive & suspension | Chain slack | 1,000 km | Keep 20–30 mm |
| Drive & suspension | Clutch free play | 5,000 km | Lever play 2–3 mm; throttle play 2–3 mm |
| Drive & suspension | Front fork oil | 30,000 km | Oil with oil seal and dust seal, as a pair |
| Upkeep | Routine check-up | 90 days | Lights, switches, horn, brakes, fasteners |
| Upkeep | Wash and clean-up | 10 days | Caustic-free detergent; keep water off tank, silencer, electricals |

## How a lamp is reset

```mermaid
flowchart TD
  S[You log a periodic service] --> C{Manual chart:<br/>what does this<br/>service renew?}
  C -->|1st service replaces oil| O[Engine oil lamp restarts]
  C -->|2nd service only tops up| K[Engine oil lamp keeps counting]
  M[You tap 'Mark done' on a lamp] --> R[That lamp restarts]
  D[No record yet] --> N[Counted from delivery: 24 May 2026]
```

- **Mark done** on any lamp restarts its clock at today's date and odometer. The history is kept
  in `care_history`.
- **Logged services** renew lamps automatically. The manual's maintenance chart
  ([`manualChartData.ts`](../src/lib/manualChartData.ts), generated from pages 41–47) says which
  items each service covers and with which code — C check, CL clean, R replace, A adjust,
  T tighten, L lubricate. Only the right code restarts a lamp (for example, oil needs an **R**).
- **Set last done** lets you backfill work done before the app tracked it.
- Anything no record has renewed yet counts from the delivery date.

## Service schedule

The periodic-service lamp follows [`maintenance.ts`](../src/lib/maintenance.ts): 1st free service at
500–750 km, then roughly every 5,000 km up to the 16th at 75,000 km (warranty end), with a
120-day limit between services. Each service page shows the manual's checklist in words via
[`manualChecklist.ts`](../src/lib/manualChecklist.ts).

## Push alerts

Once a day (03:30 UTC) Vercel Cron calls `/api/notify`. It builds the list in
[`alerts.ts`](../src/lib/alerts.ts) — lamps that are due or overdue, and papers expired or expiring
within 30 days — and sends a Web Push to every subscribed device. The same alert is not repeated for
3 days (`alert_log`).
