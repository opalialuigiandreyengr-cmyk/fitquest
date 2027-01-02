@AGENTS.md

# FitQuest

A fitness app that plays like an RPG, for losing weight by building discipline. Real habits give XP.
Live at https://fitquest-ebon.vercel.app. Read `docs/STATUS.md` (built, next) and `docs/PLAN.md`
(full approved plan) before starting work.

## Working with the owner
- Not a developer. Use plain English, and give exact clicks for anything they must do.
- Baby steps: build one small feature, test it, ship it, say what to check, then suggest the next.
- Main device is an iPhone with the app on the Home Screen. To update, they pull
  down on a tab, or close and reopen it.
- Based in the Philippines: English, metric units, local food, days that roll over in Asia/Manila.
- Wants high-quality custom SVG art and a dark "hunter system" HUD look. Keep all art original.
- Be honest about what was tested and what wasn't.

## Stack
Next.js 16 App Router, React 19, TypeScript, Tailwind 4, Firebase Auth and Firestore, Vercel (sin1).

## Commands
- `npm run dev:local` runs the app with Firebase emulators and a pretend Google login. No keys needed.
  Needs Java 21+ and `npm i -g firebase-tools`. Newer firebase-tools want Java 25; version 14 runs on 21.
- `npm run prod:local` is the same with a finished build. `tests/e2e/offline.cjs` needs it, because development builds keep no offline copy.
- `npm test`, `npm run typecheck`, `npm run build`
- `npm run test:rules` tests the security rules in the emulator. Stop `dev:local` first (same port).
- `node tests/e2e/quests.cjs`, `water-tabs.cjs`, `weight.cjs`, `history.cjs`, `dumbbells.cjs`, `goal.cjs`, `boss.cjs`, `shop.cjs`, `report.cjs`, `calendar.cjs`, `sleep.cjs`, `mood.cjs`, `body.cjs`, `export.cjs`, `restore.cjs`, `badges.cjs`, `story.cjs`, `exercise.cjs`, `fasting.cjs`, `reminders.cjs`, `gate.cjs`, `harder.cjs`, `streak.cjs`, `meals.cjs`, `favorites.cjs`,
  `settings.cjs`, `ai-meal.cjs`, `ai-photo.cjs`, `native.cjs` drive Chrome while `dev:local` runs.
- `npm run dev` uses the REAL database. Never run tests against it.

## How it fits together
- The browser only reads its own Firestore data. Every write goes through `app/api/*`, which checks
  the ID token and, when closed with `INVITE_ONLY`, the guest list (`withCaller` in `lib/server.ts`) and uses a transaction.
- `users/{uid}`: profile, targets, progress, startWeightKg, startedOn, foods (own and
  corrected), favoriteFoods, recentFoods, feats, shop, boss, streak, measured, fasting, reminders, tally, badges, story. `users/{uid}/days/{YYYY-MM-DD}`:
  that day's quests, done list, drinks, meals, workout, sleep, mood and acts. `users/{uid}/weights/{YYYY-MM-DD}`: kg.
- Rules in `lib/` are pure functions with unit tests: `targets.ts`, `quests.ts`, `water.ts`, `weight.ts`,
  `meals.ts`, `foods.ts` (starter food list). `crossTarget` in `quests.ts` lets a tracker clear its quest.
- `lib/day-server.ts` changes today and the hero together. Use it for anything that can clear a quest.
- `components/game.tsx` shares live state across tabs. Everything logged for a day goes through `keep` in `lib/outbox.ts`, which
  holds it on the phone until the server has it. `lib/changes.ts` shows it at once with the same pure functions as the server, so a
  new kind of entry must be added there, be safe to send twice, and accept `late`.
- AI keys: `users/{uid}/private/ai`, sealed by `lib/secret.ts` with a key derived from the Firebase service
  account, so changing that account's key means entering AI keys again. Use `loadAi` in
  `lib/ai-server.ts` on the server only. Local runs use `tests/e2e/fake-openrouter.cjs`.
- AI calls go through `ask` in `lib/openrouter.ts`, which refuses any model that isn't free. Send only what
  the feature needs, never the name, email or profile. AI answers are untrusted: check every field in
  code (`lib/estimate.ts`), and save nothing until the owner confirms.
- Photos go through `shrinkPhoto` in `lib/photo.ts`, which also removes their location. Never store them.
- The coach streams through `askLive`. `about` in `lib/coach.ts` is the only place that decides what it is
  told, and the safety checks there run in code. Keep both covered by `tests/unit/coach.test.ts`.
  Each choice in `SHARE` is what the owner agreed to, so never make one send more: add a new choice. Moods, notes, routes, clock times
  and hints at a health condition never go out.
- AI tips in the weekly report: `tipFacts` in `lib/tips.ts` is the only place that decides what is sent, and the screen shows the same lines.
  `readTips` refuses unsafe or made-up answers. Water and protein stay out where a doctor may limit them.
- The coach never saves. It writes `[LOG WATER 500]` or `[LOG MEAL ...]`, `readCards` turns that into a card,
  and only the owner's tap saves. `[PLAN DAYS ...]` and `[PLAN MINUTES ...]` work the same way (`lib/plan-change.ts`), and never offer more
  training to someone with a health condition.
- Reminders: `dueNow` in `lib/reminders.ts` decides what is sent. `runClock` in `lib/push-server.ts` marks each one before sending,
  so nothing goes twice. Phones are in `users/{uid}/private/push`. The push keys come from the Firebase service account, so
  changing that account's key means turning reminders on again. `public/sw.js` shows them; it must always show something.
- Badges are derived in `lib/badges.ts`, never given by hand. Their ids are saved, so never reuse one, and never add one for weight,
  calories or fasting. `changeToday` keeps `tally`. Medals are in `components/art/medal.tsx`.
- The main story is in `lib/story.ts`. Chapters are finished in order and saved as a count, so never reorder or remove one. Keep weight,
  calories and shame out of its words. Its places are `SCENE` in `sculpt.glsl`.
- Exercise outside the quests is `acts` on the day (`lib/activity.ts`). `active`, its minutes, must always go with it: the history asks for
  days by it. It pays once a day, never for distance or speed. `lib/track.ts` turns GPS readings into distance, and `lib/recorder.ts` runs
  outside the screens and keeps the recording on the phone. Routes are private: never send them to the coach or a log.
- Street maps are MapLibre with OpenStreetMap data from OpenFreeMap (no key), styled in `lib/map-style.ts` and shown by
  `components/route-map.tsx`. The map server only learns which area is looked at. `RouteArt` takes over when it can't load. Keep the
  credit visible and under the map. `exercise.cjs` needs `tiles.openfreemap.org` to be reachable.
- The picture for sharing a walk is drawn on the phone in `components/art/walk-picture.ts`, never sent to our server. `hideEnds` in
  `lib/share-route.ts` leaves out the start and end, often home. Keep that on unless the owner of the walk turns it off, and keep the
  name, note and start time out of the picture. `components/sheet.tsx` is the full-screen window for new features.
- A new field on the hero or a day must also be added to `lib/restore.ts`, or loading a full copy drops it. `clearRecords` in
  `lib/account-server.ts` lists what stays after clearing, and new subcollections must be cleared there too.
- Offline: `public/sw.js` keeps one full copy of the app per version, `lib/offline.ts` lists the screens (add new ones there), and
  `lib/online.ts` knows if FitQuest can be reached. Pages must stay static, with no personal data in their HTML. The data is Firestore's own copy.
- `lib/streak.ts` works out streaks. `changeToday` updates them, so every change to a day must go through it.
- `lib/workout.ts` holds the moves and picks the day's workout. Each move lists what it strains, and
  `gentle` ones are the only ones shown to someone with a health condition. Set these with care on new moves.
- `lib/growth.ts` makes each move harder or easier after a workout (`feats.next`), and `aimFor` in `lib/workout.ts` reads it. Never let it
  push anyone with a health condition past the starting amount, and never pay XP for bigger numbers. A new move that is too much for
  beginners can name what `opens` it.
- `lib/feats.ts` works out totals and personal records. They live on the hero (`feats`), so the history only loads the weeks it shows.
- `components/gate-run.ts` is the fight's state (kept on the phone), `gate-battle.tsx` its screen.
- Big game effects go under `:where(html[data-effects="full"])` in `globals.css`, or check `fullEffects()` (`lib/effects.ts`).
- Pictures in `components/art/pictures` are made from `scripts/art/sculpt.glsl`. Change that, not the pictures.
  Run `render.cjs 960 hunter hunter-wolf blade-kalis` for the hero from behind and blades, and `720` for portraits. A blade lies
  under the body as its own picture, so any blade fits any outfit. New gear needs an entry in `lib/shop.ts` and its pictures.
- Style: 2D anime. Flat tones with hard edges, ink outlines (`#070a1e`), no soft gradients on objects. `Living` moves a picture.
- Decorative frames use `overflow: clip`. With `hidden`, a tap can scroll the picture inside and get lost.
- The top bar colour `#0e1d47` must match in `.top-rail`, `.sheet-head` and `.sub-head`.
- Moving, see-through layers must start below the top of the screen (see `.backdrop`), or iPhones blur it.
- `components/coach-chat.ts` holds the open chat. Call `keep()` after every finished change, and it saves to the
  phone and the account. `lib/chats.ts` has the limits and joins copies from two devices.
- `settings.cjs`, `ai-meal.cjs`, `ai-photo.cjs`, `coach.cjs`, `coach-log.cjs`, `rest.cjs`, `tips.cjs` and `coach-history.cjs` share one pretend OpenRouter port, so run them one
  after the other.
- `components/session.tsx` alone decides where someone may be and shows the opening scene (`splash.tsx`).
- Every page is wrapped in `SubScreen`, and its links carry `transitionTypes`: `push` or
  `pop`. The five tabs live in `components/tabs` and switch with `openTab`, without loading a page. Motion is in `globals.css`. Put `:hover` styles inside
  `@media (hover: hover)`, or they stick after a tap on a phone.
- Firestore keeps a copy on the phone so the app opens at once. Always sign out with `leave` in
  `lib/client.ts`, which removes it.
- Art is in `components/art`, icons in `components/icons.tsx`, HUD styles in `app/globals.css`.

## Rules to keep
- Safety limits live in code: calorie floor, maximum deficit, healthy goal weight, 6 L water stop, and
  special handling for pregnancy, eating disorders, heart, kidney and diabetes. The AI coach must
  never be able to bypass them.
- XP rewards actions, never the number on the scale. Rewards must be idempotent and exactly undoable.
- AI will use OpenRouter free models with the user's own key, encrypted on the server and never sent
  back to the browser. Quests and manual logging must keep working without AI.
- The repository is PUBLIC. Never commit keys, `.env.local`, emails or health data.

## Lessons already learned
- `firebase-admin` must stay in `transpilePackages`. Without it, API routes fail on Vercel with an
  empty 500, because its `jose` dependency is ESM-only.
- Ordering by document ID newest-first needs a Firestore index. Filter by date, oldest first.
- New subcollections need a read rule in `firestore.rules`, and the rules must be published
  separately: `firebase deploy --only firestore:rules --project fitquest-c142f`. A Git push does not
  do it. Without Firebase access, ask the owner to paste the file into Firestore > Rules and Publish.
- Put braces around `scrollTo` and similar in effects. New browsers return a promise, which crashes React.
- API saves use `keepalive`, so a tap survives closing the app.
- iOS 26+ blurs the top of installed apps. Never go back to `black-translucent`, and keep an opaque,
  full-width fixed or sticky box at the top of every screen and full-screen window (`.top-rail`,
  `.sheet-head`). iOS reads the status bar style only when the icon is added to the Home Screen.
- The `box-shadow` and reduced inset on `.tab-bar` are deliberate, for the iPhone home bar.

- The top of a window must touch the top of the screen. A margin on a `.sheet` leaves a gap, and the blur
  comes back. `meals.cjs` checks this.

- Anything that shows progress must still move with Reduce Motion on, and must follow real steps.

## Shipping
- Vercel deploys `main` automatically. A branch or pull request is not live until merged to `main`.
- Google sign-in only works on approved domains, so it fails on Vercel preview links.
- Before shipping: unit tests, typecheck, build, the matching browser test, and a look at screenshots.
- Colours: write a blue as `var(--x0a1738)`, named after its value in the blue theme, then run `node scripts/art/themes.cjs`. A plain hex blue
  stays blue in the pink theme. Water, gold, danger, stats, ranks and guardians keep their own colours on purpose.
- The hero is drawn twice, as a man and as a woman (`FORM` in `scripts/art/sculpt.glsl`, files named `her-`). New gear needs both.
