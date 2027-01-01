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
- Meal log in the Log tab: about 80 Filipino and everyday foods in local portions, search in English
  or Filipino, half portions, and calories and protein for the day against the targets.
- Own foods, and corrected numbers for starter foods, are remembered on the hero's document
  (`foods`), so no new security rules need publishing.
- Reaching the protein target clears the protein quest by itself. Removing a food undoes it.
- Food numbers are estimates, compared with published ranges for only some dishes.
- Solid top edge, so iOS 26 and later stop blurring the top of the app. Needs the Home Screen icon
  removed and added again once. Not yet confirmed on the owner's iPhone.

## Next: a small follow-up to suggest
- Recents and favorites in the food window, so everyday meals take one tap. Each logged meal already
  stores its `foodId` for this.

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
