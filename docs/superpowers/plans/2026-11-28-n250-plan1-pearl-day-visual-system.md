# Plan 1 of 5 — Pearl Day visual system & layout fixes

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Re-skin the whole app from white/red to the bike's Pearl Day palette (pearl white, graphite, decal blue), make light the default theme, unify the type scale, route every hard-coded colour through tokens, and fix the clipped/overflowing bits on a 375px phone.

**Architecture:** All colour and type decisions live as CSS custom properties in `src/app/globals.css` (exposed to Tailwind v4 via `@theme inline`). Components only reference tokens (`bg-accent`, `text-ink-2`, `var(--color-…)`), never raw palette classes. Theme is light unless `localStorage.n250_theme === 'dark'`.

**Tech Stack:** Next.js 16, React 19, Tailwind CSS v4, Barlow / Barlow Condensed.

**Spec:** `docs/superpowers/specs/2026-11-28-n250-ui-elevation-design.md` (section "1. Visual system: Pearl Day").

**Scope note:** The spec is 5 independent pieces. This plan covers piece 1 only. Plans 2–5 (telltales + Console LCD + popup, Home rebuild, photo ride log, smart reminders) will each be written when the previous one ships, because they build on these tokens.

**Testing note:** The repo has no unit-test runner, and this plan is pure styling. Each task is verified with `npm run lint`, `npm run build`, a `grep` that must return nothing, and a browser check at 375×812 using the `n250-dev` preview config. Plans 4–5 add `node --test` for logic.

## Global Constraints

- Accent (decal blue) `#1f56d6` in light, `#3d7dff` in dark. Red is **only** for warnings/overdue/errors.
- Canvas gradient `#fbfbfd → #eef0f4 → #e5e8ee`. Surface `#ffffff`, border `#dfe3ea`. Ink `#15171c` / `#5b6474` / `#8b93a1`.
- Instrument hero/console `linear-gradient(170deg,#262a32,#121418)` in both themes.
- Lamp colours: ok `#34d27b`, soon `#ffb020`, overdue `#ff3b30`, info `#3d7dff`, off `rgba(255,255,255,.14)`.
- Silver `#c9ced6`. Gold `#d4a942` (rare highlight only).
- Dark theme (opt-in only): canvas `#0c0e12`, surface `#141821`, border `#1f2430`, text `#eef0f3`, accent `#3d7dff`.
- **Default theme is Pearl Day (light) always.** Dark only when the owner toggles it, and that choice is remembered.
- Fonts stay Barlow / Barlow Condensed / JetBrains Mono. Numbers and readouts: Barlow Condensed 700 **upright** (no italic numerals). Page titles stay condensed italic.
- Intro/unlock tail-lights stay red (they are tail-lights). Everything else that was red decoration becomes blue.

## Review Focus

1. **An owner who already chose dark** (`localStorage.n250_theme = 'dark'`) must still get dark after the update. Only the *unset* case changes. Test is in Task 1, Step 5.
2. **Warnings must stay red.** Overdue chips, error toasts, delete buttons, low-fuel text and the `.lamp[data-sev="overdue"]` lamp must not turn blue when `--color-accent` becomes blue. A new `--color-danger` token carries them. Check is in Task 3, Step 4.
3. **Blue text on dark surfaces must stay readable.** Accent-coloured text uses `--color-accent-fg` (`#8db2ff` in dark), never `--color-accent`. Check is in Task 1, Step 6.
4. **Charts keep matching the palette.** Recharts/Plotly colours in `AnalyticsView`, `MonthlyInsights`, `FuelEconomyGauge`, `FuelGauge` and `shareCard.ts` use raw hex and must switch to the new values. Check is in Task 3, Step 4.
5. **No horizontal scroll on a 375px phone on any tab.** The fixed bottom nav stretches when the page overflows, which is what clipped "More". Check is in Task 4, Step 3.

---

### Task 1: Pearl Day tokens, light-by-default, motif recolour

**Files:**
- Modify: `src/app/globals.css:7-112` (tokens + `@theme inline`) and the motif rules at `:151, :290-297, :337-341, :361-367, :370-376, :475-482, :491-505, :402-466`
- Modify: `src/components/ui/ThemeToggle.tsx` (`effectiveMode`, `systemPrefersDark` usage)
- Modify: `src/app/layout.tsx:31` (`themeColor`), `public/manifest.json` (`background_color`, `theme_color`)
- Create: `src/components/ui/Wordmark.tsx`; Modify: `src/components/layout/Header.tsx:35`, `src/components/layout/Navigation.tsx:162`, `src/components/ui/Motion.tsx:175`

**Interfaces:**
- Produces (CSS custom properties every later task and plan uses):
  - `--color-bg`, `--color-bg-grad`, `--color-surface`, `--color-surface-2`, `--color-border`
  - `--color-text-1|2|3`
  - `--color-accent`, `--color-accent-strong`, `--color-accent-fg`, `--color-accent-bg`, `--color-accent-glow`
  - `--color-danger`, `--color-danger-fg`, `--color-danger-bg`
  - `--color-warn-fg`, `--color-warn-bg`, `--color-ok-fg`, `--color-ok-bg`
  - `--color-silver`, `--color-gold`, `--color-hero`
  - `--lamp-ok`, `--lamp-soon`, `--lamp-overdue`, `--lamp-info`, `--lamp-off`
- Tailwind names via `@theme inline`: `accent`, `accent-fg`, `accent-bg`, `danger`, `danger-fg`, `danger-bg`, `warn-fg`, `warn-bg`, `ok-fg`, `ok-bg`, `silver`, `gold`, plus the existing `surface`, `surface-2`, `ink-1..3`, `inverse`, `chip-*`, `info-*`.
- `--color-data` / `--color-data-fg` stay as aliases of accent, so existing usages keep working.

- [ ] **Step 1: Replace the `:root` light tokens** with these values:

| token | light | dark (`[data-theme="dark"]`) |
|---|---|---|
| `--color-bg` | `#eef0f4` | `#0c0e12` |
| `--color-bg-grad` | `linear-gradient(160deg,#fbfbfd 0%,#eef0f4 50%,#e5e8ee 100%)` | `#0c0e12` |
| `--color-surface` | `#ffffff` | `#141821` |
| `--color-surface-2` | `#f3f5f8` | `#1b2029` |
| `--color-border` | `#dfe3ea` | `#1f2430` |
| `--color-text-1/2/3` | `#15171c` / `#5b6474` / `#8b93a1` | `#eef0f3` / `#a4acbb` / `#6f7888` |
| `--color-accent` | `#1f56d6` | `#3d7dff` |
| `--color-accent-strong` | `#1946b4` | `#2f6af0` |
| `--color-accent-fg` | `#1f56d6` | `#8db2ff` |
| `--color-accent-bg` | `#eaf0fd` | `rgba(61,125,255,.16)` |
| `--color-accent-glow` | `#3d7dff` | `#3d7dff` |
| `--color-danger` | `#e5332a` | `#ff3b30` |
| `--color-danger-fg` | `#c8261e` | `#ff6a60` |
| `--color-danger-bg` | `#fdeceb` | `rgba(255,59,48,.16)` |
| `--color-warn-fg` / `-bg` | `#a86400` / `#fff4e0` | `#ffc04d` / `rgba(255,176,32,.14)` |
| `--color-ok-fg` / `-bg` | `#1a8a50` / `#e6f6ee` | `#5be39a` / `rgba(52,210,123,.14)` |
| `--color-info-fg` / `-bg` | `#1f56d6` / `#eaf0fd` | `#8db2ff` / `rgba(61,125,255,.14)` |
| `--color-chip-bg` / `-fg` | `#eef1f6` / `#475062` | `#1f2430` / `#c4ccd8` |
| `--color-inverse` / `-fg` | `#15171c` / `#ffffff` | `#eef0f3` / `#0c0e12` |
| `--color-grid` | `#e8ebf0` | `#1f2430` |
| `--color-silver` | `#c9ced6` | `#c9ced6` |
| `--color-gold` | `#d4a942` | `#d4a942` |
| `--color-hero` | `linear-gradient(170deg,#262a32,#121418)` | same |
| `--lamp-ok/soon/overdue/info/off` | `#34d27b` / `#ffb020` / `#ff3b30` / `#3d7dff` / `rgba(255,255,255,.14)` | same |
| `--shadow-card` | `0 1px 2px rgba(16,24,40,.04)` | `0 1px 2px rgba(0,0,0,.4)` |

  Delete the whole `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) … }` block. Keep only `:root[data-theme="dark"]`. Add the new names to `@theme inline`. Set `body { background: var(--color-bg-grad) fixed; }`.

- [ ] **Step 2: Recolour the motif rules.**
  - `.page-title::before` stripes, `.nav-slash`, `.splash-line`, `.rev-ring::before`, focus outline: use `var(--color-accent)`.
  - `.page-title::before` becomes a blue slash plus a thin silver stripe: `repeating-linear-gradient(115deg, var(--color-accent) 0 5px, transparent 5px 8px, var(--color-silver) 8px 10px, transparent 10px 14px)`.
  - `.cluster` and `.console-panel` backgrounds: `var(--color-hero)`.
  - `.odo > span:last-child`: `background: var(--color-accent); color:#fff`.
  - Scrollbar thumb: `var(--color-border)`.
  - Lamp/gauge/glyph `--lamp` values: base `var(--lamp-ok)`; `fair` and `warn` → `var(--lamp-soon)`; `overdue` → `var(--lamp-overdue)`.
  - **Leave** `.unlock-tail span`, `.side-tail`, `.unlock-brand i` and `.unlock-ride` red (`#e2231a`). Change `.unlock-brand i` and `.unlock-ride` to `var(--color-accent-glow)`, because they are brand, not tail-lights.

- [ ] **Step 2b: Replace the red logo image with a wordmark.**
  - Create `src/components/ui/Wordmark.tsx`, exporting `Wordmark({ size = 'md', tone = 'ink' }: { size?: 'sm'|'md'|'lg'; tone?: 'ink'|'white' })`.
  - It renders a skewed blue slash (5×19px at `md`, `skewX(-20deg)`, `var(--color-accent)`) followed by "N250" in Barlow Condensed 700 italic (24px at `md`).
  - `aria-label="Bajaj Pulsar N250"`.
  - Use it in place of `<img src="/n250-logo.png">` at `Header.tsx:35`, `Navigation.tsx:162` (`tone="white"` on the dark rail) and `Motion.tsx:175` (`size="lg"`, `tone="white"`).
  - Leave the PNG file in `public/`.

- [ ] **Step 3: Make light the default in `ThemeToggle.tsx`.**
  - `effectiveMode()` returns `document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'`.
  - Delete `systemPrefersDark`.
  - `themeInitScript` stays as is (it only applies a stored choice).

- [ ] **Step 4: Update the PWA chrome colours.** `layout.tsx` `themeColor: "#eef0f4"`. `manifest.json` `background_color` and `theme_color` `"#eef0f4"`.

- [ ] **Step 5: Verify the theme default and the stored choice** (Review Focus 1).
  - Start preview `n250-dev`, emulate 375×812 with `colorScheme: dark`, and run `localStorage.removeItem('n250_theme'); location.reload()`.
  - Expected: `getComputedStyle(document.body).backgroundImage` contains `linear-gradient` and `#fbfbfd`/`rgb(251, 251, 253)`.
  - Then run `localStorage.setItem('n250_theme','dark'); location.reload()`.
  - Expected: `document.documentElement.dataset.theme === 'dark'` and the body background is `rgb(12, 14, 18)`.

- [ ] **Step 6: Verify the red is gone and accent text is readable** (Review Focus 3).
  - Run: `grep -n "e2231a" src/app/globals.css`
  - Expected: matches only inside `.unlock-tail span`, `.side-tail` and `@keyframes tail-flash`.
  - In dark mode, `getComputedStyle(document.documentElement).getPropertyValue('--color-accent-fg').trim()` must be `#8db2ff`.

- [ ] **Step 7: Lint, build, commit.**

Run: `npm run lint && npm run build`. Expected: both exit 0.

```bash
git add src/app/globals.css src/components/ui/ThemeToggle.tsx src/components/ui/Wordmark.tsx src/components/layout/Header.tsx src/components/layout/Navigation.tsx src/components/ui/Motion.tsx src/app/layout.tsx public/manifest.json
git commit -m "feat(ui): Pearl Day tokens, light by default, blue brand motif"
```

---

### Task 2: One type scale, upright numerals

**Files:**
- Modify: `src/app/globals.css` (`@theme inline` type tokens; `.section-label`; new `.readout` class)
- Modify: every file under `src/` containing `text-[11px]`…`text-[17px]` (see grep in Step 1)
- Modify: the card files that render numbers in `italic` (`JourneyCard.tsx`, `TrophyCard.tsx`, `RecordsCard.tsx`, `OwnershipCard.tsx`, and any others the Step 1 grep finds)

**Interfaces:**
- Produces:
  - Tailwind sizes `text-xs` = 12px, `text-sm` = 14px, `text-base` = 15px. Override in `@theme inline` with `--text-base: 15px; --text-base--line-height: 1.45`.
  - `.section-label` (Barlow Condensed 700, 12px, `letter-spacing:.14em`, uppercase, `color: var(--color-text-3)`, with a `::before` blue slash 12×3px skewed −30°).
  - `.readout` (Barlow Condensed 700, upright, `font-variant-numeric: tabular-nums`, `line-height:1.1`). Plans 2–3 use both.

- [ ] **Step 1: List what to change.**
  - Run: `grep -rnoE "text-\[(1[1-7])px\]" src | sort | uniq -c | sort -rn`
  - Run: `grep -rnE "italic" src/components --include=*.tsx`
  - Save both outputs to read against.

- [ ] **Step 2: Map the ad-hoc sizes.**
  - `11px` → `text-xs`, **except** the bottom tab-bar labels in `Navigation.tsx`, which keep `text-[11px]`.
  - `12px` → `text-xs`.
  - `13px` and `14px` → `text-sm`.
  - `15px`, `16px` and `17px` → `text-base`.
  - Display sizes (`text-[22px]` and up) stay as they are.

- [ ] **Step 3: Remove italics from numbers.**
  - Any element rendering a number (₹ amounts, km, km/L, days) loses `italic` and gets `readout` (or `font-display` + `not-italic`).
  - Italic stays only on `.page-title`, the "THE ROAD SO FAR" eyebrow and the splash/unlock brand text.

- [ ] **Step 4: Restyle `.section-label`** to the definition in Interfaces. Add `.readout`.

- [ ] **Step 5: Verify.**
  - Run: `grep -rnoE "text-\[(1[2-7])px\]" src`. Expected: no output.
  - Run: `grep -rnoE "text-\[11px\]" src`. Expected: only `src/components/layout/Navigation.tsx`.
  - Run: `npm run lint && npm run build`. Expected: exit 0.
  - In the browser at 375px, check Home: "Spent on fuel ₹20,478" renders upright.

- [ ] **Step 6: Commit.**

```bash
git add -A src
git commit -m "feat(ui): single type scale, upright condensed numerals, section labels"
```

---

### Task 3: Route every hard-coded colour through tokens

**Files:**
- Modify: the 27 files returned by `grep -rlE "(blue|slate|gray|zinc|red|emerald|amber|green|orange|yellow|sky|indigo|purple|rose)-[0-9]{2,3}" src`. The heaviest are `TripsView.tsx`, `N250DigitalMeter.tsx`, `SetupGuideModal.tsx`, `WarrantyGuardianCard.tsx`, `ChainCareCard.tsx` and `ServiceLogsView.tsx`.
- Modify: raw-hex files `FuelEconomyGauge.tsx`, `FuelGauge.tsx`, `Motion.tsx`, `AnalyticsView.tsx`, `DashboardView.tsx`, `MonthlyInsights.tsx`, `src/lib/shareCard.ts`, `AnimatedUploadButton.module.css`, `ReceiptCard.css`, `RoadCard.css`, `TicketCard.module.css`.
- Modify: `src/app/page.tsx:935` (toast)

**Interfaces:**
- Consumes: the tokens from Task 1.

- [ ] **Step 1: Apply this mapping.** Pick by **meaning**, not by hue.

| found | meaning | replace with |
|---|---|---|
| `text-blue-6/7xx`, `text-blue-4xx` (dark variants) | link / accent text | `text-accent-fg` |
| `bg-blue-5/6/7xx`, `border-blue-500`, `focus:border-blue-500` | primary / selected / focus | `bg-accent`, `border-accent`, `focus:border-accent` |
| `bg-blue-50/100`, `bg-blue-950` | selected tint | `bg-accent-bg` |
| `bg-slate-950/900/800`, `border-slate-800/700` on the instrument surfaces (`N250DigitalMeter`, console) | hero | `style={{background:'var(--color-hero)'}}` / `border-white/10` |
| `bg-slate-50`, `border-slate-200`, `text-slate-*` elsewhere | neutral | `bg-surface-2`, `border-[var(--color-border)]`, `text-ink-1/2/3` |
| `bg-slate-900/40` (scrims) | overlay | `bg-black/40` |
| `focus:border-slate-500` | focus | `focus:border-accent` |
| `text-red-*`, `bg-red-50/100/950`, `border-red-500` | error / overdue / delete | `text-danger-fg`, `bg-danger-bg`, `border-danger` |
| `bg-accent` / `text-accent` used for warnings (e.g. `FuelRangeCard` low fuel) | warning | `bg-danger`, `text-danger-fg` |
| `emerald/green-*` | ok / done | `text-ok-fg`, `bg-ok-bg` |
| `amber/yellow/orange-*` | due soon | `text-warn-fg`, `bg-warn-bg` |
| raw `#e2231a` / `#ef4444` in charts | brand line → | `#1f56d6` (series), `#3d7dff` on dark hero |
| raw `#1f4fd8` / `#3b82f6` | accent | `#1f56d6` |
| raw `#10b981` | ok | `#34d27b` |
| raw `#0f172a` / `#64748b` / `#94a3b8` / `#cbd5e1` / `#e2e8f0` / `#f1f5f9` | ink / neutral | `#15171c` / `#5b6474` / `#8b93a1` / `#c9ced6` / `#dfe3ea` / `#f3f5f8` |

  Chart libraries need literal colours. Read the token at render time with `getComputedStyle(document.documentElement).getPropertyValue('--color-accent')` **only** where a chart already re-renders on theme change. Otherwise use the light hex above.

- [ ] **Step 2: Fix the toast.** In `page.tsx:935`, change `bg-[var(--color-text-1)] text-white` to `bg-inverse text-inverse-fg`. (In dark mode it is currently light text on a light background.)

- [ ] **Step 3: Verify that no palette classes are left.**
  - Run: `grep -rnE "(blue|slate|gray|zinc|red|emerald|amber|green|orange|yellow|sky|indigo|purple|rose)-[0-9]{2,3}" src`
  - Expected: no output.
  - Run: `grep -rnE "#(e2231a|ef4444|1f4fd8|3b82f6|10b981|0f172a|64748b|94a3b8)" src --include=*.tsx --include=*.ts --include=*.css`
  - Expected: only `globals.css` tail-light rules.

- [ ] **Step 4: Verify that warnings stay red and charts are blue** (Review Focus 2 and 4). In the browser at 375px, light and dark:
  - Service tab: an overdue item's chip computes `color` = `rgb(200, 38, 30)` (light) / `rgb(255, 106, 96)` (dark).
  - Console: `.lamp[data-sev="overdue"].is-lit` computes `color: rgb(255, 59, 48)`.
  - Analytics: the mileage series stroke is `#1f56d6`, not red.
  - Fuel tab: the delete control is danger-coloured.

- [ ] **Step 5: Lint, build, commit.**

Run: `npm run lint && npm run build`. Expected: exit 0.

```bash
git add -A src
git commit -m "refactor(ui): replace hard-coded palette with Pearl Day tokens; keep warnings red"
```

---

### Task 4: 375px layout fixes

**Files:**
- Modify: `src/components/views/DashboardView.tsx:325-334` (telltale row + "Open console")
- Modify: `src/components/cards/FuelRangeCard.tsx:66-91` (odometer/bars/DTE/Update row)
- Modify: `src/components/layout/Navigation.tsx:225-258` (bottom tab bar), only if Step 3 still fails after the two fixes above

**Interfaces:** none new.

- [ ] **Step 1: Fix the telltale row.** At `<sm`, put "Open console" on its own line under the telltales (`flex-col items-stretch sm:flex-row`, button `self-end`). `ClusterTelltales` gets `min-w-0 overflow-x-auto no-scrollbar` so it can never push the row wider than the hero.

- [ ] **Step 2: Fix the Fuel-left input row.**
  - Inputs go in a `grid grid-cols-[1fr_4rem_5rem_auto] gap-2 w-full` at `<sm`.
  - The odometer input becomes `w-full min-w-0` instead of `w-36`.
  - At `sm+` it keeps today's inline layout.
  - The low-fuel text and bar use the danger tokens from Task 3.

- [ ] **Step 3: Verify that nothing scrolls sideways** (Review Focus 5).
  - At 375×812, open each tab in turn: Home, Console, Fuel, Trips, Service, Gear, Parts, Documents, Notes, Analytics, Expenses, My bike.
  - On each, run `document.documentElement.scrollWidth`. Expected: `≤ 375`.
  - Take a screenshot of the bottom bar. Expected: "Home", "Console", the FAB, "Fuel" and "More" are fully visible.
  - If any tab still overflows, fix its widest element the same way (`min-w-0`, wrap, or grid) before moving on.
  - The round "N" badge bottom-left is the Next.js dev indicator, not the app. Ignore it.

- [ ] **Step 4: Visual check against the mockup.**
  - Take screenshots of Home at 375px in light (default) and dark (toggled).
  - Compare with the approved mockup in `.superpowers/brainstorm/1058-1795838335/content/colour-direction.html` (option A).
  - Expected: pearl gradient canvas, graphite hero, blue accent on the FAB, active tab, odometer last digit and progress bars. Red appears only on the tail-lights in the intro and on any overdue lamp.

- [ ] **Step 5: Lint, build, commit.**

Run: `npm run lint && npm run build`. Expected: exit 0.

```bash
git add -A src
git commit -m "fix(ui): no horizontal overflow at 375px (telltales, fuel-left form, tab bar)"
```
