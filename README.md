# Covered

Covered is for keeping track of warranties. Add a product, snap the receipt or warranty card, and it reminds you before the warranty ends. I made it after losing a receipt for something that broke one month before the warranty ran out.

<p align="center">
  <img src="docs/screenshots/1-dashboard.png" width="200" alt="Dashboard" />
  <img src="docs/screenshots/2-products.png" width="200" alt="Products" />
  <img src="docs/screenshots/3-product.png" width="200" alt="Product" />
  <img src="docs/screenshots/4-calendar.png" width="200" alt="Calendar" />
</p>

## Features

- Products with brand, price, store, serial number and notes
- Warranty by duration, by end date, or none
- Attach photos or PDFs (receipt, warranty card, invoice)
- Status: active, expiring soon, expired
- Calendar with warranty end dates
- Reminders 1 week, or 30, 60, 90 days before
- Search by name, brand, serial or store

It works fully offline. No account, no ads, no analytics, and nothing gets uploaded anywhere.

## Running it

You need Node 20+.

```bash
npm install
npx expo start
```

Then press `a` to open it on an Android emulator, or scan the QR code with Expo Go.

To run the tests:

```bash
npm test
npm run typecheck
```

For a release build: `npx expo prebuild` and then `npx expo run:android --variant release`, or use EAS Build.

## Built with

Expo + React Native, TypeScript, Expo Router, SQLite (expo-sqlite), local notifications (expo-notifications).

```
src/
  app/         screens (Expo Router)
  components/  UI components
  db/          SQLite schema and queries
  features/    business logic + tests
  lib/         helpers (money, dates, ...)
  data/        static JSON content
```

## A few notes

- Attachments are copied into the app's own storage, so deleting the original photo from the gallery doesn't break anything.

## Privacy

Privacy policy: https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.covered/
