# KinStash

*Stash together. Stress less.*

KinStash is a family money planner (Expo / React Native), used on iPhone as a Home Screen web app. Currency: Indonesian Rupiah (IDR).

Data is stored in Firebase (shared family book with sign-in) once `src/lib/firebaseConfig.ts` is filled in; without it the app runs in local mode (this device only). **See [FAMILY-SETUP.md](FAMILY-SETUP.md) to set up Firebase, publish to GitHub Pages and install on iPhones.**

## Features

| Tab | What it does |
| --- | --- |
| **Home** | Available balance, this month's income/outcome, budget alerts, bills & estimates due in the next 14 days, recent records |
| **Records** | Daily income/outcome grouped by day, per month, filterable |
| **Summary** | Monthly totals, saving rate, donut chart by category, budget progress, 6‑month trend |
| **Plan** | *Monthly bills* (frequent monthly outcome with "Mark paid"), *Estimates* (expected income/outcome with dates), *Forecast* (projected balance for 30–180 days, warns if money may run short) |
| **Savings** | Long-term goals with target amount & date, required monthly saving, deposits/withdrawals |
| **Settings** | Opening balance, monthly budgets per category, export backup (JSON), export records (CSV), import backup, delete all data |

## Run it

```bash
npm install
npx expo start
```

- **On your phone:** install **Expo Go** (App Store / Play Store), then scan the QR code shown in the terminal (phone and computer on the same Wi‑Fi).
- **In the browser:** press `w` in the terminal, or run `npx expo start --web`.

## Code map

- `src/app/` – screens (Expo Router). `(tabs)/` holds the 5 tabs; forms are modal routes.
- `src/lib/store.tsx` – app state (`DataStore`) and all actions.
- `src/lib/session.tsx` – sign-in state and which family book is open; local vs cloud mode.
- `src/lib/cloud.ts` – Firestore sync, create/join family book. Security rules: `firestore.rules`.
- `src/lib/selectors.ts` – balance, monthly totals, savings-goal math.
- `src/lib/forecast.ts` – upcoming events & cash-flow forecast.
- `src/lib/backup.ts` – JSON/CSV export and import.
- `src/components/` – UI kit, inputs (amount, date picker, category picker), charts.

## Publishing the web app

Pushing to `main` publishes to GitHub Pages via `.github/workflows/deploy-web.yml`. To build locally: `EXPO_BASE_URL=/money-planner npm run build:web` (output in `dist/`).

## Building a native app

Use EAS (no Xcode needed): `npx eas-cli@latest build --platform android` (or `ios`).
