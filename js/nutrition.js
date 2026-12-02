// Daily targets from the profile. Pure functions — safe to unit test.
import { ACTIVITY } from './data/foods.js';

const GOAL_ADJUST = { build: 0.10, lose: -0.20, recomp: -0.12, maintain: 0 };
const PROTEIN_PER_KG = { build: 1.8, lose: 2.0, recomp: 2.0, maintain: 1.4 };

export function bmr({ sex, age, heightCm }, weightKg) {
  const s = sex === 'female' ? -161 : sex === 'male' ? 5 : -78;
  return 10 * weightKg + 6.25 * heightCm - 5 * age + s;
}

export function bmi(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/**
 * Daily targets. `exerciseMin` adds water for today's training.
 * Returns kcal, protein/carbs/fat/fiber grams and water ml.
 */
export function targets(profile, weightKg, { exerciseMin = 0 } = {}) {
  const goal = profile.goal || 'maintain';
  const act = ACTIVITY.find((a) => a.id === profile.activity) || ACTIVITY[2];
  const tdee = bmr(profile, weightKg) * act.factor;
  const floor = profile.sex === 'female' ? 1200 : 1500;
  const kcal = Math.max(floor, Math.round((tdee * (1 + (GOAL_ADJUST[goal] || 0))) / 10) * 10);

  // For fat loss, base protein on goal weight when it is lower (avoids
  // absurd numbers at higher body weights).
  let refKg = weightKg;
  if ((goal === 'lose' || goal === 'recomp') && profile.goalWeightKg && profile.goalWeightKg < weightKg) {
    refKg = profile.goalWeightKg;
  }
  const protein = Math.round((refKg * (PROTEIN_PER_KG[goal] || 1.6)) / 5) * 5;
  const fat = Math.round((kcal * 0.27) / 9);
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const fiber = Math.round((kcal / 1000) * 14);
  const baseWater = weightKg * 35;
  const water = Math.round((Math.min(4500, Math.max(1800, baseWater)) + (exerciseMin / 30) * 350) / 50) * 50;

  return { tdee: Math.round(tdee), kcal, protein, carbs, fat, fiber, water };
}

/** Healthy pace of weight change per week in kg (negative = loss). */
export function weeklyPace(goal, weightKg) {
  if (goal === 'lose') return -weightKg * 0.0075;
  if (goal === 'recomp') return -weightKg * 0.004;
  if (goal === 'build') return weightKg * 0.0025;
  return 0;
}
