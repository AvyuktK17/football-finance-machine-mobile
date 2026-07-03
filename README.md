# Football Finance Machine — Mobile (React Native / Expo)

A native iOS/Android app that **reuses the exact same financial engine** as the
web app. The Squad Cost Ratio math, forward planner, clearing house, and lineup
model are the pure, framework-agnostic TypeScript modules copied verbatim from
`epl-trade-machine/src/utils` into `src/engine/` here — no logic is
reimplemented, so the numbers always match the web app.

## What's in v1

A guided three-step flow, phone-first:

1. **Choose your club** — all six Premier League clubs with baseline SCR,
   compliance status, and data-reliability badges.
2. **Build your transfer window** — add signings (fee / wage / contract / free),
   sell squad players, set revenue growth. A sticky bar shows the projected SCR,
   compliance zone, and headroom updating live.
3. **Compliance result** — before-vs-after comparison (SCR, squad costs, revenue
   + trading, wage bill, amortisation, headroom), the 70/85/115 threshold bar,
   and the SCR calculation breakdown.

> The lineup builder and loans/multi-window planning remain in the web app for
> now; the shared engine already supports them, so they're the natural next
> screens to port.

## Run it

You'll need Node 18+ and the **Expo Go** app on your phone (App Store / Play
Store), or an iOS Simulator / Android Emulator.

```bash
cd "Football Finance Machine/epl-mobile"
npm install
npx expo start
```

Then scan the QR code with Expo Go (Android) or the Camera app (iOS). Press `i`
for the iOS simulator or `a` for Android from the terminal.

If the Expo/React Native versions in `package.json` are older than the current
SDK on your machine, align them automatically:

```bash
npx expo install --fix
```

### If `npm install` gives version trouble

Because these versions can drift, the most reliable path is to generate a fresh
Expo shell and drop this code in — the app uses **only core React Native
components** (no extra native modules), so it's fully portable:

```bash
npx create-expo-app@latest ffm-mobile -t blank-typescript
# then copy this repo's App.tsx, index.ts, and the whole src/ folder into it
cd ffm-mobile && npx expo start
```

## Type-checking

```bash
npm run typecheck   # tsc --noEmit
```

## Architecture

- `src/engine/` — the shared pure engine (financialEngine, forwardPlanner,
  clearingHouse, lineups). **Keep this identical to the web app's
  `src/utils/`.** The only edit made on copy was rewriting `clubs.ts`'s
  `@/utils/*` import aliases to relative `../engine/*` paths.
- `src/data/clubs.ts` — the provenance-first club dataset (shared, verbatim).
- `src/screens/` — React Native screens (the only platform-specific code).
- `src/theme.ts`, `src/ui.tsx` — shared tokens and small RN components.

### Keeping the engine in sync

Today the engine is **copied**. To avoid drift long-term, extract
`src/engine` + `src/data` into a shared workspace package (e.g. a pnpm/npm
workspace `@ffm/engine`) that both `epl-trade-machine` (web) and `epl-mobile`
import. The modules are already React-free and side-effect-free, so this is a
mechanical refactor when you're ready.
