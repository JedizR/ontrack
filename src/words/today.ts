export const today = {
  todo: 'To do',
  /** R2: the hero leads with what is left (Cal AI); the eaten figure sits beside it */
  upNext: 'Up next',
  gapEyebrow: 'Suggested for you',
  gapTitle: (g: string) => `${g} g protein to go`,
  gapAdd: (g: string) => `+${g} g`,
  gapHide: 'Hide suggestions',
  gapShow: 'Show suggestions',
  calories: 'Calories',
  training: 'Training',
  onTrack: 'On track',
  onTrackFrom: (n: string) => `On track from ${n}`,
  trainingDay: 'Training day',
  restDay: 'Rest day',
  protein: 'Protein',
  carbs: 'Carbs',
  fat: 'Fat',
  meals: 'Meals',
  logged: (n: string) => `${n} logged`,
  done: 'Done',
  skippedLine: 'Skipped. The day uses your rest target',
  more: (name: string) => `More for ${name}`,
  skip: 'Skip today',
  undo: 'Undo',
  noProgram: 'Add your training to sharpen your target',
  firstMealTitle: 'Log your first meal',
  firstMealLine: 'A photo, a sentence or a barcode.',
  noMeals: 'Log a meal with the plus button',
  noPlan: 'Your targets show here once your plan is saved.',
  how: 'How your target is calculated',
  delete: 'Delete',
  // F10 and F23 (M9a): the evening easy adds, the nothing logged reminder, and finishing a day
  easyEyebrow: 'Easy adds',
  easyTitle: (n: string) => `${n} kcal to go`,
  easyLine: 'These three cover it, about a third each.',
  easyAdd: (n: string) => `Add ${n} kcal`,
  nothingTitle: 'Nothing logged yet today',
  nothingAction: 'Add a meal',
  finish: 'Finish day',
  finished: 'Day finished. It counts toward your check-in.',
  reopen: 'Reopen',
};

export const weigh = {
  title: 'Weigh in',
  hint: 'One a day. A new one replaces it.',
  // U3: the subject is the card's eyebrow, so the title is its status
  promptEyebrow: 'Weigh-in',
  promptTitle: 'Time for a new one',
  promptFirst: 'Time for your first',
  promptLast: (n: string) => `Last one ${n} days ago.`,
  promptNone: 'Your check-in reads from weigh-ins.',
  /** R2: the bento's weigh-in tile, two words under its title */
  promptDays: (n: string) => (n === '0' ? 'Today' : n === '1' ? 'Yesterday' : `${n} days ago`),
  promptFirstShort: 'Your first',
  done: 'Weighed in',
  edit: 'Edit',
  /** the weigh-in box's button before one is logged (19 Nov) */
  add: 'Add',
  none: 'No weigh-in',
  action: 'Weigh in',
  saved: (w: string) => `Weigh-in saved, ${w}`,
  save: (w: string) => `Save ${w}`,
};

export const week = {
  label: 'This week',
  /** Monday first */
  /** one letter on each day button, Monday first */
  letters: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  today: 'Today',
  onTrackDay: (date: string) => `${date}, on track`,
};

// R5, the owner: an activity on a rest day, for that day only (Oura's Add an activity)
export const activity = {
  title: 'Any activity today?',
  lead: 'Add it and today gets its energy back as food. Your program stays the same.',
  kind: 'What did you do',
  kinds: { walk: 'Walk', run: 'Run', ride: 'Ride', strength: 'Strength', sport: 'Sport', yoga: 'Yoga' },
  minutes: 'Minutes',
  effort: 'How hard',
  adds: (n: string) => `Adds ${n} kcal to today`,
  add: 'Add to today',
  added: (name: string) => `${name} added to today`,
  restAdd: 'Moved today? Add it',
};

export const session = {
  expired: 'Sign in again to keep backing up',
  expiredLead: 'Your data is safe in this browser.',
  wrongAccount: (email: string) => `The changes in this browser belong to ${email}. Sign in with that account to back them up.`,
  bringing: 'Bringing your data over',
};

/** R6, the first-week guide on Today: three steps in the plan's first 7 days, the first check-in as their payoff */
export const guide = {
  eyebrow: 'Your first week',
  start: 'Three steps to start',
  count: (n: string) => `${n} of 3 done`,
  line: (date: string) => `Your first check-in is ${date}. It tunes your target from your meals and weigh-ins.`,
  doneTitle: 'You’re all set',
  doneLine: (date: string) => `Keep logging. Your first check-in is ${date}.`,
  hide: 'Hide the guide',
  hidden: 'Guide hidden',
  add: 'Add',
  meal: 'Log a meal',
  mealLine: 'A photo, a sentence or a barcode',
  weigh: 'Weigh in',
  weighTomorrow: 'Tomorrow morning, before you eat',
  weighLine: 'In the morning, before you eat',
  train: 'Mark a workout done',
  trainToday: (name: string) => `Tap Done on ${name} once you’ve trained`,
  trainNext: (name: string, day: string) => `Next: ${name} on ${day}`,
  trainNone: 'Add your training first',
};
