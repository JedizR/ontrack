/** the suggestion on Train */
export const suggest = {
  title: 'Suggested for your week',
  gainLine: 'Adds the two strength sessions a week that health guidelines advise.',
  use: 'Use this program',
  later: 'Not now',
};

export const train = {
  type: 'Type of session',
  minutes: 'Minutes',
  intensity: 'Effort',
  types: { strength: 'Strength', circuit: 'Circuit', cardio: 'Cardio', sport: 'Sport', mobility: 'Mobility', walk: 'Walking' },
  intensities: { light: 'Light', moderate: 'Moderate', hard: 'Hard' },
  intensityLines: {
    light: 'Easy. You could talk in full sentences.',
    moderate: 'Steady. You can talk in short sentences.',
    hard: 'Hard. Only a few words at a time.',
  },
  weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  weekdaysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],

  // the weeks behind, as hills
  weeks: {
    none: 'Every session you mark done raises a hill here',
    first: (n: string) => `Trained ${n} ${n === '1' ? 'day' : 'days'} this week`,
    pace: (n: string) => `${n} ${n === '1' ? 'day' : 'days'} a week`,
    up: (n: string, was: string) => `${n} ${n === '1' ? 'day' : 'days'} a week, up from ${was}`,
    same: (n: string) => `${n} ${n === '1' ? 'day' : 'days'} a week, the same as before`,
    down: (n: string, was: string) => `${n} ${n === '1' ? 'day' : 'days'} a week, ${was} before that`,
    that: (n: string) => `${n} ${n === '1' ? 'day' : 'days'} that week`,
    hint: 'Draw a finger across to read a day',
    label: (n: string) => (n === '1' ? 'This week of training as a line of hills' : `The last ${n} weeks of training, one line each`),
    row: (date: string, n: string, min: string) => `Week of ${date}, trained ${n} ${n === '1' ? 'day' : 'days'}, ${min} minutes`,
  },

  // the week
  week: 'Your week',
  dayToday: (day: string) => `${day}, today`,
  burned: (kcal: string) => `${kcal} kcal burned`,
  burns: (kcal: string) => `${kcal} kcal`,
  done: 'Done',
  skipped: 'Skipped',
  short: (sets: string, from: string, to: string) => `${sets} x ${from === to ? from : `${from} to ${to}`}`,
  rest: 'Rest',
  onlyToday: 'Only this day. The program does not change.',
  activity: 'Add an activity',
  removed: 'Taken off the day',
  editSession: 'Edit',
  move: 'Move',
  moveTo: (name: string) => `Move ${name} to`,
  moved: (name: string, day: string) => `${name} moves to ${day}, every week`,
  swapped: (a: string, b: string) => `${a} and ${b} swap places, every week`,
  /** what the program has on a day of this week that kept its own */
  fromNext: (day: string, what?: string) => `From next ${day}${what ? `: ${what}` : ''}`,
  addOn: (day: string) => `Add to ${day}`,
  hold: 'Hold a day to carry it to another',

  // no program yet
  emptyTitle: 'Your week is open',
  emptyLine: 'A walk counts. Your target follows what you do.',
  start: 'Start with a program',
  two: 'Two days a week',
  twoLine: 'Two full body sessions',
  pick: 'Choose a program',
  pickLine: 'From two to six days a week',

  // what it trains
  trains: 'What it trains',
  planned: 'Planned',
  doneSets: (n: string) => `${n} sets done`,
  legendLow: (n: string) => `Under ${n}`,
  legendMid: (a: string, b: string) => `${a} to ${b}`,
  legendHigh: (n: string) => `${n} or more`,
  mapLabel: (list: string) => `Muscles: ${list}`,
  muscles: { chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', quads: 'Quads', hamstrings: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', core: 'Core' },
  setsPerMuscle: 'Sets per muscle',
  analysis: 'Advice',
  balanceLine: (from: string, to: string) => `Sets a week. Aim for ${from} to ${to}`,
  sets: (n: string) => `${n} sets`,
  noExercises: 'List your exercises to see which muscles they train.',
  listExercises: 'Add exercises',
  why: 'Why',
  allGood: 'Nothing to change.',
  suggestions: 'Suggestions',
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
  cardioLine: (min: string, from: string, to: string) => `${min} of ${from} to ${to} minutes a week. Hard minutes count twice`,
  hybrid: 'Lifting and cardio',
  hybridPoints: {
    liftFirst: (days: string) => `On ${days}, lift before your cardio, as strength gains more in that order.`,
    spaceOut: (days: string, hours: string) => `On ${days}, leave ${hours} hours or more between lifting and cardio if you can.`,
    legDayCardio: (days: string) => `On ${days} you train legs, so cycle rather than run.`,
  },
  dayList: (most: string, last: string) => `${most} and ${last}`,

  // changing it
  edit: 'Change',
  changeDays: 'Change days',
  changeDaysLine: 'Move sessions to other days',
  change: 'Another program',
  changeLine: 'From two to six days a week',
  ownProgram: 'Your program',
  addSession: 'Add a session',
  addSessionLine: 'On one day, every week',
  kcalDay: (kcal: string) => `${kcal} kcal a day`,
  /** two sessions with one name, told apart by their days */
  onDay: (day: string, name: string) => `${day} ${name[0].toLowerCase()}${name.slice(1)}`,
  sessionsN: (n: string) => `${n} ${n === '1' ? 'session' : 'sessions'}`,
  minWeek: (n: string) => `${n} min a week`,
  adds: (kcal: string) => `Adds ${kcal} kcal a day on average`,
  saved: 'Program saved',
  savedLater: 'Program saved. It starts tomorrow',
  deleted: 'Session deleted',
  back: 'Back',

  // programs
  templates: 'Programs',
  suits: {
    'full-body-3': 'New to lifting, or short on days. Every muscle twice or more a week.',
    'upper-lower-4': 'A year or more of lifting and four free days.',
    'push-pull-legs-6': 'Experienced lifters with time to train most days.',
    'minimal-2': 'A busy week. Two full body sessions cover the basics.',
    'full-body-cardio-3': 'Lifting and cardio on three days. Ride after lifting, hours later if you can.',
    'upper-lower-cardio-5': 'A year or more of lifting. Runs after the upper days, hours later if you can, and a long easy ride.',
  } as Record<string, string>,
  balanceOf: (n: string, total: string, from: string, to: string) => `${n} of ${total} muscles at ${from} to ${to} sets a week`,
  cardioOf: (min: string, from: string, to: string) => `${min} cardio minutes a week. ${from} to ${to} is the range`,
  was: (what: string) => `Was ${what === 'Rest' ? 'rest' : what}`,
  use: 'Use this program',
  useBody: (later: boolean) => (later ? 'It replaces your current program from tomorrow. Today is done.' : 'It replaces your current program, from today.'),
  /** the one it took the place of, and none at all */
  before: 'Your program before',
  none: 'No plan',
  noneLine: 'You can still add activities',
  noneBody: 'Every day gets the target of a rest day. Add a walk or a session when you do one, and the target follows.',
  noneUse: 'Train without a plan',

  // the session card
  newSession: 'New session',
  name: 'Name',
  day: 'Day',
  sessionAdds: (kcal: string) => `Adds ${kcal} kcal to the day`,
  exercises: 'Exercises',
  exN: (n: string) => `${n} ${n === '1' ? 'exercise' : 'exercises'}`,
  setsReps: (sets: string, from: string, to: string) => `${sets} sets of ${from} to ${to} reps`,
  setsLabel: 'Sets',
  repsFrom: 'Reps from',
  repsTo: 'Reps to',
  addExercise: 'Add exercise',
  remove: 'Remove',
  swap: 'Swap',
  swapFor: (name: string) => `Swap ${name}`,
  machine: 'Machine',
  machines: { treadmill: 'Treadmill', bike: 'Bike', elliptical: 'Elliptical', rower: 'Rower', stairs: 'Stairs', outdoor: 'Outdoors' },
  speed: 'Speed',
  incline: 'Incline',
  level: 'Level',
  cardioAfter: 'Cardio after',
  cardioAfterName: 'Cardio',
  deleteSession: 'Delete session',
  save: 'Save',
  add: 'Add session',
  search: 'Search exercises',
  allMuscles: 'All',
  muscle: 'Muscle',
  tooLarge: 'This program is too large to save. Remove some exercises.',
  noMatch: 'No exercise matches that name.',
};

export const experience = {
  q: 'How long have you lifted consistently?',
  /** asked in context on Train */
  trainLine: 'Sets the volume Ontrack suggests. Change it any time in Settings.',
  save: 'Save',
  beginner: 'Under a year',
  intermediate: '1 to 3 years',
  advanced: 'Over 3 years',
};

/**
 * The AI coach (docs/SERVER.md). `facts` are the labels the model reads, by slot id, and `values` the words
 * inside a fact's value; the numbers come from the engine. Everything after them is the deterministic template shown
 * with the same facts when the coach cannot answer (offline, over the daily limit, signed out, an error).
 */
/** the program, adjusted by the coach from what the user asks (Train) */
export const aiProgram = {
  title: 'Adjust with AI',
  line: 'Say it in your own words',
  lead: 'Say how you train or what to change. You see the whole week before anything changes.',
  placeholder: 'I train 4 days, upper and lower, an hour each, then 30 minutes on the treadmill',
  chips: ['Upper and lower, 4 days, 60 min, then 30 min treadmill', 'Add a leg day', 'Shorter sessions, 45 min', 'Push, pull, legs, 6 days'],
  ask: 'Make my week',
  use: 'Use this program',
  again: 'Ask something else',
};

// Ask the coach to change the program (askProgram in src/data/coach.ts): why there is no answer
export const programAi = {
  offline: 'Adjust with AI needs a connection.',
  signedOut: 'Sign in to adjust your program with AI.',
  limit: "You have used today's AI requests. Change your program by hand, or ask again tomorrow.",
  monthLimit: (n: string) => `You have used this month's ${n} free AI answers. Change your program by hand, or get Pro for more.`,
  busy: 'AI is busy right now. Try again in a few minutes.',
  failed: 'AI could not change your program. Try again, or change it by hand.',
};
