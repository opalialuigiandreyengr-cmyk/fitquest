# Status

Update this file whenever a step is finished.

## Live now
- Google sign-in, open to everyone since 2 January 2027 (`INVITE_ONLY=1` in Vercel closes it again), six-step onboarding, editable profile.
- Safety-capped daily targets: calories, protein, water, steps.
- Five daily quests, XP, gold, levels, ranks E to S, stats, exact undo, all-clear bonus.
- Water log: a potion that fills and clears the water quest by itself.
- Weight log and a 7-day average trend chart. The main-quest mountain follows real weight.
- Five tabs (Quests, Log, Coach, Progress, Hero), custom SVG art and icons, opening scene.
- Installed from Safari on the owner's iPhone, where sign-in works.
- Meal log in the Log tab: about 80 Filipino and everyday foods in local portions, search in English
  or Filipino, half portions, and calories and protein for the day against the targets.
- Own foods, and corrected numbers for starter foods, are remembered on the hero's document
  (`foods`), so no new security rules need publishing.
- Reaching the protein target clears the protein quest by itself. Removing a food undoes it.
- Food numbers are estimates, compared with published ranges for only some dishes.
- Solid top edge, so iOS 26 and later stop blurring the top of the app. Confirmed on the owner's iPhone
  after adding the Home Screen icon again.
- Favorite and recent foods at the top of the food window. The plus button logs one in a single tap
  with last time's portions. Kept on the hero's document (`favoriteFoods`, `recentFoods`).
- Settings page (from the Hero tab) for the owner's OpenRouter key. It is checked with OpenRouter, saved
  encrypted, and can be checked, replaced or deleted. Shows free requests left and the training setting.
  The owner's real key works on their iPhone.
- AI meal estimate: type a meal in Add food, AI lists the foods, the owner checks and fixes them, then
  logs them. Foods it matches to the list use our numbers. Settings has a picker of today's free
  models. The owner says it works with real AI.
- Food photos: same screen, with an optional note. The phone shrinks the photo and drops its hidden
  location first, and it is never stored. A chosen model that can't see photos is swapped for
  Automatic. The owner says it works on their iPhone.

- App feel: an opening scene where the gate splits open, screens that slide, windows that slide up and
  away, press feedback, and pull down on a tab to refresh, which also loads a newer version if there is
  one. Settings is a phone-style list, with AI on its own screen and sign out moved there. The
  owner reported delay and a stuck loading bar, so the app now opens from a copy on the phone, tabs
  switch without loading a page, and the bar follows real steps. The owner says that fixed it.
- Coach chat in its own tab. Answers appear as they are written. The owner chooses what it sees: nothing
  (the start), goals, or goals and today's log. Name, email, health conditions, injuries and allergies are
  never added. Code, not the AI, answers
  self-harm messages with the 1553 hotline, warns about chest pain and fainting, and flags answers that
  suggest eating too little or risky methods. These checks look for known words, so they can miss things.
  The owner says it works with real AI.
- The coach can offer to log water or a meal as a card. Nothing is saved until the owner taps. Water is
  one tap. A meal opens the usual AI estimate to check first, which uses a second free request. A card
  works once, and only on the day it was offered. The owner says it works with real AI.
- Coach chats save to the account by themselves and can be reopened, also after signing out. Each person
  has 1 MB and up to 100 chats, shown in Past chats, where chats can be deleted. Nothing is deleted
  automatically. Messages about self-harm stay on the phone only. Chats live in `users/{uid}/chats` and
  `private/chats`, which the rules keep closed to browsers, so no new rules need publishing.
- Streaks on the Quests tab. A day counts with 3 daily quests or the 5-minute minimum quest. Every 7 days
  earns a shield (2 at most), which covers a missed day by itself. Losing a streak of 3 days or more
  brings a comeback quest worth 30 XP and 10 gold. Levels are never lost. Days before this was released
  don't count. Kept on the hero's document (`streak`), so no new rules need publishing.
- Workouts as a dungeon gate on the Quests tab. Each day has a guardian, and every finished set hits it.
  The plan follows the hero's goal, path, experience, equipment, session length, injuries and training days.
  A health condition limits it to gentle moves. Set and rest timers, swap, skip, and a fight that can be
  picked up later. Clearing it pays 15 XP and 10 gold, and clears the training quest. Once a day.
- Game effects: drifting mana, living monsters, slashes, damage numbers, quest-clear and level-up bursts.
  They follow the phone's Reduce Motion, unless the person picks for themselves with Settings, Game effects.
  The exercise figure always moves, because the movement is the instruction.
- The fight is drawn in a 2D anime style: flat colour, hard shadows and ink lines. Each character is one sharp picture
  that the phone bends live (`components/art/living.tsx`), so it moves at the screen's own rate. Measured in real time in
  desktop Chrome: 60 a second in the fight, also with the processor slowed 4 times. An iPhone in Low Power Mode caps near 30.
- The same anime style across the app: sign-in and opening scenes, a hero portrait for each path, night sky, potion, bowl,
  map, flame, crest, AI core, icons, panels and buttons. Quest cards are coloured by stat. Pictures are made by
  `node scripts/art/render.cjs <size> <names>`: characters 960, portraits 720, title and night 900, halls 800.
- Workouts follow the weight goal too. Losing: more cardio and shorter rests, with strength kept. Gaining: strength
  only, longer rests, more sets of fewer moves, and the person's own equipment first. The plan says why it was picked.

- Workout history and personal records on the Progress tab: totals, a 12-week map, every past gate with its sets, and
  the best single set of each move. The fight shows the best and celebrates beating it, but doesn't push anyone with a
  health condition. Records pay no extra XP. Totals and bests are kept on the hero's document (`feats`), and workouts
  from before are counted in with the first new one.

- Dumbbell weight in kg for each set of the four dumbbell moves. It is optional, remembered for next time, and warns
  about big jumps. Records put heavier first, then more reps. The first weight is a starting mark. Shown in the history.
  Backpack weight, bands and machines are not recorded, and a saved workout can't be edited yet.

- Main goal: lose weight, gain muscle or stay fit, chosen in onboarding, in Edit profile, or with Change on the Hero and
  Progress tabs (`/hero/goal`). It decides the training style; the goal weight decides the calories. Older heroes get the
  goal their goal weight points to, and are asked to confirm it.
- Body status: BMI from height and the latest weight, with the Asian adult ranges (healthy 18.5 to 22.9) and the healthy
  weights for that height. Hidden for pregnancy, breastfeeding and eating disorder history. It can't tell muscle from fat.

- Weekly boss on the Quests tab, Monday to Sunday, four in turn. Each cleared quest hits for 10, its weak habit (water,
  sleep, protein or steps) for 20, and a cleared gate or the easy quest adds 10. Undoing a quest takes its hit back.
  Winning pays 80 XP, 50 gold and a trophy, and waits until it is claimed. Losing costs nothing. The first one is sized
  for the days left in its week. Kept on the hero's document (`boss`), so no new rules need publishing.

- Rewards shop (`/hero/shop`, from the Hero tab or the gold count), kept by Master Hoot. Sells a streak shield for 120 gold,
  five auras that recolour the portrait and the blade, and real-life rewards the owner names and prices. Every purchase asks
  twice. A real-life reward can be undone on the same day. Kept on the hero's document (`shop`). Undoing a quest after
  spending its gold can take gold below zero, so nobody can make free gold.

- Weekly report (`/progress/report`, from the Progress tab): a score, the strongest habit and one to work on, a grid of the
  daily quests, workouts, streak days, meals, water and the 7-day average weight, Monday to Sunday, back to the first week.
  Made from the saved days by `lib/report.ts`, without AI. Today only counts for what is already cleared, and only whole
  weeks are compared. Calories and weight are left out for pregnancy, breastfeeding and eating disorder history.

- Calendar (`/progress/calendar`, from the Progress tab): a month at a time, coloured by how many quests were cleared, with a
  mark for gates. Tapping a day shows its quests, workout, meals, water and weigh-in, to read only. Calories and weight are
  left out for the same health flags as in the report.

- Sleep log on the Log tab: bedtime and waking time for last night on a 24-hour dial, starting from the times in the
  profile. 7 hours clears the sleep quest, and changing or removing the night takes it back. Kept on the day of waking up
  (`sleep` on the day's document), and shown in the weekly report and the calendar. Naps aren't counted.

- Mood check-in on the Log tab: one tap from Rough to Great and an optional note (`mood` on the day's document). No XP, so
  there is no reason to pretend. Shown in the calendar and the weekly report, which also compares mood with sleep and
  workouts over six weeks once there are three days on each side. Never sent to the coach. A note that sounds urgent, or
  four low days in a week, shows where to get help (`urgentNote` in `lib/coach.ts`).

- Body measurements (`/progress/body`, from the Progress tab): waist, chest, hips and arm in cm, with where to put the tape,
  a chart for each and a list to remove mistakes from. The waist also shows the aim of under half the height (the UK's NICE
  guidance). Kept on the hero's document (`measured`), so no new rules need publishing. Off for pregnancy, breastfeeding
  and eating disorder history. No XP for it.

- The exercise hunter (`components/art/move-figure.tsx`) has one-piece limbs, a face, hands, clothes and shoes, and is turned a
  little toward us. Hands and hair follow late, feet roll, and it breathes and blinks. The spine is a soft S, the
  weight drifts while standing, and `pace` lowers slowly and drives up fast. `StandingHunter` is the same
  hunter facing us, used by the measuring tape.

- Save my data (`/settings/export`): a spreadsheet with one row a day, and a full copy as JSON with the coach chats. Made on the
  phone from the server's records (`lib/export.ts`), so no route sends it out. The email and AI key are never included,
  and the spreadsheet leaves out body numbers where the app hides them. Phones get the share sheet, others a download.

- Fasting timer (`/log/fasting`, from the Log tab): 12, 14 or 16 hours, from now or the last meal. It stops counting at 16 hours,
  and the next fast has to leave 8 hours to eat, so fasts can't be joined. Off for every health flag and under a healthy
  weight; the server checks too. No XP, streak or praise for longer ones. Kept on the hero (`fasting`), limits in
  `lib/fasting.ts`.
- Reminders (`/settings/reminders`): daily quests at a chosen time, water (off for heart and kidney conditions) and the end of
  a fast, each with its own switch, plus a test. Nothing from 10 PM to 7 AM, and nothing private on the lock screen. Vercel's
  scheduler calls `api/tick` every 15 minutes, so they can be up to half an hour late. Vercel Schedules is in beta.
- Offline mode: the whole app opens without internet, with the phone's last copy of the data. A strip above
  the tabs says so. Settings shows when this version's copy is ready.
- Saving while offline: water, meals, quests, sleep, mood and workouts show at once, wait on the phone, and send by themselves, up
  to 7 days late. They count for the day they were made. Weight, measurements, fasting, the shop, boss rewards, own foods and
  anything with AI still need internet.
- Wardrobe in the shop: five blades (Kampilan, Fire kalis, Frost shard, Moon scythe, Dawn greatsword) and four outfits (Salakot
  wanderer, Wolf pelt, Eclipse plate, Sun regalia), next to the auras. Anything can be tried on before buying. They are drawn on
  the portrait and in every fight, and outfits also colour the exercise figure. They are for looks only and give no stats.
- Loading a full copy (`/settings/export`, and on the screen for making a hero): shows what the file holds, asks twice, and replaces the
  account's records. Every field is checked on the phone and again on the server (`lib/restore.ts`), and targets are worked out
  anew. Days go in parts, the hero last, and only then is anything else removed, so a lost connection can be tried again.
- Clear or delete (`/settings/erase`): clearing starts over at level 1 and keeps the profile, reminders and AI key. Deleting
  erases all records, the AI key and the sign-in, then signs out. Both need a typed word (`lib/account-server.ts`).
- Badges and titles (`/hero/badges`): ten families (streak, quests, full clears, gates, bosses, steps, water, protein, sleep, level) with
  four tiers each. They are worked out from the hero (`lib/badges.ts`), so undoing takes one back exactly. The counts are in `tally`,
  and older heroes get their days counted once. A note tells about a new one, and its title can be worn under the name. None are
  for weight, calories or fasting, and they give no XP or gold.
- Main story (`/quests/story`, and a card on the Quests tab): ten chapters told scene by scene. Every quest ever cleared is a
  lantern (`tally.quests`), and lanterns open chapters, so the road leads to the goal without ever counting kilos. A finished
  chapter pays 40 XP and 30 gold once, in order, and can be read again. Tala, the Idle King and five places were drawn for it.
- Exercise (a panel on the Log tab, and `/progress/activities`): twelve kinds typed in by hand (`/log/exercise`), with distance or gym sets
  where they fit, and walks, runs, hikes and rides recorded with GPS (`/log/record`). Recording shows distance, time, pace, the
  route on a real street map (OpenStreetMap, drawn in our own night colours) and each kilometre, can pause, and survives closing the app. Records show the farthest, and the fastest 1 and 5 km (not for
  anyone with a health flag). 10 minutes or more pays 20 XP and 5 gold once a day. Walks and runs can clear the steps quest.
- Share a walk, run or ride as a picture: a button on each recorded one. The picture has the street map, only the line, or no route, with
  the distance, time, pace, date, level and hunter. About 250 m around the start and the end are hidden unless turned off.
- Workouts that get harder: each move has its own number (`lib/growth.ts`). Finished twice in a row, it goes up a small step; short twice in a
  row, it comes down. After a gate the owner can say Easy, Just right or Too hard, and sees next time's numbers before claiming. Beginners
  open lunges, push-ups and mountain climbers by getting stronger. At 12 reps with a dumbbell it suggests a heavier one. After three weeks
  away everything starts lower. With a health condition it only ever gets easier. Changing the experience level starts over.
- The coach can see the last 7 days, if the owner picks that (`SHARE.week` in `lib/coach.ts`): workouts and how they felt, exercise, sleep,
  the streak, today's gate, and food and water totals. Moods, notes, routes and clock times are never sent. Calorie totals of past days
  are left out for pregnancy and eating disorder history. The owner says it works with real AI. Asking about the week without sharing it
  shows a one-tap offer to share and ask again (`needsWeek`).
- The coach can offer other training days or another workout length as a card (`lib/plan-change.ts`). It shows what it is now, changes only
  on a tap, and can be changed back the same day. From 1 to 6 days and 10 to 60 minutes. With a health condition, more training is never
  offered. Not yet tried with real AI.
- Character and colors, in Settings. The hero is drawn as a woman or a man everywhere: portraits, fights, outfits and the exercise figure.
  It follows the profile until someone chooses (`lib/look.ts`), and changes no target. Four app colours: blue, pink, violet and green.
  The choice is saved in the account.
- Rest today, on the Quests tab on training days or as a card from the coach (`[REST TODAY]`). It swaps today's training quest for the
  stretching one (`rest` on the day's document, `setRest` in `lib/quests.ts`) and the gate follows. It pays nothing by itself, can be taken
  back until either is done, and never changes the training days.
- AI tips in the weekly report (`lib/tips.ts`), for this week and last week, only after a tap: what went well, and one small thing to try.
  The AI gets the totals the screen lists under "What the AI gets", and no weight, calories, foods, mood or name. Code refuses tips with
  made-up numbers, weight, calories, fasting or anything risky, and asks once more. Kept on the phone only. Not yet tried with real AI.

## Next, in small steps
What is left of the plan, in the suggested order:
1. Typing in a step count.
2. Carbs and fat for meals.
3. A final check of the whole app, then testers. Other ideas: badges for distance.

## Not done or not tested
- Many players at once. Firebase's free plan stops for the day when its limits are reached, for everyone. There is no limit per person on
  how often someone saves, and no admin screen.
- Deleting the sign-in on the live project. It was tested with the emulator. If Firebase ever refuses, the records are still
  deleted and the app says the sign-in stayed.
- Reminders on a real iPhone. Apple's and Google's push services can't be reached from a test, so a pretend one stands in.
- GPS on a real iPhone. It was tested with pretend places. Web apps get no GPS while the phone is locked, so the screen must stay on.
- The graphics, tab spacing and chart were tested in desktop Chrome and a simulated iPhone size.
  Only the owner can confirm them on the real phone.
- Old quest hints stay until midnight, because each day's quests are saved once the day starts.
