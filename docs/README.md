<p align="center">
  <img src="assets/telltales.svg" alt="Feature telltales doing an ignition self-test" width="100%">
</p>

# 📚 N250 Tracker documentation

Everything about how the app works, how to run it and how to change it.
Start at the top if you are new; jump around if you are not.

<img src="assets/divider.svg" width="100%" height="18" alt="">

## Run it

| | Guide | Read this when… |
| :-: | :-- | :-- |
| 🏁 | [Getting started](getting-started.md) | you want it running on your machine in ten minutes |
| ⚙️ | [Configuration](configuration.md) | you need to know what an environment variable does |
| ☁️ | [Deployment](deployment.md) | you are putting it on Vercel, or keeping a free database awake |

## Use it

| | Guide | Read this when… |
| :-: | :-- | :-- |
| 🗺️ | [Features tour](features.md) | you want a walk through every screen |
| ⛽ | [Fuel & mileage](fuel-and-mileage.md) | a km/L figure looks odd and you want to know why |
| 🟠 | [Console & care lamps](console-and-care.md) | you want to know why a lamp is amber |

## Build on it

| | Guide | Read this when… |
| :-: | :-- | :-- |
| 🏗️ | [Architecture](architecture.md) | you want the big picture: data flow, offline, sync, push |
| 🔌 | [API reference](api.md) | you are calling or changing a route |
| 🗄️ | [Data model](data-model.md) | you are touching the database |
| 🔐 | [Security](security.md) | you want to know who can read and write what |

## Design notes

Longer design write-ups live in [`superpowers/`](superpowers/):

- [UI elevation design spec](superpowers/specs/2026-11-28-n250-ui-elevation-design.md)
- [Pearl Day visual system plan](superpowers/plans/2026-11-28-n250-plan1-pearl-day-visual-system.md)

## Animated assets

The SVGs in [`assets/`](assets/) are generated as plain SVG and animate with SMIL, so they move on GitHub
without any JavaScript. They use only the app's own palette — decal blue `#1f56d6` / `#3d7dff`,
graphite, silver, a touch of fork gold `#d4a942`, and red only for redline and warnings.

| File | Shows |
| :-- | :-- |
| [`hero.svg`](assets/hero.svg) | The N250 cluster: warning lamps, analog tach and LCD. Ignition self-test, then a run through the gears with the shift light flashing at the top of each one |
| [`telltales.svg`](assets/telltales.svg) | The six feature areas as ISO-style warning lamps: self-test, then lit one by one |
| [`architecture.svg`](assets/architecture.svg) | Packets moving between the app, API and services |
| [`mileage.svg`](assets/mileage.svg) | The full-tank-to-full-tank calculation, step by step |
| [`divider.svg`](assets/divider.svg) | Decal-blue and gold pinstripe with a light glint |

The hero and telltales are built by small Node scripts, so the gear timeline, lamp rules and
colours can be tuned in code:

```bash
node scripts/svg/hero.js docs/assets/hero.svg
node scripts/svg/telltales.js docs/assets/telltales.svg
```
