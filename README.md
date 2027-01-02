# FitQuest

A fitness app that plays like an RPG. Real workouts, meals and habits level up your hero.
Installable web app (PWA) built with Next.js, Firebase and Vercel.

**Status:** early. Sign-in, onboarding, safe daily targets, daily quests, XP, levels, water, weight and meal tracking work.
Next: the AI coach, workouts and reminders.

## Try it without a Firebase project

Needs Node 22+, the Firebase CLI (`npm i -g firebase-tools`) and Java 21+ (Android Studio's copy is found automatically).

```bash
npm install
npm run dev:local
```

Open http://localhost:3000. Sign-in uses a pretend Google account, and data is erased when you stop it.

## Connect a real Firebase project

1. Create a project at https://console.firebase.google.com (the free Spark plan is fine).
2. **Authentication > Sign-in method:** enable Google.
3. **Firestore Database:** create a database in production mode. `asia-southeast1` (Singapore) is close to the Philippines.
4. **Project settings > General > Your apps:** add a web app and note its config values.
5. **Project settings > Service accounts:** generate a new private key. This file is a secret. Never commit or share it.
6. Copy `.env.example` to `.env.local` and fill it in. To turn the key file into one line:
   `node -p "fs.readFileSync('path/to/key.json').toString('base64')"`
7. Publish the security rules: `firebase deploy --only firestore:rules --project YOUR_PROJECT_ID`
8. Run `npm run dev`.

## Deploy to Vercel

1. Import this repository in Vercel and add the same variables from `.env.local`.
2. In Firebase, add your Vercel domain under **Authentication > Settings > Authorized domains**.

Anyone with a Google account can play. To close it, set `INVITE_ONLY` to `1` and list who may stay in `ALLOWED_EMAILS`.

## Checks

```bash
npm test            # targets, levels, validation
npm run test:rules  # database security rules
npm run typecheck
```

Calorie and nutrition targets are estimates from standard formulas, not medical advice.
