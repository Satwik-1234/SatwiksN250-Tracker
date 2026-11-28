# 🗺️ Features tour

The app is one page with twelve views. On a phone the main ones sit in the bottom tab bar and the
rest open from **More**; on a desktop they are all in the sidebar.

<p align="center">
  <img src="assets/telltales.svg" alt="Feature lamps" width="100%">
</p>

| View | Tab label | In one line |
| :-- | :-- | :-- |
| Dashboard | **Home** | Overview of the bike right now |
| Console | **Console** | Warning lamps and upkeep |
| Fuel logs | **Fuel** | Every refill |
| Trips | **Trips** | Rides and tours |
| Service logs | **Service** | Maintenance and invoices |
| Analytics | **Analytics** | Mileage and cost trends |
| Billing | **Expenses** | Monthly spend and receipts |
| Documents | **Documents** | RC, insurance and papers |
| Parts | **Parts** | Tyres, chain and pads |
| Notes | **Notes** | Breakdowns and experiences |
| Accessories | **Gear** | Accessories and upgrades |
| Profile | **My bike** | Specs, settings and data |

<img src="assets/divider.svg" width="100%" height="18" alt="">

## 🏠 Home

The dashboard is a stack of cards, each answering one question:

| Card | Answers |
| :-- | :-- |
| Digital meter & cluster gauge | What does the bike read right now — odometer, average km/L? |
| Fuel range | How many litres are left and how far will they go? |
| Next fill | When will I need fuel again? |
| Vehicle readiness | Is anything due before I ride? |
| Pre-ride check | Tyres, controls, lights, oil, chain, stands — tick through before leaving |
| Care | The most urgent console lamps |
| Chain care | Km since the last lube |
| Warranty guardian | How much of the 5 yr / 75,000 km warranty is left |
| Journey & ownership | Days owned, km ridden, total spent, ₹/km |
| Records & trophies | Best tank, longest ride, milestones |

## ⛽ Fuel

- **Quick log** from the floating button: odometer, litres, amount, full tank or not, brand,
  station, and how many fuel bars the cluster showed after filling.
- **Photo scan:** take a picture of the pump display or the odometer; Gemini reads it and fills the
  fields. Nothing is guessed — unreadable values stay empty.
- The form previews the mileage the fill will produce before you save.
- Every log shows distance since the last fill, km/L and ₹/km.

How the numbers are worked out: [fuel-and-mileage.md](fuel-and-mileage.md).

## 🟠 Console

A grid of lamps styled after the real N250 cluster. Each lamp is green, amber or red by how far
through its interval it is. Tap one for the manual's instructions, mark it done, or set when it was
last done. Full detail: [console-and-care.md](console-and-care.md).

## 🔧 Service & 💸 Expenses

- Log periodic services, repairs and washes with workshop, odometer and cost.
- Attach the invoice; it opens in the built-in viewer (native PDF viewer on desktop, the phone's
  own reader on mobile).
- Each periodic service shows the owner manual's checklist for that service in plain words.
- Logging a service renews the console lamps that service covers.
- **Expenses** totals fuel, service and gear by month.

## 🧭 Trips

- From → To, departure and arrival times, start and end odometer, notes.
- Fuel cost, litres and **cluster MID economy vs calculated economy** — how far off the meter is.
- Ticket-style cards and one tap to Google Maps directions.

## 📈 Analytics

Economy over time, monthly spend, brand comparison, best and worst tanks, and insights that tie
falling km/L to upkeep (chain, tyre pressure, air filter). A ride poster can be shared from the
journey card on Home.

## 📄 Documents

Upload RC, insurance, PUC, licence and other papers (up to 8 MB each) with an optional expiry date.
They are stored in Postgres and only served to the owner. Anything expired or expiring within 30 days
shows on Home and triggers a push alert.

## ⚙️ Parts, 📝 Notes, 🛍️ Gear

- **Parts:** what is fitted (tyres, chain, pads…), when and at what odometer, its expected life and
  when it came off.
- **Notes:** breakdowns, rides and experiences, with date, odometer, rating and cost.
- **Gear:** accessories and upgrades with brand, cost and a photo.

## 🏍️ My bike

Specs, owner lock and data tools:

- **GitHub backup** — after every add/edit/delete (debounced) the server commits each table as
  JSON + CSV to this repo; it can also be run by hand.
- **Google Sheet sync** — a few seconds after a change, the full state goes to an Apps Script that
  rewrites each tab, so edits and deletes carry over without duplicate rows.
- **CSV export** per table and a full backup.
- **Clean duplicates** — finds and removes repeated rows (shows a count first).

The light / dark switch sits in the header and sidebar; push alerts are switched on from the
Console.
