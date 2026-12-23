/** O1: the Train tab's suggestion from the onboarding answers (onboarding RESEARCH section 5) */
export const suggest = {
  title: 'Suggested for your week',
  // U3: the program's name is the card's title, so the line does not repeat it
  line: (days: string) => `Fits ${days} ${days === '1' ? 'day' : 'days'} a week.`,
  gainLine: 'Adds the two strength sessions a week that health guidelines advise.',
  use: 'Use this program',
  later: 'Not now',
};

/** O1: Today's first days, on the phone that saved the plan */
export const train = {
  type: 'Type of session',
  minutes: 'Minutes a session',
  intensity: 'Intensity',
  types: { strength: 'Strength', circuit: 'Circuit', cardio: 'Cardio', sport: 'Sport', mobility: 'Mobility', walk: 'Walking' },
  intensities: { light: 'Light', moderate: 'Moderate', hard: 'Hard' },
  templates: 'Programs',
  perWeek: (n: string) => `${n} days a week`,
  suits: {
    'full-body-3': 'New to lifting, or short on days. Every muscle twice or more a week.',
    'upper-lower-4': 'A year or more of lifting and four free days.',
    'push-pull-legs-6': 'Experienced lifters with time to train most days.',
    'minimal-2': 'A busy week. Two full body sessions cover the basics.',
    'full-body-cardio-3': 'Lifting and cardio on three days. Ride after lifting, hours later if you can.',
    'upper-lower-cardio-5': 'A year or more of lifting. Runs after the upper days, hours later if you can, and a long easy ride.',
  } as Record<string, string>,
  // the Train tab (SCREENS.md section 8)
  summary: (n: string, min: string) => `${n} ${n === '1' ? 'session' : 'sessions'}, ${min} minutes a week`,
  adds: (kcal: string) => `Adds ${kcal} kcal a day on average`,
  ownProgram: 'Your own program',
  upNext: 'Up next',
  nextToday: 'Today',
  exN: (n: string) => `${n} ${n === '1' ? 'exercise' : 'exercises'}`,
  look: 'View session',
  /** R2: the muscle map card and its legend (weekly sets per muscle, S11 bands) */
  muscles7: 'Muscles this week',
  musclesPlanned: 'Planned this week',
  workedN: (n: string, of: string) => `${n} of ${of} worked`,
  plannedN: (n: string, of: string) => `${n} of ${of} in the plan`,
  legendLow: (n: string) => `Under ${n}`,
  legendMid: (a: string, b: string) => `${a} to ${b}`,
  legendHigh: (n: string) => `${n} or more`,
  mapLabel: (list: string) => `Muscles: ${list}`,
  setsPerMuscle: 'Sets per muscle',
  setsWeek: 'Sets',
  /** under the Burned and Sets figures: counted from Done this week (19 Nov) */
  weekSoFar: 'This week',
  sessionsN: (n: string) => `${n} ${n === '1' ? 'session' : 'sessions'}`,
  legendLift: 'Lifting',
  setup: 'Setup',
  machine: 'Machine',
  machines: { treadmill: 'Treadmill', bike: 'Bike', elliptical: 'Elliptical', rower: 'Rower', stairs: 'Stairs', outdoor: 'Outdoors' },
  speed: 'Speed',
  incline: 'Incline',
  level: 'Level',
  cardioAfter: 'Cardio after',
  cardioAfterName: 'Cardio',
  legendCardio: 'Cardio',
  burnedWeek: 'Burned',
  ringLabel: (n: string, of: string) => `${n} of ${of} sessions this week`,
  change: 'Change program',
  pick: 'Choose a program',
  week: 'Your week',
  weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  weekdaysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  rest: 'Rest',
  restOn: (day: string) => `${day}, rest. Add a session`,
  today: 'Today',
  dayToday: (day: string) => `${day}, today`,
  addSession: 'Add a session',
  move: (name: string) => `Move ${name} to another day`,
  saved: 'Program saved',
  deleted: 'Session deleted',
  fromTomorrow: 'Targets follow it from tomorrow.',
  analysis: 'Analysis',
  balance: 'Muscle balance',
  balanceLine: (from: string, to: string) => `Sets a week. Aim for ${from} to ${to}`,
  sets: (n: string) => `${n} sets`,
  muscles: { chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', quads: 'Quads', hamstrings: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', core: 'Core' },
  noExercises: 'List your exercises to see muscle balance',
  listExercises: 'Add exercises',
  why: 'Why',
  allGood: 'Nothing to change.',
  suggestions: 'Suggestions',
  suggestionsLine: 'Based on research',
  below: 'Below the range',
  within: 'In the range',
  // one sentence each (SCREENS.md section 8)
  recs: {
    addSets: (m: string, sets: string, add: string) => `${m} gets ${sets} sets a week, so add ${add} to reach the range linked with better growth.`,
    removeSets: (m: string, sets: string, max: string, cut: string) => `${m} gets ${sets} sets a week, past the ${max} with good evidence, so remove ${cut}.`,
    frequency: (m: string, n: string) => (n === '0' ? `${m} is never a main target, so train it directly twice a week.` : `${m} is a main target only once a week, so train it twice.`),
    strengthSessions: (n: string, add: string) => `${n === '0' ? 'Your week has no strength sessions' : `Your week has ${n} strength session`}, so add ${add} to reach two a week, as health guidelines advise.`,
    restDay: 'Every day has a hard session, so make one a rest day.',
    aerobicIncluded: (min: string) => `Your ${min} cardio minutes a week are already in your target.`,
    longSession: (min: string) => `Your longest session is ${min} minutes, so count only the time spent training.`,
  },
  cardio: 'Cardio',
  cardioLine: (min: string, from: string, to: string) => `${min} of ${from} to ${to} minutes a week`,
  // a week with lifting and cardio on one day (PRD F20): one sentence per point, naming its weekdays
  hybrid: 'Lifting and cardio',
  hybridLine: 'On days with both',
  hybridPoints: {
    liftFirst: (days: string) => `On ${days}, lift before your cardio, as strength gains more in that order.`,
    spaceOut: (days: string, hours: string) => `On ${days}, leave ${hours} hours or more between lifting and cardio if you can.`,
    legDayCardio: (days: string) => `On ${days} you train legs, so cycle rather than run.`,
  },
  /** the last of a list of days: "Monday, Wednesday" and "Friday" */
  dayList: (most: string, last: string) => `${most} and ${last}`,
  // the Session sheet, the exercise picker and Templates
  newSession: 'New session',
  name: 'Name',
  day: 'Day',
  sessionAdds: (kcal: string) => `Adds ${kcal} kcal to the day`,
  intensityLines: {
    light: 'Easy. You could talk in full sentences.',
    moderate: 'Steady. You can talk in short sentences.',
    hard: 'Hard. Only a few words at a time.',
  },
  exercises: 'Exercises',
  reps: (from: string, to: string) => `${from} to ${to} reps`,
  setsLabel: 'Sets',
  repsFrom: 'Reps from',
  repsTo: 'Reps to',
  noneListed: 'Exercises you add show here.',
  addExercise: 'Add exercise',
  deleteSession: 'Delete session',
  save: 'Save',
  add: 'Add session',
  search: 'Search exercises',
  allMuscles: 'All',
  muscle: 'Muscle',
  tooLarge: 'This program is too large to save. Remove some exercises.',
  noMatch: 'No exercise matches that name.',
  balanceOf: (n: string, total: string, from: string, to: string) => `${n} of ${total} muscles at ${from} to ${to} sets a week`,
  cardioOf: (min: string, from: string, to: string) => `${min} cardio minutes a week. ${from} to ${to} is the range`,
  use: 'Use this program',
  useTitle: 'Use this program?',
  useBody: (name: string) => `${name} replaces your current program. Your targets follow it from today.`,
};

export const experience = {
  q: 'How long have you lifted consistently?',
  /** asked in context on Train (M9a) */
  trainLine: 'Sets the volume Ontrack suggests. Change it any time in Settings.',
  save: 'Save',
  beginner: 'Under a year',
  intermediate: '1 to 3 years',
  advanced: 'Over 3 years',
};

/**
 * R2, the AI coach (TECH-SPEC section 7b). `facts` are the labels the model reads, by slot id, and `values` the words
 * inside a fact's value; the numbers come from the engine. Everything after them is the deterministic template shown
 * with the same facts when the coach cannot answer (offline, over the daily limit, signed out, an error).
 */
/** R2: the program, adjusted by the coach from what the user asks (Train) */
export const aiProgram = {
  title: 'Adjust with AI',
  open: 'Adjust with AI',
  lead: 'Say how you train or what to change. You see the whole week before anything changes.',
  placeholder: 'I train 4 days, upper and lower, an hour each, then 30 minutes on the treadmill',
  chips: ['Upper and lower, 4 days, 60 min, then 30 min treadmill', 'Add a leg day', 'Shorter sessions, 45 min', 'Push, pull, legs, 6 days'],
  ask: 'Make my week',
  use: 'Use this program',
  again: 'Ask something else',
  used: 'Program changed. Targets follow from today.',
};

// R2, ask the coach to change the program (askProgram in src/lib/coach.ts): why there is no answer
export const programAi = {
  offline: 'Adjust with AI needs a connection.',
  signedOut: 'Sign in to adjust your program with AI.',
  limit: "You have used today's AI requests. Change your program by hand, or ask again tomorrow.",
  monthLimit: (n: string) => `You have used this month's ${n} free AI answers. Change your program by hand, or get Pro for more.`,
  busy: 'AI is busy right now. Try again in a few minutes.',
  failed: 'AI could not change your program. Try again, or change it by hand.',
};
