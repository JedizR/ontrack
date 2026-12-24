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

export const update = {
  ready: 'A new version is ready',
  action: 'Update',
};

/** Captions that continue the number above or before them ("620" then "to go"), so they start in lower case. */
export const after = {
  ofKcal: (n: string) => `of ${n} kcal`,
  ofGrams: (n: string) => `of ${n} g`,
  toGo: 'to go',
  kmh: 'km/h',
  /** what a body burns, as onboarding comes to know more of it */
  burnt: { bmr: 'at rest', movement: 'you burn', training: 'if you train' },
  kcalToday: 'kcal today',
  kcalTomorrow: 'kcal tomorrow',
  years: (n: string) => `${n} years`,
  aWeek: 'a week',
  aMonth: 'a month',
  aYear: 'a year',
  minAWeek: 'min a week',
  gADay: 'g a day',
  left: 'left',
  over: 'over',
  under: 'under',
  of: (n: string) => `of ${n}`,
  to: 'to',
  kcal: 'kcal',
  /** single facts, set apart by Facts' divider instead of joined by commas */
  kcalN: (n: string) => `${n} kcal`,
  proteinN: (n: string) => `${n} g protein`,
  carbsN: (n: string) => `${n} g carbs`,
  fatN: (n: string) => `${n} g fat`,
  min: 'min',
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
  kcalRest: 'kcal on rest days',
  kcalDay: 'kcal a day',
  measured: 'kcal a day, measured',
  sessionsDone: (n: number) => (n === 1 ? 'session done' : 'sessions done'),
  sessionsAWeek: (n: number) => (n === 1 ? 'session a week' : 'sessions a week'),
};

/** every meal ever logged, newest first, each added again in one tap */
export const meals = {
  title: 'Your meals',
  find: 'Find a meal',
  now: 'Around this time',
  kept: 'Kept',
  earlier: 'Earlier',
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
  /** a small link under the three goals that shows two more */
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

/** training days, one tap, then what is trained */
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

/** the iPhone app's one notification, a little before the usual lunch, and its switch in Profile */
export const lunch = {
  title: 'Lunch soon',
  line: 'One photo is enough.',
  row: 'Lunch nudge',
  rowLine: 'One a day, shortly before you usually eat',
  denied: "Allow notifications for Ontrack in your iPhone's Settings",
};

export const sheet = { close: 'Close', throw: 'Swipe a card away' };

export const toast = {
  undo: 'Undo',
  mealDeleted: 'Meal deleted',
  mealSaved: 'Kept in your meals',
  mealUnsaved: 'No longer kept',
  changesSaved: 'Changes saved',
  notLoaded: 'That needs a connection the first time.',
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
  theme: 'Theme',
  textSize: 'Text size',
  system: 'Auto',
  light: 'Light',
  dark: 'Dark',
  m: 'Default',
  l: 'Large',
  xl: 'Larger',
};
