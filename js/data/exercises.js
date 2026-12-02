// Exercise library. `primary` is the main muscle, `secondary` muscles get
// half credit for weekly volume. `kind`: 'weight' (reps x load),
// 'body' (reps, optional added load) or 'time' (seconds).

const E = (id, name, primary, secondary, equip, kind, cue) =>
  ({ id, name, primary, secondary, equip, kind, cue });

export const EXERCISES = [
  // Chest
  E('pushup', 'Push-up', 'chest', ['triceps', 'shoulders', 'abs'], 'Bodyweight', 'body', 'Body in one straight line, lower until chest is a fist from the floor.'),
  E('bench', 'Barbell bench press', 'chest', ['triceps', 'shoulders'], 'Barbell', 'weight', 'Shoulder blades pinched, feet planted, bar to mid-chest.'),
  E('db-bench', 'Dumbbell bench press', 'chest', ['triceps', 'shoulders'], 'Dumbbells', 'weight', 'Lower slowly with elbows ~45° from your sides.'),
  E('incline-db', 'Incline dumbbell press', 'chest', ['shoulders', 'triceps'], 'Dumbbells', 'weight', 'Bench at 30°, press up and slightly in.'),
  E('fly', 'Cable or dumbbell fly', 'chest', ['shoulders'], 'Cable / DBs', 'weight', 'Soft bend in elbows, hug a big tree, feel the stretch.'),
  E('dip', 'Chest dip', 'chest', ['triceps', 'shoulders'], 'Dip bars', 'body', 'Lean forward slightly, lower until shoulders are level with elbows.'),
  E('machine-press', 'Machine chest press', 'chest', ['triceps', 'shoulders'], 'Machine', 'weight', 'Handles at mid-chest, control the return.'),

  // Shoulders
  E('ohp', 'Overhead press', 'shoulders', ['triceps', 'traps'], 'Barbell', 'weight', 'Squeeze glutes, press straight up, head through at the top.'),
  E('db-ohp', 'Dumbbell shoulder press', 'shoulders', ['triceps'], 'Dumbbells', 'weight', 'Wrists over elbows, stop just short of lockout.'),
  E('lateral', 'Lateral raise', 'shoulders', ['traps'], 'Dumbbells', 'weight', 'Lead with elbows, raise to shoulder height, no swinging.'),
  E('front-raise', 'Front raise', 'shoulders', [], 'Dumbbells', 'weight', 'Raise to eye level with a slight elbow bend.'),
  E('rear-fly', 'Rear delt fly', 'shoulders', ['upperBack'], 'Dumbbells', 'weight', 'Hinge forward, sweep arms out wide like wings.'),
  E('arnold', 'Arnold press', 'shoulders', ['triceps'], 'Dumbbells', 'weight', 'Start palms facing you, rotate out as you press.'),
  E('pike-pushup', 'Pike push-up', 'shoulders', ['triceps'], 'Bodyweight', 'body', 'Hips high, lower the top of your head toward the floor.'),

  // Biceps
  E('bb-curl', 'Barbell curl', 'biceps', ['forearms'], 'Barbell', 'weight', 'Elbows pinned to your sides, no hip swing.'),
  E('db-curl', 'Dumbbell curl', 'biceps', ['forearms'], 'Dumbbells', 'weight', 'Twist pinkies up at the top, lower for 2-3 seconds.'),
  E('hammer', 'Hammer curl', 'biceps', ['forearms'], 'Dumbbells', 'weight', 'Palms face each other the whole time.'),
  E('incline-curl', 'Incline curl', 'biceps', [], 'Dumbbells', 'weight', 'Let arms hang behind you for a big stretch.'),
  E('preacher', 'Preacher curl', 'biceps', [], 'EZ bar / machine', 'weight', 'Armpits snug to the pad, full range.'),
  E('cable-curl', 'Cable curl', 'biceps', ['forearms'], 'Cable', 'weight', 'Constant tension, squeeze at the top.'),
  E('chinup', 'Chin-up', 'lats', ['biceps', 'upperBack'], 'Pull-up bar', 'body', 'Palms facing you, chin over the bar, slow down.'),

  // Triceps
  E('pushdown', 'Triceps pushdown', 'triceps', [], 'Cable', 'weight', 'Elbows locked at sides, spread the rope at the bottom.'),
  E('oh-ext', 'Overhead triceps extension', 'triceps', [], 'DB / cable', 'weight', 'Elbows point forward, deep stretch behind the head.'),
  E('skull', 'Skull crusher', 'triceps', [], 'EZ bar / DBs', 'weight', 'Lower to forehead or just behind, elbows stay narrow.'),
  E('cgbp', 'Close-grip bench press', 'triceps', ['chest', 'shoulders'], 'Barbell', 'weight', 'Hands shoulder-width, elbows tucked.'),
  E('bench-dip', 'Bench dip', 'triceps', ['chest', 'shoulders'], 'Bench', 'body', 'Keep hips close to the bench, lower to 90°.'),
  E('diamond', 'Diamond push-up', 'triceps', ['chest'], 'Bodyweight', 'body', 'Hands form a diamond under your chest.'),

  // Forearms
  E('wrist-curl', 'Wrist curl', 'forearms', [], 'Dumbbells', 'weight', 'Forearms on thighs, curl only at the wrist.'),
  E('rev-wrist', 'Reverse wrist curl', 'forearms', [], 'Dumbbells', 'weight', 'Palms down, light weight, slow reps.'),
  E('rev-curl', 'Reverse curl', 'forearms', ['biceps'], 'EZ bar / DBs', 'weight', 'Overhand grip curl, wrists straight.'),
  E('carry', "Farmer's carry", 'forearms', ['traps', 'abs'], 'Dumbbells / KBs', 'time', 'Heavy weights, tall posture, short quick steps.'),
  E('hang', 'Dead hang', 'forearms', ['lats'], 'Pull-up bar', 'time', 'Hang with shoulders gently engaged, breathe.'),

  // Abs / obliques
  E('plank', 'Plank', 'abs', ['obliques', 'shoulders'], 'Bodyweight', 'time', 'Squeeze glutes, ribs down, straight line head to heels.'),
  E('crunch', 'Crunch', 'abs', [], 'Bodyweight', 'body', 'Curl ribs toward hips, exhale hard at the top.'),
  E('leg-raise', 'Hanging leg raise', 'abs', ['forearms'], 'Pull-up bar', 'body', 'Curl the pelvis up, no swinging.'),
  E('cable-crunch', 'Cable crunch', 'abs', [], 'Cable', 'weight', 'Kneel, crunch elbows toward knees, hips stay still.'),
  E('dead-bug', 'Dead bug', 'abs', ['obliques'], 'Bodyweight', 'body', 'Low back pressed to floor, opposite arm and leg extend.'),
  E('ab-wheel', 'Ab wheel rollout', 'abs', ['lats', 'shoulders'], 'Ab wheel', 'body', 'Roll out only as far as you can keep your back flat.'),
  E('bicycle', 'Bicycle crunch', 'obliques', ['abs'], 'Bodyweight', 'body', 'Elbow to opposite knee, slow and controlled.'),
  E('russian', 'Russian twist', 'obliques', ['abs'], 'Bodyweight / plate', 'body', 'Lean back slightly, rotate from the ribs.'),
  E('side-plank', 'Side plank', 'obliques', ['abs', 'shoulders'], 'Bodyweight', 'time', 'Hips high, body in one line.'),
  E('woodchop', 'Cable woodchop', 'obliques', ['abs', 'shoulders'], 'Cable', 'weight', 'Rotate through the torso, arms stay long.'),
  E('pallof', 'Pallof press', 'obliques', ['abs'], 'Cable / band', 'weight', 'Press out and resist the twist.'),

  // Traps
  E('bb-shrug', 'Barbell shrug', 'traps', ['forearms'], 'Barbell', 'weight', 'Shoulders straight up to ears, pause, no rolling.'),
  E('db-shrug', 'Dumbbell shrug', 'traps', ['forearms'], 'Dumbbells', 'weight', 'Hold the top for a second each rep.'),
  E('upright-row', 'Upright row', 'traps', ['shoulders'], 'Barbell / cable', 'weight', 'Wide grip, pull to lower chest, elbows lead.'),
  E('face-pull', 'Face pull', 'upperBack', ['shoulders', 'traps'], 'Cable / band', 'weight', 'Pull to your forehead, thumbs back, squeeze.'),

  // Lats / upper back
  E('pullup', 'Pull-up', 'lats', ['biceps', 'upperBack'], 'Pull-up bar', 'body', 'Full hang to chin over bar, chest up.'),
  E('pulldown', 'Lat pulldown', 'lats', ['biceps', 'upperBack'], 'Cable / machine', 'weight', 'Pull to upper chest, elbows drive down.'),
  E('db-row', 'Single-arm dumbbell row', 'lats', ['upperBack', 'biceps'], 'Dumbbell', 'weight', 'Pull the dumbbell to your hip, not your chest.'),
  E('straight-arm', 'Straight-arm pulldown', 'lats', [], 'Cable', 'weight', 'Arms long, sweep the bar to your thighs.'),
  E('bb-row', 'Barbell row', 'upperBack', ['lats', 'biceps', 'lowerBack'], 'Barbell', 'weight', 'Hinge to ~45°, pull to the belly button.'),
  E('cable-row', 'Seated cable row', 'upperBack', ['lats', 'biceps'], 'Cable', 'weight', 'Tall chest, squeeze shoulder blades together.'),
  E('chest-row', 'Chest-supported row', 'upperBack', ['lats', 'shoulders'], 'DBs / machine', 'weight', 'Chest on pad, pull elbows past your torso.'),
  E('inverted-row', 'Inverted row', 'upperBack', ['lats', 'biceps'], 'Bar / rings', 'body', 'Body straight, pull chest to the bar.'),

  // Lower back
  E('deadlift', 'Deadlift', 'lowerBack', ['glutes', 'hamstrings', 'traps', 'forearms', 'quads'], 'Barbell', 'weight', 'Bar over mid-foot, flat back, push the floor away.'),
  E('back-ext', 'Back extension', 'lowerBack', ['glutes', 'hamstrings'], 'GHD / bench', 'body', 'Hinge at the hips, rise to a straight line.'),
  E('good-morning', 'Good morning', 'hamstrings', ['lowerBack', 'glutes'], 'Barbell', 'weight', 'Soft knees, push hips back, flat back.'),
  E('superman', 'Superman hold', 'lowerBack', ['glutes'], 'Bodyweight', 'time', 'Lift arms and legs, squeeze, breathe.'),
  E('bird-dog', 'Bird dog', 'lowerBack', ['abs', 'glutes'], 'Bodyweight', 'body', 'Opposite arm and leg out, keep hips square.'),

  // Glutes
  E('hip-thrust', 'Hip thrust', 'glutes', ['hamstrings'], 'Barbell / bench', 'weight', 'Chin tucked, drive through heels, squeeze 1 sec at top.'),
  E('glute-bridge', 'Glute bridge', 'glutes', ['hamstrings'], 'Bodyweight', 'body', 'Feet close to hips, ribs down, squeeze at top.'),
  E('bss', 'Bulgarian split squat', 'quads', ['glutes', 'adductors'], 'Dumbbells', 'weight', 'Back foot on bench, front shin vertical-ish.'),
  E('kickback', 'Cable kickback', 'glutes', [], 'Cable', 'weight', 'Slight forward lean, kick back and up.'),
  E('step-up', 'Step-up', 'quads', ['glutes'], 'Box + DBs', 'weight', 'Drive through the top foot, don\'t push off the back.'),

  // Quads
  E('squat', 'Back squat', 'quads', ['glutes', 'adductors', 'lowerBack'], 'Barbell', 'weight', 'Brace, sit between your heels, knees track toes.'),
  E('goblet', 'Goblet squat', 'quads', ['glutes', 'abs'], 'Dumbbell / KB', 'weight', 'Hold weight at chest, elbows inside knees.'),
  E('leg-press', 'Leg press', 'quads', ['glutes'], 'Machine', 'weight', 'Lower until knees ~90°, don\'t lock out hard.'),
  E('lunge', 'Walking lunge', 'quads', ['glutes', 'adductors'], 'DBs / bodyweight', 'weight', 'Long step, back knee kisses the floor.'),
  E('leg-ext', 'Leg extension', 'quads', [], 'Machine', 'weight', 'Squeeze at the top for a second.'),
  E('front-squat', 'Front squat', 'quads', ['glutes', 'abs'], 'Barbell', 'weight', 'Elbows high, torso upright.'),
  E('wall-sit', 'Wall sit', 'quads', ['glutes'], 'Bodyweight', 'time', 'Thighs parallel to the floor, back flat on the wall.'),
  E('bw-squat', 'Bodyweight squat', 'quads', ['glutes'], 'Bodyweight', 'body', 'Arms forward for balance, sit deep.'),

  // Hamstrings
  E('rdl', 'Romanian deadlift', 'hamstrings', ['glutes', 'lowerBack'], 'Barbell / DBs', 'weight', 'Push hips back, bar slides down thighs, feel the stretch.'),
  E('lying-curl', 'Lying leg curl', 'hamstrings', ['calves'], 'Machine', 'weight', 'Hips pressed down, control the lowering.'),
  E('seated-curl', 'Seated leg curl', 'hamstrings', [], 'Machine', 'weight', 'Lean forward slightly for a bigger stretch.'),
  E('nordic', 'Nordic curl', 'hamstrings', [], 'Anchor / partner', 'body', 'Lower as slowly as you can, push back up.'),
  E('kb-swing', 'Kettlebell swing', 'hamstrings', ['glutes', 'lowerBack'], 'Kettlebell', 'weight', 'Snap the hips, arms are just ropes.'),

  // Inner thighs
  E('sumo-squat', 'Sumo squat', 'adductors', ['quads', 'glutes'], 'DB / KB', 'weight', 'Wide stance, toes out, sit straight down.'),
  E('copenhagen', 'Copenhagen plank', 'adductors', ['obliques'], 'Bench', 'time', 'Top leg on bench, lift hips into a side plank.'),
  E('adductor-machine', 'Adductor machine', 'adductors', [], 'Machine', 'weight', 'Squeeze legs together, slow return.'),
  E('lateral-lunge', 'Lateral lunge', 'adductors', ['quads', 'glutes'], 'Bodyweight / DB', 'body', 'Sit back into one hip, other leg straight.'),
  E('cossack', 'Cossack squat', 'adductors', ['quads', 'glutes'], 'Bodyweight', 'body', 'Shift side to side, heel down on the bent leg.'),

  // Calves
  E('calf-raise', 'Standing calf raise', 'calves', [], 'Machine / DBs', 'weight', 'Full stretch at bottom, pause at the top.'),
  E('seated-calf', 'Seated calf raise', 'calves', [], 'Machine', 'weight', 'Slow reps, 2 seconds up, 2 down.'),
  E('sl-calf', 'Single-leg calf raise', 'calves', [], 'Step', 'body', 'Hold a rail for balance, heel below the step.'),
  E('jump-rope-ex', 'Jump rope', 'calves', ['shoulders'], 'Jump rope', 'time', 'Stay on the balls of your feet, small hops.'),

  // Neck
  E('neck-flex', 'Neck flexion', 'neck', [], 'Plate / hand', 'body', 'Gentle resistance only, slow and controlled.'),
  E('neck-ext', 'Neck extension', 'neck', ['traps'], 'Plate / hand', 'body', 'Light load, small range, no jerking.'),
  E('neck-side', 'Side neck raise', 'neck', [], 'Hand resistance', 'body', 'Ear toward shoulder against your palm.'),
  E('chin-tuck', 'Chin tuck', 'neck', [], 'Bodyweight', 'body', 'Make a double chin, hold 3 seconds. Great for posture.'),
];

export const EXERCISE_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

/** Exercises for a muscle: primary movers first, then ones that also hit it. */
export function exercisesFor(muscleId, custom = []) {
  const all = [...custom, ...EXERCISES];
  const primary = all.filter((e) => e.primary === muscleId);
  const secondary = all.filter((e) => e.primary !== muscleId && e.secondary.includes(muscleId));
  return { primary, secondary };
}

// Cardio activities with METs for easy / moderate / hard effort.
export const CARDIO = [
  { id: 'walk', name: 'Walk', mets: [3.0, 4.3, 5.0], distance: true, icon: 'walk' },
  { id: 'run', name: 'Run', mets: [7.0, 9.8, 11.5], distance: true, icon: 'run' },
  { id: 'bike', name: 'Cycling', mets: [5.5, 7.5, 10.0], distance: true, icon: 'bike' },
  { id: 'swim', name: 'Swim', mets: [5.8, 8.0, 10.0], distance: true, icon: 'swim' },
  { id: 'row', name: 'Rowing', mets: [4.8, 7.0, 8.5], distance: true, icon: 'row' },
  { id: 'elliptical', name: 'Elliptical', mets: [4.6, 5.5, 6.5], distance: false, icon: 'elliptical' },
  { id: 'stairs', name: 'Stairs', mets: [5.0, 8.0, 9.5], distance: false, icon: 'stairs' },
  { id: 'hiit', name: 'HIIT', mets: [6.0, 8.0, 10.0], distance: false, icon: 'hiit' },
  { id: 'rope', name: 'Jump rope', mets: [8.8, 11.0, 12.3], distance: false, icon: 'rope' },
  { id: 'hike', name: 'Hike', mets: [5.3, 6.0, 7.8], distance: true, icon: 'hike' },
  { id: 'sports', name: 'Sports', mets: [6.0, 7.0, 8.0], distance: false, icon: 'ball' },
  { id: 'dance', name: 'Dance', mets: [4.5, 5.5, 7.3], distance: false, icon: 'dance' },
  { id: 'yoga', name: 'Yoga & mobility', mets: [2.3, 3.0, 4.0], distance: false, icon: 'yoga' },
  { id: 'other', name: 'Other', mets: [4.0, 6.0, 8.0], distance: false, icon: 'heart' },
];

export const CARDIO_BY_ID = Object.fromEntries(CARDIO.map((c) => [c.id, c]));
export const INTENSITIES = ['Easy', 'Moderate', 'Hard'];

export function cardioKcal(typeId, intensityIdx, minutes, weightKg) {
  const c = CARDIO_BY_ID[typeId] || CARDIO_BY_ID.other;
  const met = c.mets[Math.max(0, Math.min(2, intensityIdx))];
  return Math.round(met * (weightKg || 75) * (minutes / 60));
}
