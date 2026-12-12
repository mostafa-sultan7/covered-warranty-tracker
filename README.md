<div align="center">

<img src="docs/icon.png" alt="Covered icon" width="120" height="120" />

# 🧾 Covered

**Keep receipts and warranty dates in one place, with reminders before they end.**

![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-on--device-003B57?logo=sqlite&logoColor=white) ![Offline](https://img.shields.io/badge/100%25-offline-2ea44f) ![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-lightgrey)

</div>

---

Covered keeps track of what you bought, how long it is covered and where the receipt is. Add a product, attach a photo of the receipt or the warranty card, and Covered reminds you before the warranty runs out, so you never miss a repair or replacement you were entitled to. No account and no internet connection needed.

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/1-dashboard.png" alt="Dashboard" width="220"/><br/><sub><b>Dashboard</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/2-products.png" alt="Products" width="220"/><br/><sub><b>Products</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/3-product.png" alt="Product" width="220"/><br/><sub><b>Product</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/4-calendar.png" alt="Calendar" width="220"/><br/><sub><b>Calendar</b></sub></td>
  </tr>
</table>

## ✨ Highlights

- Dashboard with active, expiring-soon and expired counts, total purchase value, value still covered and the products expiring next
- Add products with name, brand, price, category, purchase date, store, serial number and notes
- Set the warranty by duration (6 months to 5 years or custom), by exact end date, or mark it as no warranty, with a live "covered through" date
- Attach documents: take a photo, pick from your gallery, or attach a PDF or image file
- View images in the app and open PDFs in your phone's viewer
- Product details with status, a coverage progress bar and days left or days since expiry
- Search by name, brand, serial number or store, and filter by status and category
- Warranty calendar with the last day of coverage marked, plus the next five to expire

## 🔒 Privacy first

- **No account, no sign-up.** Open the app and start.
- **No internet required.** Everything is stored and computed on the device.
- **No ads, no trackers, no analytics.**
- Privacy policy: <https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.covered/>

## Screens

1. **Dashboard:** active, expiring-soon and expired counts, total purchase value and value still covered, products expiring soon, recently added, link to expired warranties.
2. **My products:** search by name, brand, serial number or store; filter by status (active, expiring soon, expired) and category; sorted by expiration date.
3. **Add / edit product:** name, brand, price, category, purchase date, warranty by **duration** (6 months to 5 years or custom), **exact end date**, or **none**; a live "covered through" date; reminder lead time (off, 1 week, 30, 60 or 90 days); store, serial number and notes.
4. **Product details:** status, coverage progress bar, days left or days since expiry, all details (serial number is selectable for copying), documents and delete.
5. **Documents:** take a photo, pick from the library, or attach a PDF or image file. Images open in an in-app viewer; PDFs open in the system viewer (Quick Look on iOS, an Android intent) with a share-sheet fallback. Each attachment can be removed.
6. **Warranty calendar:** month view with last-day-of-coverage markers (orange upcoming, red expired), per-day and per-month lists, and the next five to expire.
7. **Expired warranties:** history of ended coverage, most recent first.
8. **Settings:** "expiring soon" window (also the default reminder), currency, theme, example data, delete all.

## Attachment handling

- Files from the camera, photo library or document picker are **copied** into `Documents/attachments/<productId>/` with a unique name. Temporary picker or camera URIs are never stored.
- The database stores a path **relative to the document directory** (`local_file_uri`), so files survive app updates that move the app container.
- Before showing or opening a file the app checks it still exists. Missing files show a red "Missing" badge and can be removed.
- Deleting a product, or all data, deletes its files too. Nothing is uploaded anywhere.

## Warranty rules

- Expiration = purchase date + N months (same day of month, clamped to month end). Coverage is valid **through** that day.
- Status: *expired* after the end date, *expiring soon* within the configured window (default 30 days), otherwise *active*. Products without a warranty are marked "No warranty".
- Reminders: local notifications at 09:00, N days before the end date and on the last day. Past dates are skipped.

## Data model (SQLite)

| Table | Columns |
| --- | --- |
| `products` | id, name, brand, category, purchase_date, purchase_price, warranty_months, warranty_expiration_date, serial_number, store_name, notes, reminder_days_before, notification_ids, created_at |
| `attachments` | id, product_id, local_file_uri (relative path), file_name, file_type (MIME or extension), created_at |

## Additional dependency

| Package | Why |
| --- | --- |
| `expo-image-picker` | Photographing receipts or picking them from the library. PDFs use the picker built into `expo-file-system`, so `expo-document-picker` isn't needed. |

## Tests

`src/features/__tests__/warranty.test.ts` covers expiration from months (month-end and leap-day clamping), duration labels, status boundaries (inclusive last day, configurable window), coverage used, reminder days (past ones skipped), search and filters, expiration sorting, file extension extraction and file-kind detection.

## Native permissions

| Permission | When |
| --- | --- |
| Camera | Only when you tap **Camera**. If denied, the app explains how to enable it or attach from the library instead. |
| Photo library | When you tap **Photo** (iOS uses the system picker). |
| Notifications | The first time you save a product with a reminder. If denied, expiring items still show on the dashboard. |

## Getting started

Requirements: Node.js 20+ and npm. For a phone, install **Expo Go** or build a development client (see below).

```bash
npm install
npm start            # starts the Expo dev server; press a (Android) or i (iOS)
```

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm start` | Start the Metro dev server |
| `npm run android` / `npm run ios` | Start and open on a device or emulator |
| `npm run typecheck` | `tsc --noEmit` with strict mode |
| `npm test` | Run the Jest unit tests |

### Production builds

The project uses Continuous Native Generation (no committed `ios/` or `android/` folders).

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
# or build locally (requires Android Studio / Xcode):
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

Run `npx eas-cli@latest build:configure` once to create `eas.json`. The bundle identifiers in `app.json` (`com.offline.*`) are placeholders, so change them to your own before publishing.

## Offline guarantee

- No backend, no accounts, no analytics, no network requests anywhere in the code.
- All data lives on the device (SQLite and/or AsyncStorage). Static content ships as JSON in `src/data/`.
- Exports go through the operating system's share sheet; the app itself never uploads anything.
- The test for this: put the device in airplane mode and use the app normally.

## Architecture

```
src/
  app/            Expo Router screens (file-based routes). Only UI + wiring.
  components/
    ui/           Design-system kit: Text, Card, Button, fields, pickers, charts, onboarding…
    AppProviders  Safe area, theme, navigation theme, status bar
  hooks/          React hooks (data loading on focus, persisted preferences, settings)
  services/       Side-effects: notifications, sharing/export, domain services
  db/             SQLite schema, versioned migrations (PRAGMA user_version) and repositories
  features/       Pure business logic (no React, no I/O) + unit tests
  lib/            Pure utilities: money (integer minor units), dates (timezone-safe day keys), CSV, ids, validation
  types/          Domain models
  constants/      App identity, icon sets and other constants
  data/           Static JSON content
  theme/          Design tokens (colors for light/dark, spacing, radius, typography) and ThemeProvider
```

Principles:

- **Business logic is pure and tested.** Screens call repositories/services; calculations live in `src/features` and `src/lib`.
- **Money is stored as integers** in minor units (cents) and formatted only for display.
- **Dates are local calendar days** (`YYYY-MM-DD`). Day arithmetic happens in UTC on those keys, so daylight-saving changes and time zones never shift a day.
- **Light and dark mode** follow the system by default and can be overridden in Settings.
- **Accessibility:** every interactive element has a role and label; touch targets are at least 44pt; charts carry text descriptions.

## Shared dependencies

| Package | Why |
| --- | --- |
| `expo`, `react`, `react-native` | Runtime |
| `expo-router`, `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` | Navigation |
| `expo-sqlite` | Structured local database |
| `@react-native-async-storage/async-storage` | Small preferences (theme, currency, onboarding flag) |
| `expo-notifications` | Local (on-device) scheduled notifications. No push service is used |
| `expo-file-system`, `expo-sharing` | Writing export files and opening the share sheet |
| `react-native-svg` | Charts and rings |
| `@expo/vector-icons` | Icons |
| `expo-haptics` | Subtle tap feedback |
| `expo-clipboard` | Copy to clipboard |
| `expo-status-bar`, `expo-constants`, `expo-linking`, `expo-font`, `expo-splash-screen` | Standard Expo app plumbing |
| `jest`, `babel-jest`, `@types/jest` (dev) | Unit tests |

Packages an app doesn't use have been removed from its `package.json`.

## Verification performed

- `npm run typecheck`: passes with `strict` and `noUncheckedIndexedAccess`
- `npm test`: all suites pass
- `npx expo export --platform android`: bundles successfully with networking disabled (`EXPO_OFFLINE=1`)
- Screens were rendered and exercised in a headless browser (light and dark) to check for runtime errors.

---

<div align="center">

**Covered** v1.0.0 · `com.mostafasultan.covered` · Built with Expo + React Native + TypeScript

Made by [Mostafa Sultan](https://github.com/mostafa-sultan7)

</div>
