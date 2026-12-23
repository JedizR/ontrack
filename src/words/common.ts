export const app = { name: 'Ontrack' };

export const tabs = {
  label: 'Tabs',
  today: 'Today',
  train: 'Train',
  progress: 'Progress',
};

export const shell = {
  add: 'Add a meal',
  account: 'Profile',
  signIn: 'Sign in',
};

export const empty = {
  today: 'Your meals and targets for the day will show here.',
  train: 'Your weekly program will show here.',
};

export const update = {
  ready: 'A new version is ready',
  action: 'Update',
};

/** Captions that continue the number above or before them ("620" then "to go"), so they start in lower case. */
export const after = {
  glanceDays: (n: string) => `of ${n} days`,
  glanceKcal: 'kcal a day',
  ofKcal: (n: string) => `of ${n} kcal`,
  ofGrams: (n: string) => `of ${n} g`,
  toGo: 'to go',
  /** R2: the hero leads with what is left (Cal AI); captions that continue the number */
  kcalToGo: 'kcal to go',
  kcalLeft: 'kcal left',
  kcalOver: 'kcal over',
  /** R2: Progress's boxes, under their figure */
  kcalADay: 'kcal a day',
  kcalInAvg: 'kcal eaten a day, average',
  lastWeigh: 'last weigh-in',
  kmh: 'km/h',
  kcalOutAvg: 'burned a day',
  gAvg: 'g a day, average',
  target: 'target',
  sessionsOf: (n: string) => `of ${n} planned sessions`,
  lifted: 'lifted',
  aWeek: 'a week',
  /** R5: after a price */
  sessions: 'sessions',
  aMonth: 'a month',
  aYear: 'a year',
  forever: 'forever',
  minAWeek: 'min a week',
  daysOf: (n: string, of: string) => `${n} of ${of}`,
  perDay: 'a day',
  gADay: 'g a day',
  ofPlannedShort: (n: string) => `of ${n} done`,
  left: 'left',
  over: 'over',
  kcal: 'kcal',
  /** U1b: single facts, set apart by Facts' divider instead of joined by commas */
  kcalN: (n: string) => `${n} kcal`,
  proteinN: (n: string) => `${n} g protein`,
  carbsN: (n: string) => `${n} g carbs`,
  fatN: (n: string) => `${n} g fat`,
  minN: (n: string) => `${n} min`,
  g: 'g',
  ml: 'ml',
  /** what a stepper counts, inside "Less grams" */
  grams: 'grams',
  millilitres: 'millilitres',
  kg: 'kg',
  lb: 'lb',
  cm: 'cm',
  ft: 'ft',
  in: 'in',
  percent: '%',
  kcalTraining: 'kcal on training days',
  kcalDay: 'kcal a day',
  sessionsWeek: (n: string) => (n === '1' ? 'session a week' : 'sessions a week'),
  minutesWeek: 'minutes a week',
  proteinDay: 'g protein a day',
  trend: 'trend',
  percentWeek: 'percent a week',
  kcalWeekAvg: 'kcal a day, weekly average',
  measured: 'kcal a day, measured',
  formula: 'kcal a day, formula',
  ofPlanned: (n: string) => `of ${n} planned ${n === '1' ? 'session' : 'sessions'} done`,
  /** R3: Progress's captions that continue a number */
  days: 'days',
  onTrack: 'on track',
  weighIns: 'weigh-ins',
};

/** R7: every meal ever logged, newest first, each added again in one tap */
export const meals = {
  title: 'Your meals',
  find: 'Find a meal',
  last: (day: string) => `Last ${day}`,
  none: 'No meal matches that.',
};

export const source = {
  database: 'Database',
  estimate: 'Estimate',
  manual: 'Quick add',
  yours: 'Yours',
  off: 'Open Food Facts',
  label: 'Label',
  typical: 'Typical',
};

export const sync = {
  syncing: 'Backing up your changes',
  offline: 'Offline. Changes stay in this browser until you reconnect',
  attention: 'Not backed up yet. Your data is safe in this browser',
};

export const units = {
  ftIn: (ft: string, inches: string) => `${ft} ft ${inches} in`,
};

export const goal = {
  q: 'What is your goal?',
  gain: 'Build muscle',
  gainLine: 'Gain steadily.',
  lose: 'Lose weight',
  loseLine: 'Keep your muscle.',
  maintain: 'Maintain',
  maintainLine: 'Eat to match training.',
  /** U1a: a small link under the three goals that shows two more */
  more: "Other goals",
  weight: 'Gain weight',
  weightLine: 'Gain faster if you are lean.',
  recomp: 'Lose fat and build muscle',
  recompLine: 'A small deficit, more protein.',
};

export const sex = {
  q: 'What is your sex?',
  caption: 'Energy at rest differs by sex. Used only for that.',
  male: 'Male',
  female: 'Female',
  unspecified: 'Prefer not to say',
  unspecifiedLine: 'Uses the midpoint.',
};

export const move = {
  q: 'How much do you move?',
  caption: 'On a usual day, not counting workouts.',
  seated: 'Mostly sitting',
  light: 'Some walking',
  moving: 'On your feet',
  physical: 'Physical job',
  under: (n: string) => `Under ${n} steps a day`,
  between: (a: string, b: string) => `${a} to ${b} steps a day`,
  over: (n: string) => `Over ${n} steps a day`,
};

/** O1: training days, one tap, then what is trained */
export const days = {
  q: 'How many days a week do you train?',
  caption: 'Lifting, cardio and sport all count.',
  none: 'Not yet',
};

export const kind = {
  q: 'What do you train?',
  caption: 'Sport counts as cardio.',
  lifting: 'Lifting',
  // the session lengths show on Your plan, so the answers only say what each covers
  liftingLine: 'Weights or bodyweight',
  cardio: 'Cardio',
  cardioLine: 'Running, cycling, swimming',
  both: 'Both',
  bothLine: 'Lifting first, cardio later',
};

export const pace = {
  q: 'Pace',
  gentle: 'Gentle',
  steady: 'Steady',
  faster: 'Faster',
  lean: 'Lean',
  standard: 'Standard',
  noLose: (bmi: string) => `Ontrack does not set a weight loss target below a BMI of ${bmi}. Your plan keeps your weight steady.`,
  gentleOnly: (bmi: string) => `Below a BMI of ${bmi}, only the gentle pace is offered.`,
  noFaster: (bmi: string) => `The faster pace is offered from a BMI of ${bmi}.`,
  leanOnly: 'After three years of training, gains come slower, so only the lean pace is offered.',
  /** gain at BMI 20 or more (F19); not noFaster, which is the loss pace's 25 */
  noFasterGain: (bmi: string) => `The faster pace is offered below a BMI of ${bmi}.`,
  /** F19's words for the faster gain pace */
  fasterGain: 'A faster gain, with more of it as fat than at the lean pace.',
};

/** the iPhone app's one notification, a little before the usual lunch, and its switch in Settings */
export const lunch = {
  title: 'Lunch soon',
  line: 'One photo is enough.',
  row: 'Lunch nudge',
  rowLine: 'One a day, shortly before you usually eat',
  denied: 'Allow notifications for Ontrack in the iPhone’s Settings',
};

export const sheet = { close: 'Close' };

export const toast = {
  undo: 'Undo',
  mealDeleted: 'Meal deleted',
  mealSaved: 'Saved to your meals',
  mealUnsaved: 'Removed from your meals',
  changesSaved: 'Changes saved',
};

export const wheel = {
  /** the tenths column of a decimal wheel, read after its label */
  tenths: (label: string) => `${label}, tenths`,
};

export const picker = {
  save: 'Save',
  clear: 'Clear',
};

export const stepper = {
  less: (what: string) => `Less ${what}`,
  more: (what: string) => `More ${what}`,
};

export const loading = 'Loading';

export const prefs = {
  /** the app's style: R3's cards on a tray with glass (Tray, the default) or flat boxes (Bento) */
  look: 'Style',
  looks: { tray: 'Tray', bento: 'Bento' },
  lookLines: { tray: 'Cards on a tray, with glass', bento: 'Flat boxes, no glass' },
  theme: 'Theme',
  textSize: 'Text size',
  system: 'System',
  light: 'Light',
  dark: 'Dark',
  m: 'Default',
  l: 'Large',
  xl: 'Larger',
};
