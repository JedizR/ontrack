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
  /** an activity added by hand */
  takeOff: 'Take it off the day',
  skipEffect: 'Skip it, and the day uses your rest target.',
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
  /** the same, under a circle */
  finishShort: 'Finish',
  finishedShort: 'Finished',
  activity: 'Activity',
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
  /** beside the one before it: "0.4 kg less than Monday" */
  less: (w: string, day: string) => `${w} less than ${/^(Today|Yesterday)$/.test(day) ? day.toLowerCase() : day}`,
  more: (w: string, day: string) => `${w} more than ${/^(Today|Yesterday)$/.test(day) ? day.toLowerCase() : day}`,
  same: (day: string) => `The same as ${/^(Today|Yesterday)$/.test(day) ? day.toLowerCase() : day}`,
  saved: (w: string) => `${w} saved`,
  save: (w: string) => `Save ${w}`,
  /** a value far from the one before it, asked about once */
  odd: (gap: string) => `${gap}. Is that right?`,
  sure: (w: string) => `Yes, save ${w}`,
};

export const week = {
  label: 'This week',
  /** Monday first */
  /** one letter on each day button, Monday first */
  letters: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  onTrackDay: (date: string) => `${date}, on track`,
  overDay: (date: string) => `${date}, over the target`,
};

// an activity on a rest day, for that day only (Oura's Add an activity)
export const activity = {
  title: 'Add an activity',
  kind: 'What did you do',
  kinds: { walk: 'Walk', run: 'Run', ride: 'Ride', strength: 'Strength', sport: 'Sport', yoga: 'Yoga' },
  minutes: 'Minutes',
  effort: 'How hard',
  added: (name: string) => `${name} added`,
};

export const session = {
  expired: 'Sign in again to keep backing up',
  expiredLead: 'Your data is safe in this browser.',
  wrongAccount: (email: string) => `The changes in this browser belong to ${email}. Sign in with that account to back them up.`,
  bringing: 'Bringing your data over',
};

/** What the day has to say, as cards tucked behind the dock */
export const pile = {
  label: (n: string) => (n === '1' ? 'One card for you' : `${n} cards for you`),
  week: 'Your week is ready',
  weekLine: 'What you ate, what you weighed, and what it says about your target.',
  requests: (n: string) => (n === '1' ? 'Someone wants to eat with you' : `${n} people want to eat with you`),
  requestsLine: 'They see only what you share.',
  requestsGo: 'See who',
  badge: 'You earned this',
  checkin: 'See the check-in',
  written: 'Written by AI',
};

/** The first-week guide on Today: three steps in the plan's first 7 days, the first check-in as their payoff */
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
