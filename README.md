# MiniMartPOS

A till and stock app for a small shop in Kenya, for the phone and the browser. There is no account
and no server: all records stay on the device.

- **Sales**: find products by name or barcode, set quantities (never more than is in stock), give a
  discount in shillings or per cent, take cash with change, or M-Pesa with the code you type in.
  The app keeps the M-Pesa code but does not check it: look at the M-Pesa message yourself.
- **Inventory**: add, change and delete products, and see what is running low.
- **Purchases**: write down what a supplier brought, and the stock goes up.
- **Home**: sales of today and this week, low stock, latest purchases.
- **Admin**: shop details, tax (none, included in the price, or added), language, light or dark.

## Try it on your phone

You need a computer with [Node.js](https://nodejs.org) 22.18 or newer, and the free app **Expo Go**
from the App Store or Google Play.

```bash
npm install
npm start
```

1. Put the phone and the computer on the same Wi-Fi.
2. Android: scan the QR code in Expo Go. iPhone: scan it with the camera. On an iPhone, first sign in
   to the same free Expo account in Expo Go and on the computer (`npx expo login`).
3. If the phone cannot reach the computer, use `npx expo start --tunnel`.

Each Expo Go opens one Expo version. This project uses Expo SDK 58. If the store has a newer Expo Go
that refuses the project, get the one for SDK 58 from <https://expo.dev/go> (Android), or move the
project up with `npx expo install expo@latest --fix` (iPhone).

Records typed in Expo Go stay in Expo Go. They do not move to an app that you build and install
later, so use Expo Go to try the app, not to run the shop for months.

## Try it in the browser

```bash
npm run web
```

It keeps your records too, in one tab at a time, and needs `localhost` or an `https` address. A
browser may clear its data, so keep real records on the phone. Reading barcodes with the camera needs
the internet in some browsers.

## Where the records are

The app uses `expo-sqlite`: it is part of Expo Go, so you can try the app on a phone without building it first.
The database used before (WatermelonDB) needs an app file of its own to keep anything on a phone.

Removing the app or clearing its data removes the records. There is no backup copy.

Money is stored in whole cents. The tables are in `database/schema.ts`. To change them, add a new
step at the **end** of `migrations` and never edit a step that people already use: the app then
updates each phone and keeps its records.

## Check your changes

```bash
npm test           # money, stock, sales, table changes
npm run typecheck
npm run lint
```

## Put it online or build an app

- Browser version: `npx expo export --platform web` writes it to `dist/`. Put that folder on any
  static host with https, and let unknown addresses open `index.html`.
- App file: `npx eas-cli build --platform android --profile preview` needs a free Expo account and
  asks a few questions the first time. See <https://docs.expo.dev/build/setup/>.

The Android and iPhone versions have been bundled, but not yet tried on a real phone.
