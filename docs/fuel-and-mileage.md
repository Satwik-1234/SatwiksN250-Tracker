# ⛽ Fuel & mileage

Every fuel number in the app comes from one file: [`src/lib/metrics.ts`](../src/lib/metrics.ts).
Units are km, litres, ₹ and km/L throughout.

<p align="center">
  <img src="assets/mileage.svg" alt="Full tank to full tank calculation, animated" width="100%">
</p>

## Full tank → full tank

The only honest way to measure mileage without a flow meter:

1. Fill to the brim. A **segment opens** at that odometer reading.
2. Ride. Top up as often as you like — every partial fill's litres are **added to the segment**.
3. Fill to the brim again. The **segment closes**.

```text
mileage = (odometer at closing full − odometer at opening full)
          ÷ (all litres added after the opening full, including the closing one)
```

The litres of the opening fill are *not* counted — that fuel was already in the tank before the
measured distance began.

```mermaid
flowchart LR
  A[Full tank<br/>ODO 1,000] -->|180 km| B[Partial +5.0 L<br/>ODO 1,180]
  B -->|240 km| C[Full tank +6.0 L<br/>ODO 1,420]
  C --> R{{420 km ÷ 11.0 L<br/>= 38.2 km/L}}
```

## The figures you see

| Figure | How |
| :-- | :-- |
| **Average km/L** | Fuel-weighted across all closed segments: Σ distance ÷ Σ litres. Long tanks count for more than short ones. |
| **₹/km** | Cost of fills inside closed segments ÷ their distance. The opening fill's cost is left out, same as its litres. |
| **Average ₹/L** | Total spent ÷ total litres. |
| **Preview** | While you type a new fill, distance since the last full ÷ litres since then (this fill included). |
| **Rating** | ≥ 40 Excellent · ≥ 35 Good · ≥ 25 Average · below Poor. |

## Suspect tanks

A "full" tank is not always brim-full. If one is short, that segment reads too high and the next
one too low — but over the pair the error cancels. So:

- every segment still counts toward the average, and
- a single segment outside **15–50 km/L** is marked `suspect` and kept out of best/worst records.

## Fuel left right now

Between full tanks the app estimates litres in the tank by combining two sources:

- **History** — what your closed tanks say the mileage is.
- **Fuel bars** — what the cluster showed after each fill (bars ÷ 8 × 14 L).

For every bar reading `k` since the last full tank:

```text
14 + added_k − bars_k = km_k × x        where x = 1 / mileage
```

That is linear in `x`, so `x` comes from weighted least squares over every reading, combined with
the history prior and weighted by how certain each is (one bar ≈ ±1 L, a "full" tank ≈ ±0.3 L).
The result is litres now **with an error bar**, and a flag for whether the bars agree with history.

> [!NOTE]
> The bike's own DTE (distance to empty) is deliberately ignored — it is computed from the bike's
> own mileage guess, so using it would be circular.

## Bike constants

From [`src/lib/bikeConstants.ts`](../src/lib/bikeConstants.ts) — change them there and nowhere else:

| Constant | Value |
| :-- | :-- |
| Delivery | 24 May 2026, 20 km on the clock |
| Tank | 14 L |
| Warranty | 5 years / 75,000 km (ends 24 May 2031) |
| Fallback fuel price | ₹112.13 / L (used before the first log) |
