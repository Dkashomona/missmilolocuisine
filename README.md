# Miss Milolo money

Tracks what Miss Milolo Cuisine spends and sells, for the food truck and for catering. *Tolambaka kaka.*

- **Home**: gain, sales and spending for today, this week and this month, how customers paid, reminders, next jobs.
- **Catering**: guests, what they asked for, prep time and when to start, price, payments, costs and gain for each job. The admin writes packages with a price, and a job can start from one. Quotes, invoices and receipts are made as PDFs with the logo. A phone attaches the PDF in its share screen; a computer saves it and opens WhatsApp or email with the message. A calendar shows which days are free, asked for, booked or not available, and the job form warns about a day that is taken.
- **Truck**: food truck sales and expenses.
- **Stores**: the places where food is bought. Only the admin changes this list.
- **Reports**: sold and spent by day, week, month, 3 months or year, for the truck, catering or both.
- **Bank check** (admin only): type what is in the bank, in cash and in the apps. The app compares it with what was made since the last count, takes off fees and money taken out, and shows what is still missing.
- **Export**, on the Reports page: the sales or the expenses of the chosen time as a file for Excel.
- Sales tax for catering: the admin sets the rate, and each job can use it or not.
- Tap a total to see the sales and expenses behind it, and tap one of those to open it with its receipt.
- Reports, Bank check: money that is not from catering or the food truck is typed in with its source, its day and where it is. It is never counted as a sale.
- Reports, Items: every item that was on a receipt or was said, by item and by store, with the last price at each store and where it costs less. Stores are only called cheaper when the size is known.
- Receipt photos on expenses, kept in Firebase Storage.
- People create an account with an email or Google, confirm the email, and the admin lets them in. Each device then opens with a 4-digit PIN. The PIN only locks that screen; the account protects the data.

## Run it

One Expo app for iPhone, Android and the website.

```
npm install
npx expo start
```

If Windows blocks files during the install, use `npm install --omit=dev`: it leaves out the tools for tests and publishing.

Press `w` for the website, or scan the code with the phone. The phone needs Expo Go for SDK 58, or a development build. Without Firebase settings the app shows sample numbers and keeps nothing.

After changing `.env.local`, start once with `npx expo start --clear`, because the settings are remembered from the last run.

## Connect Firebase

1. In the [missmilolocuisine project](https://console.firebase.google.com/project/missmilolocuisine/overview), add a Web app.
2. Turn on **Authentication > Google** and **Email/Password**, **Firestore**, and **Storage**. Storage needs the pay-as-you-go Blaze plan. It includes free usage in us-central1, us-east1 and us-west1, so pick one of those and set a budget alert.
3. Copy `.env.example` to `.env.local` and fill in the API key and app ID. Check that the other values match what Firebase shows.
4. Publish: `firebase login`, then `npm run deploy`. This also publishes the security rules and lets Storage read the team list, which the photo rules need.
5. In Firestore, create a collection `members` with one document for the first admin: the document ID is their email in lowercase, with a text field `role` set to `admin`. Everyone else creates an account in the app and asks to join, and the admin lets them in from the account button at the top right.

Publishing from GitHub: press **Run workflow** on the [Publish the website](https://github.com/Dkashomona/missmilolocuisine/actions/workflows/deploy.yml) page. The owner of the Firebase project allows it once by running `scripts/allow-github.sh` in Google Cloud Shell. No key is stored.

This repository is public. Never commit receipts, exports or service account keys.

## Check it

```
npm test             # money, dates, totals and the PIN
npm run test:rules   # who can read and write (needs Java 25)
npm run dev:local    # try the app with sign-in and saving, all on this computer
npm run build        # the website, in dist/
node scripts/make-preview.mjs   # the website with sample numbers, as one file
```

The PDF is drawn in `src/pdf.ts`. Colours and buttons are in `src/ui.tsx`, the logo and background in `assets/`. Files ending in `.native` are the phone version of the file next to them.

## Not on phones yet

- Google sign-in: it needs a native Google library and a development build. Email and password work.
- Changes made without signal are kept only while the app stays open. The website keeps them after closing too.
- Before the App Store: account deletion inside the app, and a private sign-in option next to Google.

## App Store

`eas.json` builds the iPhone app on Expo's servers. The Firebase settings are not in this repository, so they are sent once with `npx eas-cli env:push production --path .env.local`; a store build stops without them. The pages Apple asks for are in `public/privacy` and `public/support`. People can delete their account in the app, are asked before Google reads a photo or recording, and can look around with sample numbers without an account.
