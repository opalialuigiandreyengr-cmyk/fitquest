# FitQuest: a fitness RPG to build discipline and lose weight in 2027

This is the plan the owner approved on 2027-01-01. For what is built so far, see STATUS.md. The owner asked for baby steps, so the build order below is now followed in smaller pieces.

**How it plays**
- Onboarding creates your hero from your real data: age, height, weight, goal, diet, injuries, equipment and schedule.
- Each day brings 3-5 quests fitted to you (workout, steps, protein, water, sleep), plus weekly bosses and a long main story toward your goal weight.
- Quests give XP and gold. Levels raise STR, END, AGI, VIT and WIS, and unlock ranks E to S, titles, gear and badges.
- XP rewards what you do, never the number on the scale, so a normal weight jump can't punish you.
- Discipline system: streaks, an easy "minimum quest" for bad days, earned streak shields, and a comeback quest instead of losing levels.
- Gold buys gear or real-life rewards you set yourself, such as a movie night.

**What you can track**
- Meals: take a photo or type it, AI estimates calories and macros, you correct and confirm, then it saves. Also manual entry, favorites and recents.
- Filipino food first: a starter list of common dishes (adobo, sinigang, pancit, silog meals) in local portions like 1 cup rice, so AI isn't needed for everyday meals. Values are estimates you can edit.
- Water (one tap), weight with trend line, body measurements, steps, sleep and mood. Steps and sleep are typed in, since a PWA can't read Apple Health or Health Connect.
- Workouts: plans for home or gym, exercise instructions, set and rest timers, personal records, and harder targets as you improve.
- Added by me: fasting timer, weekly AI report, charts, calendar history, reminders, offline logging and data export.

**AI coach**
- Chat knows your stats, quests, meals and progress. It can log food or water, swap a quest or adjust your plan, and asks before changing anything.
- Safety limits live in code, not just the prompt: a calorie floor, a sensible weekly loss rate, and advice to see a doctor for pain or medical issues.

**How it's built**
- Next.js, TypeScript and Tailwind on Vercel, installable as a PWA. Mobile first, English, metric units, Philippine time for daily resets.
- Hunter System look: dark background, glowing blue panels, "System" quest alerts, rank-up animations. Original art and wording, not copied from any anime.
- Firebase Auth (Google sign-in) and Firestore, with rules so each user can read only their own data. XP is awarded on the server so it can't be faked or counted twice.
- Ready for others later: every account is separate from day one. Sign-up starts limited to your email, and you add testers when ready.
- OpenRouter for AI. You paste your API key in Settings; it is encrypted on the server and never shown again. Other users bring their own key.
- A model picker in chat lists OpenRouter's current free models, refreshed automatically because the list changes. Today there are 15 free entries, and all 15 list tool support, which the coach needs to log things.
- Food photos have their own model setting, since only 6 of those 15 accept images. Default candidates are Gemma 4 31B and Nemotron 3.5 Super VL; I'll test both on Filipino food before choosing.
- Free limits: 20 requests a minute and 50 a day, or 1,000 a day after buying $10 in credits once. One chat message can use 2 or more requests. The app shows your usage and suggests another model if one fails.
- Quests, XP and manual logging never depend on AI, so the app still works when the limit is reached.
- Free models can be less accurate, and some providers may keep or train on what you send. The app will say so before first use, and never sends your name or email.
- Food photos are analyzed, then discarded, because Firebase lists Storage as not applicable on its free plan.
- Push reminders run at set times each day. Vercel's free plan allows each job once a day and may fire up to an hour late. iPhone needs the app added to the home screen.

**Build order, each step usable and tested**
1. Design, sign-in, onboarding, hero profile and database rules.
2. Quests, XP, levels and streaks, with meal, water and weight logging. You can start using it here.
3. AI food analysis and coach chat.
4. Workouts, bosses, rewards shop, charts and weekly report.
5. Reminders, offline mode, final testing and Vercel deployment.

**Needed from you:** a Firebase project, a Vercel account and your OpenRouter key. Type the key into the app's Settings, not into this chat. I'll guide you through each.

**Decided:** OpenRouter free models with a picker, Hunter System style, you first and others later, English, Philippines-based.

Sources: [Firebase pricing](https://firebase.google.com/pricing), [Vercel cron limits](https://vercel.com/docs/cron-jobs/usage-and-pricing), [OpenRouter limits](https://openrouter.ai/docs/faq), [OpenRouter free models](https://openrouter.ai/collections/free-models)
