# Plan 2 of 5 — Cluster telltales, Console Reverse LCD, LCD popup

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the care icons with ISO-style cluster telltale glyphs. Turn the Console page into a Reverse-LCD list. Make every lamp, on Home and in Console, open one shared LCD popup with **Done ✓ / Baad mein**. Remove the Pre-ride card.

**Architecture:** Pure display rules live in a new dependency-free module `src/lib/lcd.ts`, unit-tested with Node's built-in runner. Glyphs stay in `src/components/ui/CareIcons.tsx`, keeping the same export map so `care.ts` needs no change. Two new presentational components (`LcdList`, `LcdPopup`) are used by `ConsoleView` and `DashboardView`. All state changes still go through the existing `markCareDone` / `onQuickService` paths.

**Tech Stack:** Next.js 16, React 19, Tailwind v4 (Pearl Day tokens from Plan 1), `node --test` (Node 24 runs `.ts` natively).

**Spec:** `docs/superpowers/specs/2026-11-28-n250-ui-elevation-design.md`, sections "2. Telltale icon set", "3. Console page: Reverse LCD", and the hero-strip part of "4. Home".

**Branch:** stack on Plan 1. From `claude/n250-pulsar-ui-review-624f81` run `git switch -c claude/n250-plan2-console`. The PR for this branch targets `main` after PR #1 merges, or targets PR #1's branch until then.

## Global Constraints

- Lamp colours: ok `#34d27b` (`var(--lamp-ok)`), soon `#ffb020` (`var(--lamp-soon)`), overdue `#ff3b30` (`var(--lamp-overdue)`), info `#3d7dff` (`var(--lamp-info)`), off `rgba(255,255,255,.14)` (`var(--lamp-off)`).
- Instrument surfaces use `var(--color-hero)` (graphite). The LCD panel is `#07080a` with a `1px rgba(255,255,255,.06)` border. **Only fixed or lamp colours on these surfaces.** Never theme tokens (`ink-*`, `accent-fg`, `danger-fg`): Plan 1's review showed they become unreadable.
- Glyphs: 32-unit viewBox, stroke weight 2.6 (3 for "!" strokes), `currentColor`.
- Overdue glyphs pulse (`telltale-pulse`). `prefers-reduced-motion` is already handled globally.
- Copy is short and English/Hinglish as in the approved mockup: "Done ✓", "Baad mein", "Light pe tap karo".
- No state change without owner mode. In view-only mode, Done calls `onRequireOwner()`.

## Review Focus

1. **View-only visitor taps Done.** They must get the owner-unlock prompt and no state change, on both Home and Console. Check: Task 4 Step 5 and Task 5 Step 4.
2. **The Periodic-service lamp's Done** must open the quick-service flow (`onQuickService`), not mark a care task done. Check: Task 4 Step 5 and Task 5 Step 4.
3. **Overdue and negative remaining values** must read as lateness ("120 KM LATE", "3d LATE"), never "-120 KM". Test: Task 1.
4. **A service entry with no next interval** (`interval: 0`, `progress` 0 or NaN) must render 0–6 segments, never NaN or a crash. Test: Task 1.
5. **Popup on a 375px phone with a long tip:** the buttons stay visible (the sheet scrolls), the scrim tap and Escape close it, and focus starts on Done. Check: Task 3 Step 4.

---

### Task 1: Test runner + pure LCD rules

**Files:**
- Create: `src/lib/lcd.ts`
- Create: `src/lib/lcd.test.ts`
- Modify: `package.json` (`scripts.test`), `tsconfig.json` (`exclude`)

**Interfaces:**
- Produces (later tasks import these from `@/lib/lcd`):
  - `export type LampTone = 'ok' | 'soon' | 'overdue' | 'info' | 'off'`
  - `export type Severity = 'good' | 'fair' | 'warn' | 'overdue'`. Same strings as `CareSeverity`, declared locally so the module has no imports.
  - `export function lampTone(severity: Severity, kind: 'care' | 'service'): LampTone`
  - `export const TONE_COLOR: Record<LampTone, string>`, values: `var(--lamp-ok)`, `var(--lamp-soon)`, `var(--lamp-overdue)`, `var(--lamp-info)`, `var(--lamp-off)`
  - `export function segmentsLit(progress: number, total: number, overdue: boolean): number`
  - `export function lcdValue(remaining: number, unit: 'km' | 'days', overdue: boolean): { value: string; caption: string }`
  - `export function sortForLcd<T extends { severity: Severity; progress: number }>(items: T[]): T[]`

- [ ] **Step 1: Add the runner.**
  - In `package.json`, add `"test": "node --test \"src/**/*.test.ts\""`.
  - In `tsconfig.json`, add `"src/**/*.test.ts"` to `exclude`. The tests import `./lcd.ts` with its extension, which Node needs and which the Next type-check would otherwise reject.

- [ ] **Step 2: Write the failing tests** in `src/lib/lcd.test.ts`. Use `import { test } from 'node:test'`, `import assert from 'node:assert/strict'`, and import from `./lcd.ts`.

```ts
test('lampTone maps cluster semantics', () => {
  assert.equal(lampTone('overdue', 'care'), 'overdue');
  assert.equal(lampTone('warn', 'care'), 'soon');
  assert.equal(lampTone('fair', 'care'), 'ok');
  assert.equal(lampTone('good', 'care'), 'ok');
  assert.equal(lampTone('good', 'service'), 'info');
  assert.equal(lampTone('warn', 'service'), 'soon');
  assert.equal(lampTone('overdue', 'service'), 'overdue');
});
test('segmentsLit shows life remaining', () => {
  assert.equal(segmentsLit(0, 8, false), 8);
  assert.equal(segmentsLit(88, 8, false), 1);
  assert.equal(segmentsLit(50, 6, false), 3);
  assert.equal(segmentsLit(100, 8, false), 0);
  assert.equal(segmentsLit(40, 8, true), 0);        // overdue is always empty
  assert.equal(segmentsLit(NaN, 6, false), 6);      // Review Focus 4
  assert.equal(segmentsLit(-20, 6, false), 6);
  assert.equal(segmentsLit(250, 6, false), 0);
});
test('lcdValue reads like the cluster', () => {
  assert.deepEqual(lcdValue(60, 'km', false), { value: '60', caption: 'KM' });
  assert.deepEqual(lcdValue(3715, 'km', false), { value: '3.7k', caption: 'KM' });
  assert.deepEqual(lcdValue(10000, 'km', false), { value: '10k', caption: 'KM' });
  assert.deepEqual(lcdValue(-120, 'km', true), { value: '120', caption: 'KM LATE' });   // Review Focus 3
  assert.deepEqual(lcdValue(6, 'days', false), { value: '6d', caption: 'LEFT' });
  assert.deepEqual(lcdValue(-3, 'days', true), { value: '3d', caption: 'LATE' });
  assert.deepEqual(lcdValue(0, 'days', true), { value: 'NOW', caption: 'DUE' });
  assert.deepEqual(lcdValue(0, 'km', true), { value: 'NOW', caption: 'DUE' });
});
test('sortForLcd: overdue, then soon, then the rest; ties by progress', () => {
  const s = sortForLcd([
    { id: 'a', severity: 'good', progress: 10 },
    { id: 'b', severity: 'overdue', progress: 100 },
    { id: 'c', severity: 'warn', progress: 85 },
    { id: 'd', severity: 'fair', progress: 70 },
    { id: 'e', severity: 'warn', progress: 95 },
  ]);
  assert.deepEqual(s.map((x) => x.id), ['b', 'e', 'c', 'd', 'a']);
});
```

- [ ] **Step 3: Run the tests and watch them fail.** Run: `npm test`. Expected: FAIL because the module `./lcd.ts` can't be found.

- [ ] **Step 4: Implement `src/lib/lcd.ts`** with the signatures above. It has no imports.
  - `segmentsLit` uses `Math.round((1 - p/100) * total)`, with `p` clamped to 0..100 and NaN treated as 0.
  - `lcdValue` takes the absolute value. km values of 1000 or more become `x.yk`, dropping a trailing `.0`. A value of 0 when overdue is `NOW`/`DUE`.
  - `sortForLcd` sorts by rank `overdue 3 > warn 2 > fair 1 > good 0`, then by progress descending. It must not mutate its input.

- [ ] **Step 5: Run the tests and watch them pass.** Run: `npm test`. Expected: 4 tests pass, 0 fail.

- [ ] **Step 6: Commit.**

```bash
git add package.json tsconfig.json src/lib/lcd.ts src/lib/lcd.test.ts
git commit -m "feat(console): pure LCD rules (tone, segments, value, order) with node tests"
```

---

### Task 2: ISO-style telltale glyphs

**Files:**
- Modify: `src/components/ui/CareIcons.tsx` (replace every glyph; keep the `CareIcons` export map and its keys)
- Create: `src/lib/careIcons.test.ts`

**Interfaces:**
- Produces: `CareIcons: Record<string, React.FC<{ className?: string }>>`, with the same keys as today: `service`, `spark-plug`, `engine-oil`, `brake-fluid`, `throttle-body`, `air-filter`, `battery`, `brake-front`, `brake-rear`, `tyre-pressure`, `tyre-balance`, `chain-lube`, `chain-slack`, `clutch-freeplay`, `fork-oil`, `routine-check`, `wash`. Add one new key, `fuel`.
- Each glyph renders `<svg viewBox="0 0 32 32" aria-hidden="true">` with `currentColor`.

- [ ] **Step 1: Write the failing test** `src/lib/careIcons.test.ts`. It reads both files as text, because `.tsx` can't be imported by `node --test`.
  - Collect every `id: '…'` in `src/lib/care.ts` `CARE_TASKS`, plus `service` and `fuel`. Assert each one appears as a key in the `CareIcons` object literal in `CareIcons.tsx`.
  - Assert `CareIcons.tsx` contains no `viewBox="0 0 24 24"`, and that the count of `viewBox="0 0 32 32"` is at least 1.

- [ ] **Step 2: Run the test and watch it fail.** Run: `npm test`. Expected: FAIL on the `24 24` viewBox assertion and the missing `fuel` key.

- [ ] **Step 3: Replace the glyphs** with these paths. They are copied exactly from the approved mockup "2 · Console icons".
  - Wrap each in a shared `Glyph` component: `<svg viewBox="0 0 32 32" className={className} aria-hidden="true">`.
  - `fill="currentColor"` is the default. Stroked parts set `fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"`.

| key | glyph |
|---|---|
| `engine-oil` | `<path fill="currentColor" d="M3 13h5l2.5-2.5h9.5L28 7l1.4 1.6-6.9 7.4v5.5H10.3L6.6 18H3z"/><path fill="currentColor" d="M29 19c1.3 2 2 3.2 2 4.2a2 2 0 01-4 0c0-1 .7-2.2 2-4.2z"/><rect x="12" y="7.5" width="5" height="3" rx="1" fill="currentColor"/>` |
| `tyre-pressure` | `<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M8.5 5.5C5 9 4 17 7.5 24.5h17C28 17 27 9 23.5 5.5"/><path stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M7 27.5l2-3M12 28l1-3.5M20 28l-1-3.5M25 27.5l-2-3"/><path stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M16 9v8"/><circle cx="16" cy="21" r="1.8" fill="currentColor"/>` |
| `chain-lube` | `<g fill="none" stroke="currentColor" stroke-width="2.6"><rect x="2.5" y="10" width="15" height="12" rx="6"/><rect x="14.5" y="10" width="15" height="12" rx="6"/></g><circle cx="8.5" cy="16" r="2" fill="currentColor"/><circle cx="23.5" cy="16" r="2" fill="currentColor"/><path fill="currentColor" d="M16 2c1.6 2.4 2.4 3.8 2.4 5a2.4 2.4 0 01-4.8 0c0-1.2.8-2.6 2.4-5z"/>` |
| `chain-slack` | the `chain-lube` links (without the drop), plus `<path stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M16 3v5M13.5 5.5L16 3l2.5 2.5M16 29v-5M13.5 26.5L16 29l2.5-2.5"/>` |
| `battery` | `<rect x="3" y="9" width="26" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="7" y="5" width="5" height="4" fill="currentColor"/><rect x="20" y="5" width="5" height="4" fill="currentColor"/><path stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M7.5 17.5h5M20 17.5h5M22.5 15v5"/>` |
| `brake-front`, `brake-rear`, `brake-fluid` | `<circle cx="16" cy="16" r="8.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M5 7.5a13 13 0 000 17M27 7.5a13 13 0 010 17"/><path stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M16 11v6"/><circle cx="16" cy="20.6" r="1.7" fill="currentColor"/>`. `brake-fluid` also adds the drop from `chain-lube`, at `translate(9 18) scale(.6)`. |
| `throttle-body`, `routine-check` | `<path fill="currentColor" d="M9 8h9v2.5h-3V12h5.5l2.5 3h2v-3h3v11h-3v-3h-2l-3.5 4H11l-3-3H6.5v3H3.5V13h3v3H8v-4h4v-1.5H9z"/>` |
| `spark-plug` | `<path fill="currentColor" d="M13 2h6v4h-6zM11.5 7h9v4h-9zM12.5 12h7l-1 9h-5z"/><path stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M16 21v5M12 29h6"/><path stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M18 26v3"/>` |
| `service` | `<path fill="currentColor" d="M21.5 3a7 7 0 00-6.6 9.3L4.4 22.8a2.4 2.4 0 003.4 3.4L18.3 15.7A7 7 0 0028.6 9l-4 4-3.7-.9-.9-3.7 4-4A7 7 0 0021.5 3z"/>` |
| `air-filter` | `<rect x="4" y="6" width="24" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" d="M8 11l2.5 10 2.5-10 2.5 10 2.5-10 2.5 10 2.5-10"/>` |
| `wash` | `<path fill="currentColor" d="M10 3c3 4.4 4.5 7 4.5 9a4.5 4.5 0 01-9 0c0-2 1.5-4.6 4.5-9zM22 9c3 4.4 4.5 7 4.5 9a4.5 4.5 0 01-9 0c0-2 1.5-4.6 4.5-9z"/><path stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M4 27h24"/>` |
| `fuel` | `<path fill="currentColor" fill-rule="evenodd" d="M5 4h13v24H5zM8 7v6h7V7z"/><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M18 14h3v9a2 2 0 004 0V11l-3-4"/><path stroke="currentColor" stroke-width="2.6" d="M3 28h17"/>` |
| `fork-oil` | `<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M11 3v16M21 3v16"/><rect x="8" y="17" width="6" height="11" rx="2" fill="currentColor"/><rect x="18" y="17" width="6" height="11" rx="2" fill="currentColor"/><path stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M8 8h16"/>` |
| `tyre-balance` | Draw in the same style: a 2.6-stroke wheel circle `r=11` with a hub `r=3` filled, plus two filled 3×5 weights on the rim at 2 and 8 o'clock. |
| `clutch-freeplay` | Draw in the same style: a filled lever bar from (6,10) to (26,10), 4 thick, rounded, with a pivot circle `r=3` at (8,10), plus a 2.4-stroke double arrow "↔" under it from (12,22) to (24,22). |

- [ ] **Step 4: Run the tests and watch them pass.** Run: `npm test`. Expected: all tests pass (Task 1 + Task 2).

- [ ] **Step 5: Check the types and build, and commit.**

Run: `npm run build`. Expected: exit 0.

```bash
git add src/components/ui/CareIcons.tsx src/lib/careIcons.test.ts
git commit -m "feat(console): ISO-style cluster telltale glyphs (32-grid, one stroke weight)"
```

---

### Task 3: Shared LCD popup

**Files:**
- Create: `src/components/ui/LcdPopup.tsx`
- Create: `src/components/ui/SegmentBar.tsx`
- Modify: `src/app/globals.css` (add `.lcd-panel`, `.lcd-seg`; remove nothing yet)

**Interfaces:**
- Consumes: `lampTone`, `TONE_COLOR`, `segmentsLit`, `lcdValue` (Task 1); `CareIcons` (Task 2); `ConsoleEntry` from `@/lib/care`.
- Produces:
  - `SegmentBar({ lit, total, color }: { lit: number; total: number; color: string })` renders `total` skewed segments (−20°). The first `lit` are filled with `color`; the rest use `color` at 12% via `color-mix`.
  - `LcdPopup({ entry, onDone, onLater }: { entry: ConsoleEntry | null; onDone: (e: ConsoleEntry) => void; onLater: () => void })` renders nothing when `entry` is null.

- [ ] **Step 1: Build `SegmentBar`.**

- [ ] **Step 2: Build `LcdPopup`** to match the mockup "3 · Naya Home" popup.
  - Full-screen scrim `bg-black/45`. Tapping the scrim calls `onLater`.
  - Bottom sheet on `var(--color-hero)`, `rounded-[26px]`, `m-2.5`, with a grab bar.
  - Inside, the `.lcd-panel`:
    - Row: the glyph (40px) and the name in condensed uppercase, both in `TONE_COLOR[tone]`.
    - Status line `text-white/55`: "Har {interval} {km|din} · last {lastDoneDate formatted dd MMM}". The service entry uses `entry.detail` instead.
    - Big value: `lcdValue(...)` at 46px condensed, caption 15px `text-white/50`, in the tone colour.
    - `SegmentBar total={6}`.
    - Tip `text-white/70` = `entry.detail`.
  - Buttons:
    - **Done ✓**: `bg-[#1f56d6] text-white`. For the service entry the label is "Service log karo".
    - **Baad mein**: `bg-white/10 text-white`.
  - The sheet has `max-h-[85dvh] overflow-y-auto`, with the buttons in a sticky footer.
  - `Escape` calls `onLater`. On open, focus the Done button.
  - Animate with the existing `.animate-sheet-up`.

- [ ] **Step 3: Temporarily render it.** In `ConsoleView`, render `<LcdPopup entry={entries[0]} …/>` behind a `?lcdtest` query flag. Remove the flag in Task 4.

- [ ] **Step 4: Browser check (Review Focus 5).** Preview `n250-dev` at 375×812 and open `/?lcdtest` on the Console tab.
  - Done and Baad mein are visible without scrolling the page.
  - `document.activeElement.textContent` includes "Done" (or "Service log karo").
  - Escape closes the popup, and so does a scrim click.
  - Run the same checks with dark theme stored. The popup colours are identical, because it's a fixed graphite surface.

- [ ] **Step 5: Build and commit.**

Run: `npm test && npm run build`. Expected: pass, exit 0.

```bash
git add src/components/ui/LcdPopup.tsx src/components/ui/SegmentBar.tsx src/app/globals.css src/components/views/ConsoleView.tsx
git commit -m "feat(console): shared graphite LCD popup with Done / Baad mein"
```

---

### Task 4: Console page = Reverse LCD list; Pre-ride removed

**Files:**
- Create: `src/components/ui/LcdList.tsx`
- Modify: `src/components/views/ConsoleView.tsx`
- Delete: `src/components/cards/PreRideCheck.tsx` (only if `grep -rn PreRideCheck src` shows no other importer)
- Modify: `src/app/globals.css` (delete `.lamp*`, `.gauge-dial*`, `.glyph-tile*`, `.hold-*`, `@keyframes hold-*` if nothing references them any more; keep `.glyph`, `.telltale-pulse`)

**Interfaces:**
- Consumes: Task 1 helpers, Task 2 glyphs, Task 3 `LcdPopup` and `SegmentBar`.
- Produces: `LcdList({ entries, onPick }: { entries: ConsoleEntry[]; onPick: (e: ConsoleEntry) => void })`. It renders `sortForLcd(entries)` as `<button>` rows inside one `.lcd-panel`. Each row is a 30px glyph, the name (condensed uppercase 13px), an 8-segment `SegmentBar`, and a right-aligned `lcdValue`. Everything uses the row's tone colour, except that `ok` rows use `#e9eef7`. Overdue glyphs get `telltale-pulse`. Each row's `aria-label` is "{label}: {remainingLabel}. Tap for details."

- [ ] **Step 1: Remove Pre-ride.** Delete the `PreRideCheck` import and its `<PreRideCheck />` usage at `ConsoleView.tsx:334`. Delete the file if nothing else imports it.

- [ ] **Step 2: Replace the lamp area.**
  - Remove the style segmented control (cluster/lamps/gauges), the "healthy green/off" toggle and the `Lamp`, `Glyph`, `Dial` and `useReset` components. Remove their prefs fields from `n250_console_prefs`. The stock toggles stay.
  - Render `<LcdList entries={entries} onPick={pick} />` in the console panel.
  - `pick(e)` sets the selected entry and opens `LcdPopup`.
  - Remove the `?lcdtest` flag from Task 3.

- [ ] **Step 3: Wire Done.** The popup's `onDone(e)` behaves as follows:
  - Not owner: call `onRequireOwner()` and leave the popup open.
  - `e.kind === 'service'`: call `onQuickService?.(latestOdometer)` and close the popup.
  - Otherwise: call the existing `reset(e)`, which persists the state, saves to the cloud and shows the undo toast. Then close the popup.

  Keep the selected-item panel's "Set last done" date/odometer editor and the history/review flows. Reach them from a small "Edit last done" text button inside the popup footer, shown to the owner only, which opens the existing editor sheet.

- [ ] **Step 4: Delete the dead CSS.**
  - Run: `grep -rnE "\b(lamp|gauge-dial|glyph-tile|is-holding|lamp-hold|lamp-legend)\b" src --include=*.tsx`
  - Expected: no output. Then delete those rules from `globals.css`.

- [ ] **Step 5: Browser checks** at 375×812, light and dark (Review Focus 1, 2).
  - The Console tab shows no "PRE-RIDE" text: `document.body.innerText.includes('PRE-RIDE') === false`.
  - The rows are ordered overdue first. The first row's colour computes to `rgb(255, 59, 48)` when anything is overdue.
  - **View-only:** in a fresh session that isn't unlocked, tap a row and then Done. The owner prompt appears and `localStorage` care state is unchanged.
  - **Owner:**
    - Tapping Done on a care row moves it to the bottom and shows the undo toast.
    - Tapping Done on Periodic service opens the quick-service sheet.
  - `document.documentElement.scrollWidth <= 375`.

- [ ] **Step 6: Test, build, commit.**

Run: `npm test && npm run build`. Expected: pass, exit 0. Lint shows no new errors (baseline is 3).

```bash
git add -A src
git commit -m "feat(console): Reverse LCD list with tap-to-popup; remove Pre-ride card and old lamp styles"
```

---

### Task 5: Home telltale strip opens the popup

**Files:**
- Modify: `src/components/ui/ClusterTelltales.tsx`
- Modify: `src/components/views/DashboardView.tsx:160-175` (telltale items) and the hero strip render

**Interfaces:**
- Consumes: `lampTone`, `TONE_COLOR` (Task 1); `LcdPopup` (Task 3).
- Changes `TelltaleItem`: remove `onAck`, add `kind: 'care' | 'service'`. `ClusterTelltales` takes a new prop: `ClusterTelltales({ items, onPick }: { items: TelltaleItem[]; onPick: (id: string) => void })`.

- [ ] **Step 1: Recolour the lamps.** Replace the `RAMP` hex table with `TONE_COLOR[lampTone(item.severity, item.kind)]`. This also fixes the Plan 1 deferred minor about raw `#facc15`/`#fb923c`/`#ff4b40`. Glow comes from `drop-shadow` with `color-mix(in srgb, <tone> 85%, transparent)`. Lamps with the `off` tone get no glow. Overdue lamps pulse.

- [ ] **Step 2: Wire the strip in `DashboardView`.**
  - Show the **7** most urgent entries, using `sortForLcd` then `slice(0, 7)`. Each is a 38×38 button.
  - Tapping a lamp sets the selected entry and renders `<LcdPopup>`.
  - Under the strip, centred, add the hint "Light pe tap karo" in `text-xs text-white/35`.
  - The popup's `onDone` follows the same three-way rule as Task 4 Step 3: no owner → `onRequireOwner()`; service → `onQuickService?.(latestOdo)`; otherwise the existing `markDone(e.id)`.

- [ ] **Step 3: Remove the old behaviour.** Tapping a lamp no longer marks it done directly, so delete `onAck` everywhere:
  - Run: `grep -rn "onAck" src`
  - Expected: no output.

- [ ] **Step 4: Browser checks** at 375×812 (Review Focus 1, 2).
  - Home shows 7 lamp buttons in the hero.
  - Tapping the first one opens the popup with that lamp's name.
  - Escape closes it, and state is unchanged.
  - **View-only:** Done shows the owner prompt.
  - **Owner:** Done on a care lamp turns it green and re-sorts the strip. Done on the service lamp opens quick service.
  - `scrollWidth <= 375`.
  - Take a screenshot of the hero and the open popup, in light and dark.

- [ ] **Step 5: Test, build, commit.**

Run: `npm test && npm run build`. Expected: pass, exit 0.

```bash
git add -A src
git commit -m "feat(home): telltale strip uses cluster glyphs and opens the LCD popup"
```
