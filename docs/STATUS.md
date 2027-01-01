# Status

Update this file whenever a step is finished.

## Live now
- Google sign-in with a guest list, six-step onboarding, editable profile.
- Safety-capped daily targets: calories, protein, water, steps.
- Five daily quests, XP, gold, levels, ranks E to S, stats, exact undo, all-clear bonus.
- Water log: a potion that fills and clears the water quest by itself.
- Weight log and a 7-day average trend chart. The main-quest mountain follows real weight.
- Four tabs (Quests, Log, Progress, Hero), custom SVG art and icons, loading screen.
- Installed from Safari on the owner's iPhone, where sign-in works.

## Next: meal log (suggested to the owner, not started)
- Goes in the Log tab: starter list of Filipino foods (adobo, sinigang, pancit, silog meals, rice)
  in local portions such as 1 cup rice, plus adding your own food, favorites and recents.
- Show calories and protein for the day against the targets.
- Reaching the protein target clears the protein quest, the way water does. That needs a `goal`
  on the protein quest in `lib/quests.ts`; copy the pattern in `lib/water.ts`.
- Food values are estimates: say so, and let the owner edit them.

## After that, in small steps
1. AI food photos and the coach chat through OpenRouter, in its own tab (details in PLAN.md).
2. Streaks: minimum quest for bad days, earned shields, comeback quest.
3. Workouts with timers and personal records, weekly bosses, rewards shop.
4. Weekly report, calendar history, sleep, mood, body measurements, fasting timer, data export.
5. Reminders and offline mode (service worker).

## Not done or not tested
- No service worker yet, so the app needs a connection.
- The graphics, tab spacing and chart were tested in desktop Chrome and a simulated iPhone size.
  Only the owner can confirm them on the real phone.
- Old quest hints stay until midnight, because each day's quests are saved once the day starts.
