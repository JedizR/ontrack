export const today = {
  gapTitle: (g: string) => `${g} g protein to go`,
  gapLine: 'Any of these gets you closer.',
  gapAdd: (g: string) => `+${g} g`,
  onTrack: 'Right on track',
  trainingDay: 'Training day',
  restDay: 'Rest day',
  protein: 'Protein',
  carbs: 'Carbs',
  fat: 'Fat',
  meals: 'Meals',
  done: 'Done',
  skippedLine: 'Skipped. The day uses your rest target',
  more: (name: string) => `More for ${name}`,
  skip: 'Skip today',
  firstMealTitle: 'Take your first photo',
  firstMealLine: 'Snap it, say it or scan it.',
  noMeals: 'Nothing on this day',
  noPlan: 'Your targets show here once your plan is saved.',
  how: 'How your target is calculated',
  delete: 'Delete',
  easyTitle: (n: string) => `${n} kcal to go`,
  easyLine: 'These three cover it, about a third each.',
  nothingTitle: 'What are you eating?',
  nothingAction: 'Add a meal',
  finish: 'Finished eating',
  finished: 'Finished for the day',
  finishLine: 'The day counts in your weekly check-in.',
  burn: (n: string) => `${n} kcal burned`,
  usual: 'What you usually have',
  moved: 'Moved today?',
  /** three quiet days or more: nothing was lost, and nothing is asked about */
  backTitle: 'Good to see you',
  backLine: (n: string) => `${n === '1' ? 'Your day is' : `Your ${n} days are`} all still here. Pick up with whatever you eat next.`,
};

export const weigh = {
  title: 'Weigh in',
  hint: 'One a day. A new one replaces it.',
  promptFirst: 'Time for your first',
  /** the bento's weigh-in tile, two words under its title */
  promptDays: (n: string) => (n === '0' ? 'Today' : n === '1' ? 'Yesterday' : `${n} days ago`),
  done: 'Weighed in',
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
  onTrackDay: (date: string) => `${date}, on track`,
};

// an activity on a rest day, for that day only (Oura's Add an activity)
export const activity = {
  title: 'Any activity today?',
  kind: 'What did you do',
  kinds: { walk: 'Walk', run: 'Run', ride: 'Ride', strength: 'Strength', sport: 'Sport', yoga: 'Yoga' },
  minutes: 'Minutes',
  effort: 'How hard',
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
  count: (n: string) => (n === '0' ? 'Your first week' : `First week, ${n} of 3 done`),
  next: {
    meal: (date: string) => `Next, log a meal. On ${date} Ontrack tunes your target to you.`,
    weigh: (date: string) => `Next, weigh in. On ${date} Ontrack tunes your target to you.`,
    tomorrow: (date: string) => `Tomorrow morning, weigh in. On ${date} Ontrack tunes your target to you.`,
    train: (date: string) => `Next, tick a workout. On ${date} Ontrack tunes your target to you.`,
  },
  doneTitle: "You're all set",
  doneLine: (date: string) => `Keep logging. Your first check-in is ${date}.`,
  hide: 'Hide the guide',
  hidden: 'Guide hidden',
};

/** Days kept: they add up and are never taken back. */
export const badges = {
  photo: 'Your first photo',
  photoLine: 'One tap, and the plate did the rest. That is all it takes.',
  days: (n: string) => `${n} days kept`,
  line: 'They are yours. A quiet day never takes one away.',
  done: 'Keep going',
};
