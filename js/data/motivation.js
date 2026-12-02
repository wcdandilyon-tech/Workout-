// Motivational lines and reminder message templates.

export const QUOTES = [
  'The only bad workout is the one that did not happen.',
  'You do not have to be extreme, just consistent.',
  'Small steps every day add up to big results.',
  'Discipline is choosing what you want most over what you want now.',
  'Sweat now, shine later.',
  'Your body hears everything your mind says. Keep it positive.',
  'Progress, not perfection.',
  'Strong is built one rep at a time.',
  'The hardest part is showing up. You already know how to do that.',
  'Future you is going to be so glad you did this.',
  'Motivation gets you started. Habit keeps you going.',
  'Do something today that your future self will thank you for.',
  'You are one workout away from a better mood.',
  'Fall in love with taking care of yourself.',
  'It never gets easier — you just get stronger.',
  'Results happen over time, not overnight.',
  'Every rep is a vote for the person you want to become.',
  'Rest when you need to, but do not quit.',
  'Eat well, move daily, hydrate often, sleep lots, love your body.',
  'A one-hour workout is 4% of your day. No excuses.',
  'Make yourself proud today.',
  'Comparison steals joy. Compete with who you were yesterday.',
  'Your only limit is the one you set for yourself.',
  'Consistency is more important than intensity.',
  'The pain you feel today is the strength you feel tomorrow.',
  'Health is an investment, not an expense.',
  'Wake up. Work out. Look hot. Kick butt. Repeat.',
  'Believe you can and you are halfway there.',
  'You did not come this far to only come this far.',
  'Good things come to those who sweat.',
  'Some progress is still progress. Keep going.',
  'Train because you love your body, not because you hate it.',
  'Drink your water. Seriously.',
  'Hard days build strong people.',
  'Champions are made when no one is watching.',
  'Earn your sleep tonight.',
  'You are stronger than your excuses.',
  'A little progress each day adds up to big results.',
  'Feel the burn, enjoy the gains.',
  'Showing up on the hard days is what makes the easy days possible.',
];

/** Deterministic "quote of the day" so it stays the same all day. */
export function quoteOfDay(dateKey) {
  let h = 0;
  for (const ch of dateKey) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return QUOTES[h % QUOTES.length];
}

export const pick = (arr, seed = Math.random()) => arr[Math.floor(seed * arr.length) % arr.length];

export const WORKOUT_NUDGES = [
  'Time to train! {ready} {readyVerb} recovered and ready.',
  'Workout o’clock. Even 20 minutes counts today.',
  'Your future self is waiting at the gym. Let’s go!',
  'Lace up — one session closer to your goal.',
  'Streak check: a quick workout keeps it alive.',
  'Muscles don’t build themselves. Time to move!',
];

export const WATER_NUDGES = [
  'Water break! Grab a glass.',
  'Hydration check: a few big sips now.',
  'Your muscles are ~75% water. Top them up!',
  'Feeling tired? You might just be thirsty.',
  'Refill that bottle and keep it close.',
];

export const WEIGH_NUDGES = [
  'Morning weigh-in: step on the scale before breakfast.',
  'Quick weigh-in so your trend stays accurate.',
];

export const BEDTIME_NUDGES = [
  'Wind down soon — 7 to 9 hours of sleep is when muscle gets built.',
];
