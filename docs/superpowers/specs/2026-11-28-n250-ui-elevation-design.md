# N250 Tracker: UI elevation, photo ride log, smart reminders

Date: 2026-11-28. Status: approved in conversation (colour, console, home mockups). This doc is awaiting final approval.

## Intent and the why

The app tracks the owner's Bajaj Pulsar N250 (2024, Pearl Metallic White with **blue** decals). Three problems:

1. **It doesn't look like their bike.** The app's accent is Pulsar-logo red. The bike is pearl white, decal blue, silver/graphite and black, with gold USD forks. In the owner's words: "my bike theme is white blue but the app theme is white red". Fonts and panels also feel inconsistent, "like a noob developer".
2. **The console icons don't resemble the real instrument cluster.** They are generic line icons, not cluster telltales.
3. **Logging a trip is tedious and boring** (about 12 form fields), so the owner doesn't do it. They open the app rarely. When they do, it's mainly to **check mileage and compare it with the previous reading**. Reminders exist in code, but km-based ones never fire because the odometer only moves when the owner logs something.

Success: the app looks like the owner's bike, a ride takes one photo to log, and the owner gets nudged about tyre pressure and chain lube without having to open the app.

## Goals

- Re-skin the whole app to the **Pearl Day** direction (mockup A): pearl white canvas, graphite instrument hero, decal blue accent.
- Replace care icons with **ISO-style telltale glyphs** that match how a real cluster draws them.
- **Console page**: a Reverse-LCD list of care items.
- **Home**: telltale strip with a tap-to-open LCD popup, plus the new sections below.
- **Photo ride log**: one photo of the cluster on its Trip A screen logs a ride.
- **Smart reminders**: km-based care items keep progressing between logs, estimated from riding history.

## Non-goals

- GPS or background auto trip recording. The app is a PWA, and background GPS is unreliable there, especially on iOS.
- Multi-vehicle support, accounts, or social features.
- Native widgets. A PWA can't provide them.
- Reworking the data model beyond what the ride log and reminders need.

## Anti-goals (would fail even if it "works")

- Looking like a generic SaaS or dashboard kit: white cards, a blue button, Inter.
- Red used as decoration. Red is only for genuine warnings (overdue items, low fuel).
- Making the owner wait on a spinner after taking a photo.
- More typing to log a ride than today.

## Constraints

- Stack: Next.js 16, React 19, Tailwind v4, Postgres (`pg`), Supabase, web-push, recharts. Fonts: Barlow, Barlow Condensed, JetBrains Mono (keep them).
- The photo scan already exists: `src/app/api/receipt/route.ts` uses Gemini (`GEMINI_API_KEY`) with `pump` and `odometer` prompts. `src/services/receiptService.ts` compresses images to 1600px before upload.
- Care definitions and intervals live in `src/lib/care.ts`. Push alerts run via the daily cron at `src/app/api/notify/route.ts`, built from `src/lib/alerts.ts`, and need VAPID keys.
- **The N250 cluster shows only one of ODO / Trip A / Trip B at a time.** The owner resets Trip A before each ride.
- Trips table: `start_odometer`, `end_odometer`, `distance_covered`, `avg_fuel_economy` (MID reading), `trip_type`, `from_location`, `to_location`, `notes`.
- There is a dark theme (currently follows the device). It becomes opt-in via the toggle and must keep working.

## Approaches considered

**Colour direction** (shown as phone mockups):
- A · Pearl Day: pearl canvas, graphite hero, blue accent. **Picked.** Closest to the bike (white body around a black console) and easy on the eyes daily.
- B · Night Ride: all dark with a blue glow. Rejected as the main theme because pearl barely shows. It becomes the basis for the dark theme.
- C · Livery: blue/silver tank stripes across a white hero. Too loud as a base. A restrained version of its stripe motif is borrowed for the hero.

**Console layout:**
- A · LED telltale grid
- B · Reverse LCD list with segment bars and "km left"
- C · Telltale strip plus an LCD detail panel

Owner's call: **B on the Console page** ("easily pata chale"), and **C's strip on Home**, where tapping a lamp opens a popup.

**Ride logging:**
- Photo of the console: **picked**. Zero typing, and it captures the bike's own MID average.
- Start/End odometer taps: free, but still involves typing.
- GPS auto-logging: ruled out (PWA constraint).

**Which screen to photograph:**
- One photo of Trip A, with the app advancing ODO itself: **picked**.
- Two photos (Trip A + ODO): rejected, because it means toggling the cluster every time.
- An ODO-only photo: rejected, because the start ODO would be unknown.

**Image reading:** keep the existing Gemini integration (key already configured, free tier). No new AI provider.

## What the owner decided

### 1. Visual system: Pearl Day

Tokens in `src/app/globals.css` (values from the approved mockup):

| Role | Light | Notes |
|---|---|---|
| Canvas | gradient `#fbfbfd → #eef0f4 → #e5e8ee` | pearl sheen, not flat grey |
| Surface (cards) | `#ffffff`, border `#dfe3ea` | |
| Instrument hero / console | `linear-gradient(170deg,#262a32,#121418)` | graphite, same in both themes |
| Accent (decal blue) | `#1f56d6`; glow variant on dark `#3d7dff` | primary buttons, FAB, active nav, progress, highlights |
| Silver | `#c9ced6` | stripe secondary, hairlines |
| Ink | `#15171c` / `#5b6474` / `#8b93a1` | |
| Lamp colours | ok `#34d27b`, soon `#ffb020`, overdue `#ff3b30`, info `#3d7dff`, off `rgba(255,255,255,.14)` | cluster semantics |
| Gold | `#d4a942` | rare highlight only |

- **Red** (`#ff3b30` / existing `--color-accent` red) is no longer the brand accent. It is reserved for overdue/warning states. The `--color-accent` token becomes blue. Every place that used red decoratively switches to blue: speed-stripe page titles, nav slash, splash line, FAB, rev ring, journey track.
- **Default theme: Pearl Day always** (owner's decision). The app no longer follows the device's dark preference. Dark is only used when the owner turns it on with the theme toggle, and that choice is remembered. This changes the `prefers-color-scheme` block in `globals.css` and `themeInitScript` in `ThemeToggle.tsx`.
- **Dark theme** (opt-in) follows Night Ride (mockup B): canvas `#0c0e12`, surfaces `#141821`, borders `#1f2430`, accent `#3d7dff` with glow, pearl text `#eef0f3`.
- **Brand motif:** the red skewed slash becomes a **blue slash with a thin silver companion stripe**, the way the tank decal reads. It's used on the logo, section labels and the hero's right edge. The hero stripe must never sit behind numbers.
- **Kill hard-coded colours:** the roughly 200 `blue-*`, `slate-*`, `red-*` Tailwind classes go through tokens. Worst files are `TripsView`, `N250DigitalMeter`, `SetupGuideModal`, `WarrantyGuardianCard`, `ChainCareCard` and `ServiceLogsView`.
- **Type scale:** collapse the ad-hoc sizes (11, 12, 13, 14, 15, 17px…) to one scale.
  - Body: Barlow 12 / 14 / 15.
  - Numbers and readouts: always Barlow Condensed 700 upright. No italic numerals.
  - Section labels: Barlow Condensed 700, 12px, letter-spacing .14em, uppercase, with the blue slash before them.
  - Page titles stay Barlow Condensed italic.
- **Fix the clipped and overlapping bits seen on a 375px phone:**
  - Telltale row "Open co…" is cut off.
  - Fuel-left "Update" button overflows.
  - Bottom nav "Mo…" is cut off, and the "N" badge overlaps "Home".
  - The "No server connection" toast has low contrast.

### 2. Telltale icon set

- Replace `src/components/ui/CareIcons.tsx` glyphs with the set from the mockup: 32-unit grid, one 2.6 stroke weight, solid where a real lamp is solid.
  - Engine oil: oil can with drop
  - Tyre pressure: TPMS horseshoe with "!"
  - Chain: two links with a drop
  - Battery: box with + and −
  - Brakes: "( ! )"
  - Spark plug
  - Air filter: box with zig-zag
  - Service: wrench
  - Throttle: engine silhouette
  - Fork oil: two fork legs
  - Wash: two drops over a line
  - Fuel: pump
- Every care id in `care.ts` maps to a glyph. Items without a bespoke glyph get the closest one (e.g. clutch free play, tyre balance, brake fluid, chain slack). Drawing extras is the builder's call, in the same style.
- Lamp states: lit with glow in the lamp colour, dim "off" when not relevant, and pulsing when overdue (existing `prefers-reduced-motion` handling applies).

### 3. Console page: Reverse LCD

- Replace the warning-lamp grid in `ConsoleView` with a list on a black LCD panel. Each row has:
  - the glyph
  - the item name in condensed uppercase
  - 8 skewed segment bars showing life remaining, like the fuel gauge
  - the remaining value: "60 KM", "3.7k KM", "3d LATE"
- Rows are sorted overdue → soon → ok, and coloured with lamp colours (overdue red with a pulsing glyph, soon amber, ok white-on-black).
- Tapping a row opens the same LCD popup as Home.
- The existing hold-to-reset gesture can go. Reset now happens through the popup's **Done** button.

### 4. Home (approved mockup "3 · Naya Home")

Top to bottom:
1. **Header:** blue-slash N250 logo, greeting with the date, theme and sync icons.
2. **Hero cluster** (graphite):
   - average km/L gauge in blue with glow
   - pill "↑/↓ x vs pichla tank", plus a "Best" pill
   - a telltale strip of the 7 most relevant lamps, with the hint "Light pe tap karo"
   - Tapping a lamp opens the **LCD popup**: a bottom sheet on graphite with a black LCD. It shows the glyph and name in the lamp colour, the interval and last done, a big remaining value, 6 segment bars, a tip (from `care.ts` detail), and **Done ✓** / **Baad mein** buttons.
3. **Last ride** (new):
   - date and route, if given
   - km and km/L from the latest trip
   - delta vs the previous ride
   - optional tags (Highway/City, Solo/Pillion)
   - a big blue button: **"Ride log karo · Trip A ki photo"**
4. **Tank by tank** (new):
   - bars for the last 10 full-to-full tanks, with the latest highlighted in blue and a dashed average line
   - one sentence on what moves mileage (highway vs city, pillion), from trip tags. It is hidden until there are enough tagged tanks.
5. **Readings:** odometer drums (last digit blue), fuel-left km with cluster-style bars, cost/km, and **this month's spend** (new).
6. **Jaldi karna hai** (new): the top 3 due/overdue items (care + next service), each with a one-tap **Done**. Service shows **Book** instead, which opens the service log.
7. **Road so far:** compact, with a progress bar to the next milestone.

Removed from Home:
- The insight banner (its message moves into the hero pill).
- The large Bike health and Warranty cards (they become rows in "Jaldi karna hai").
- The inline Fuel-left odometer form. It moves behind the **+** sheet.

The **+** FAB opens a sheet with: Log refill, Log ride (photo), Update odometer.

### 5. Photo ride log

- **Flow:** tap "Ride log karo", the camera opens, and the owner shoots the cluster on its Trip A screen. The trip is **saved immediately** and the sheet closes. The owner never waits.
- **Background read:** the photo is read by an extended scan kind `cluster`. It returns the visible screen type (`odo` | `tripA` | `tripB`), the trip km, the ODO (if that screen is shown), the MID average km/L, DTE and fuel bars. Anything not visible comes back as null.
- **ODO handling:**
  - From a trip screen: `start_odometer = last known ODO`, `end_odometer = start + trip km`.
  - If the photo shows ODO instead, distance = ODO − last known ODO.
  - The next refill's ODO photo corrects any drift.
- **Result:** the Last ride card shows "64 km · 42.1 km/L · ↑1.8 vs pichli ride". If the scan fails or reads nothing, the card shows a "km confirm karo" chip that opens a one-field edit. Nothing is lost.
- **Optional chips:** Highway/City and Solo/Pillion, plus from/to. All skippable.
- **Speed targets:**
  - Compress to about 800px for the cluster scan.
  - Use the fastest Gemini flash/lite model with a short timeout, failing fast and retrying in the background instead of the current 4 × 40s chain.
  - Target 2–4 s typical. Measure it after the build, because this hasn't been verified.

### 6. Smart reminders

- **Estimated ODO:** km-based items progress using an estimated current ODO = last known ODO + (km/day from recent history × days since). Labels say "andaaza" (estimate) when the value is estimated.
- **Done:** marks the item done at the current (estimated or known) ODO/date via the existing care API.
- **Push:** the daily notify cron uses the same estimate, so tyre-pressure and chain-lube alerts fire even if the app isn't opened. Verify that VAPID keys are configured in production. If they aren't, tell the owner what to set.
- **Monsoon mode:** during June–September, chain-lube's interval halves automatically. It is mentioned in the popup tip.

## Left to the builder

- Exact component split (e.g. a shared `LcdPopup`, `TelltaleGlyph`, `SegmentBar`) and the file moves.
- How the photo is held for background processing and retry: Supabase storage vs DB vs a client queue. Next's `after()` is a candidate. Schema additions such as `scan_status` and `photo_ref` on trips.
- Extra glyphs for care ids without a bespoke one, in the same style.
- The km/day estimate window (e.g. last 60 days of logs) and its fallback when history is thin.
- The type-scale token names, and whether to drop unused Plotly/MUI/recharts duplicates (out of scope unless trivial).
- Animation details, which must keep the existing ignition/unlock intros but recoloured: red tail-lights stay red (they are tail-lights), and the brand slash goes blue.

## Suggested order (independent pieces)

1. Visual system + layout fixes (tokens, type, hard-coded colours, clipping)
2. Telltale glyphs + Console Reverse LCD + LCD popup
3. Home rebuild
4. Photo ride log
5. Smart reminders
