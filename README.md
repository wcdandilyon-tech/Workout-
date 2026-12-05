# RepMap: workouts, water and weight

A simple fitness app that still goes deep. You tap the muscles you trained on a body map, log cardio, track water and weight, get food ideas for your goal, and receive reminders that keep you on track.

It's a **Progressive Web App**. It runs in the browser, installs to your phone's Home Screen like a normal app, works offline and keeps all data private on your device. You don't need an account or an app store.

## Features

**Train: the muscle map**
- A front and back body map. Tap any muscle (chest, lats, quads and so on) to see exercises for it, with form tips.
- Log sets as reps × weight, reps only, or timed holds. The logger fills in what you did last time.
- The map colours each muscle by **recovery**: worked in the last 24 h, recovering, almost ready, or ready. A second mode shows **sets in the last 7 days**.
- A "Fully recovered" list suggests what to train next.
- There are 90+ built-in exercises, and you can add your own.
- **Cardio:** walk, run, cycling, swim, rowing, HIIT, stairs, jump rope and more, with duration, effort and distance. Calories are estimated from your weight.
- A rest timer and **personal-record detection** that celebrates a new PR with confetti.

**Fuel: food and water**
- Daily calorie, protein, carb, fat, fiber and water targets. They come from your body stats, activity level and goal: build muscle, lose fat, lose fat while keeping your gains, or feel good.
- Meal ideas for breakfast, lunch, dinner, snacks, pre-workout and post-workout, chosen to fit your goal, with macros and ingredients. Tap "I ate this" to log one.
- Water tracking with one-tap glass and bottle buttons. Your goal goes up on training days.
- Feel-good foods, smart swaps and tips for your goal.

**Progress**
- A weight chart with a 7-day trend line, your goal line, weekly and total change, and BMI.
- A 12-week workout calendar plus week, day and water streaks.
- Muscle balance: sets per muscle this week compared with a 10-set target.
- Weekly cardio minutes compared with the 150-minute guideline.
- Personal records, 20 badges and your full workout history.

**Apple Fitness sync (iPhone)**
- Brings your **Move** calories, **Exercise** minutes, **steps** and smart-scale **weight** from Apple Health into RepMap. You see them on the Today screen.
- A closed Exercise ring (30+ minutes) can count as a workout day toward your weekly goal and streaks. You can turn this off.
- Exercise minutes raise your water goal for the day, and a weigh-in from a smart scale is logged for you unless you already logged one.

**Reminders and motivation**
- Workout reminders on the days and time you choose. They tell you which muscles are recovered.
- Water breaks across the day, which stop once you hit your goal.
- A healthy food idea at breakfast, lunch, snack and dinner times.
- A post-workout refuel reminder.
- Weigh-in reminders, a daily motivational quote and an optional bedtime wind-down.
- **Add to calendar:** exports your reminders as a calendar file, so your phone alerts you even when the app is closed.

## Install it on your iPhone

1. Open the app's web address in **Safari**. Once GitHub Pages is on, that's `https://wcdandilyon-tech.github.io/Workout-/` (see *Hosting* below).
2. Tap the **Share** button, then **Add to Home Screen**.
3. Open **RepMap** from your Home Screen and finish the quick setup.
4. Go to **Me → Reminders → Turn on reminders** and allow notifications.
5. Optional, but recommended: tap **Add to calendar**, open the downloaded file and tap **Add All**.

On Android, open the link in Chrome and choose **Install app**.

### How reminders work (and their limits)

Phones pause web apps soon after you leave them. RepMap sends notifications when a reminder comes due while the app is open, or as soon as you return to it. For alerts that arrive even when the app is fully closed, use **Add to calendar**. It puts your workout, meal-idea, weigh-in and motivation reminders into your phone's calendar, with alerts. Download the file again every month or so to get fresh meal ideas and quotes.

## Link Apple Fitness

Apple only lets App Store apps read Health data directly, so RepMap uses a small Apple Shortcut as a bridge. You build it once (about 3 minutes). The same steps are in the app under **Me → Apple Fitness**.

1. In the **Shortcuts** app, tap **+** and name the shortcut **RepMap Sync**, spelled exactly like that.
2. Add **Find Health Samples**: set the type to **Steps** and the filter to **Start Date is Today**. Under **Show More**, set **Group By** to **Day**.
3. Add three more of the same action for **Active Energy**, **Exercise Minutes** and **Weight**.
4. Add a **Text** action containing:
   ```
   RepMap Health
   steps:
   move:
   exercise:
   weight:
   ```
   After each colon, insert the matching Health Samples result. Steps goes after `steps:`, Active Energy after `move:`, Exercise Minutes after `exercise:` and Weight after `weight:`. If you can pick a detail, choose **Value**.
5. Add **Copy to Clipboard** at the end and tap **Done**.

To sync, tap **Sync** in RepMap. The shortcut runs and copies today's numbers. Switch back to RepMap, tap **Paste from shortcut**, then tap the **Paste** bubble. RepMap ignores an old copy left on the clipboard from an earlier day. If you use RepMap in Safari instead of from the Home Screen, it returns to the page automatically when the shortcut finishes.

Nothing leaves your phone: the numbers go from Apple Health, through the clipboard, into RepMap's on-device storage. Fully automatic background sync would need RepMap rebuilt as a native iPhone app.

## Your data

Everything is stored on your device in the browser's local storage. Use **Me → Back up** now and then to save a JSON file, for example to iCloud Drive. **Restore** loads it back, including on a new phone.

## Hosting

The app is plain HTML, CSS and JavaScript with no build step, so any static host works.

**GitHub Pages:** in this repository, go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, pick the branch that has this code and the `/ (root)` folder, then click **Save**. After a minute the app is live at `https://wcdandilyon-tech.github.io/Workout-/`.

## Development

```bash
npm test                 # unit tests for the calorie math, recovery, streaks, PRs, reminders, calendar export and Apple Fitness parsing
python3 -m http.server   # then open http://localhost:8000
```

Project layout:

```
index.html              app shell
sw.js                   service worker (offline + notification taps)
manifest.webmanifest    install metadata
css/styles.css          all styles (light + dark)
js/app.js               state, routing, events, rest timer, reminder engine start-up
js/views/*.js           Today, Train, Fuel, Progress, Me, onboarding
js/data/*.js            muscles + body-map geometry, exercises, foods, motivation
js/stats.js             recovery, weekly sets, streaks, PRs, weight trend
js/nutrition.js         calorie / macro / water targets (Mifflin-St Jeor)
js/reminders.js         reminder schedule, notifications, .ics export
js/health.js            Apple Fitness sync: parses the RepMap Sync shortcut's text
js/badges.js            achievements
tests/                  node:test unit tests
```

After changing app files, bump `CACHE` in `sw.js` so installed copies pick up the update.

---

*RepMap gives general fitness and nutrition guidance, not medical advice. Check with a doctor before starting a new program if you have health concerns.*
