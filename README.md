# Miss Milolo money

Tracks what Miss Milolo Cuisine spends and sells, for the food truck and for catering. *Tolambaka kaka.*

- **Home**: gain, sales and spending for today, this week and this month, how customers paid, reminders, next jobs.
- **Catering**: guests, what they asked for, prep time and when to start, price, payments, costs and gain for each job.
- **Truck**: food truck sales and expenses.
- **Stores**: the places where food is bought. Only the admin changes this list.
- Receipt photos on expenses, kept in Firebase Storage.
- People create an account with an email or Google, confirm the email, and the admin lets them in. Each device then opens with a 4-digit PIN. The PIN only locks that screen; the account protects the data.

## Run it

```
npm install
npm run dev
```

Without Firebase settings the app shows sample numbers and keeps nothing.

## Connect Firebase

1. In the [missmilolocuisine project](https://console.firebase.google.com/project/missmilolocuisine/overview), add a Web app.
2. Turn on **Authentication > Google** and **Email/Password**, **Firestore**, and **Storage**. Storage needs the pay-as-you-go Blaze plan. It includes free usage in us-central1, us-east1 and us-west1, so pick one of those and set a budget alert.
3. Copy `.env.example` to `.env.local` and fill in the API key and app ID. Check that the other values match what Firebase shows.
4. Publish: `npx firebase login`, then `npm run deploy`. This also publishes the security rules and lets Storage read the team list, which the photo rules need.
5. In Firestore, create a collection `members` with one document for the first admin: the document ID is their email in lowercase, with a text field `role` set to `admin`. Everyone else creates an account in the app and asks to join, and the admin lets them in from the account button at the top right.

This repository is public. Never commit receipts, exports or service account keys.

## Check it

```
npm test             # money, dates and totals
npm run test:rules   # who can read and write (needs Java 25)
npm run dev:local    # try the app with sign-in and saving, all on this computer
npm run build
```

The logo is in `src/assets`, colours are in `src/theme.css`.

If the build tools are blocked on a computer, `npm run deploy:prebuilt` publishes the copy in `prebuilt/`. Refresh that copy with `sh scripts/make-prebuilt.sh` after changing the app.
