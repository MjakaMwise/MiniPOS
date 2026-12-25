# MiniMartPOS

A till and stock app for a small shop in Kenya, for the phone and the browser. There is no account
and no server: all records stay on the device.

- **Sales**: find products by name, with the camera on the barcode, or by typing the code. Set
  quantities (never more than is in stock), give a discount in shillings or per cent, take cash with
  change, or M-Pesa with the code you type in. The app keeps the M-Pesa code but does not check it:
  look at the M-Pesa message yourself.
- **Past sales**: every sale with a receipt to show, share or print. The owner can cancel a sale with
  a reason: the stock goes back, and the sale stays in the list.
- **Inventory**: add and change products, see what is running low, correct the stock with a reason.
  A product that was sold can be switched off, not deleted.
- **Purchases**: write down what a supplier brought and what you paid. The stock goes up, and the app
  works out what one piece costs you on average.
- **Results**: sales, profit, cash and M-Pesa for each day and month, and for each person.
- **Admin**: shop details for the receipt, tax (none, included in the price, or added), people and
  PINs, backup, language (English, Spanish, French), light or dark.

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

On the first start you type the name of the shop, your name and a PIN. Write the recovery code down.
To look around, use "Add example products" in Inventory. Later, "Delete all records" under Admin,
Backup gives you an empty shop again.

Each Expo Go opens one Expo version. This project uses Expo SDK 58. If the store has a newer Expo Go
that refuses the project, get the one for SDK 58 from <https://expo.dev/go> (Android), or move the
project up with `npx expo install expo@latest --fix` (iPhone).

Use Expo Go to try the app. To run a shop with it, build an app file (see below).

## Try it in the browser

```bash
npm run web
```

It keeps your records too, in one tab at a time, and needs `localhost` or an `https` address. Once the
online version is open it goes on without the internet, but a reload needs it again. A
browser may clear its data, so keep real records on the phone. Reading barcodes with the camera needs
the internet in some browsers.

## People and PINs

- The owner sees and changes everything. Cashiers, added under Admin, People and PINs, can sell and look
  at products and past sales. They do not see costs, purchases, results or settings, and cannot change
  prices or cancel sales. The owner decides whether they may give a discount.
- After five wrong PINs a person has to wait, each time longer. The app locks after five minutes away.
- A cashier who forgets the PIN gets a new one from the owner. The owner needs the **recovery code** that
  was shown on the first start. Without it, the only way is to remove the app and load a backup file.
- PINs are kept as salted, slow hashes. A PIN keeps people out of the app; it does not encrypt the
  records on the phone, so use the screen lock of the phone too.

## Back up

Admin, Backup, **Make a backup file** puts all records and settings into one file. Send it to Google
Drive, your email or a computer. Do it at the end of every day: if the phone is lost, broken or cleared,
that file is all you have. Anybody who has the file can read your sales and costs. People and PINs are not in it.

**Load a backup file** is on the same page, and on the first start of a new phone. The file is checked
first, you see what is in it and what it replaces, and nothing changes until you confirm.

## Limits

- One phone, one shop. There is no server, so two phones do not share stock or sales.
- Receipts are not KRA eTIMS invoices, and the app sends nothing to KRA.
- There is one tax rate for all products.
- Profit is sales without tax, minus the cost of the goods. Rent, wages and lost stock are not taken off.

## Where the records are

The app uses `expo-sqlite`: it is part of Expo Go, so you can try the app on a phone without building it first.
The database used before (WatermelonDB) needs an app file of its own to keep anything on a phone.

Removing the app or clearing its data removes the records. Load a backup file to get them back.

Money is stored in whole cents. The tables are in `database/schema.ts`. To change them, add a new
step at the **end** of `migrations` and never edit a step that people already use: the app then
updates each phone and keeps its records, and still loads older backup files.

## Check your changes

```bash
npm test           # money, stock, sales, results, PINs, receipts, backups
npm run typecheck
npm run lint
```

## Put it online or build an app

- Browser version: `npx expo export --platform web` writes it to `dist/`. Put that folder on any
  static host with https, and let unknown addresses open `index.html`.
- App file for Android: `npx eas-cli build --platform android --profile preview` makes an `.apk` on
  Expo's servers and gives you a link to install it. It needs a free Expo account and asks a few
  questions the first time, such as the package name. An iPhone app also needs a paid Apple developer
  account. See <https://docs.expo.dev/build/setup/>.
- The records in Expo Go do not move by themselves: make a backup file there and load it in the app.

The Android and iPhone versions have been bundled, but not yet tried on a real phone. Please try the
camera, sharing, printing and the backup file there before you rely on them.
