export const signin = {
  save: 'Save your plan',
  welcomeBack: 'Welcome back',
  lead: 'Your plan backs up to your account.',
  google: 'Continue with Google',
  or: 'Or',
  email: 'Email',
  sendCode: 'Send code',
  sending: 'Sending',
  codeSent: (email: string) => `Enter the 6 digit code we sent to ${email}.`,
  code: 'Code',
  checking: 'Checking the code',
  sendAgain: 'Send again',
  sendAgainIn: (s: string) => `Send again in ${s} s`,
  sentAgain: 'We sent a new code',
  otherEmail: 'Use another email',
  badEmail: 'Enter an email address, like name@example.com.',
  wrongCode: 'That code did not match.',
  expired: 'That code has expired. Send a new one.',
  offline: 'You are offline. Connect to the internet to sign in.',
  rateLimited: 'Too many tries. Wait a few minutes, then send a new code.',
  failed: 'Sign in did not work. Try again in a moment.',
  legal: 'By signing in you accept the Terms and the Privacy notice.',
};

/** What the app says the first time it opens, one sentence at a time. */
export const welcome = {
  beats: [
    ['The quietest calorie tracker.', 'Take one photo. Then eat.'],
    ['One photo, one number.', 'Thai food read properly, oil included.'],
    ['Your target moves when you do.', 'A few questions set it.\nNo account until you save it.'],
  ],
  signin: 'I have an account',
};

export const onboarding = {
  label: 'Set up your plan',
  back: 'Back',
  continue: 'Continue',
  progress: (n: string, total: string) => `Step ${n} of ${total}`,
  leave: 'Leave setup',
  soFarLabel: { bmr: (n: string) => `You burn ${n} kcal a day at rest`, movement: (n: string) => `You burn ${n} kcal a day`, training: (n: string) => `You burn ${n} kcal on a day you train` },
  age: (n: string) => `${n} years old`,
  toLose: (w: string) => `${w} to lose`,
  toGain: (w: string) => `${w} to gain`,
  /** while the plan is worked out: what, and where the method is from (docs/SOURCES.md S1, S5, S4, S8, S9, S7, S15) */
  building: 'Building your plan',
  built: 'Your plan is ready',
  between: (a: string, b: string) => `${a} to ${b}`,
  beats: {
    rest: ['Energy at rest', 'Mifflin and St Jeor, 1990'],
    training: ['Your training days', 'Compendium of Physical Activities, 2024'],
    movement: ['Your daily movement', 'FAO, WHO and UNU, 2004'],
    protein: ['Protein for your goal', 'Morton and colleagues, 2018'],
    lose: ['A pace that keeps muscle', 'Helms and colleagues, 2014'],
    gain: ['A pace that limits fat', 'Iraki and colleagues, 2019'],
    maintain: ['Your healthy weight', 'World Health Organization, 2000'],
  },
};

export const screening = {
  q: 'Before we start',
  lead: 'Tick any that apply.',
  pregnant: 'Pregnant or breastfeeding',
  medical: 'A condition or medicine that affects diet',
  eatingDisorder: 'An eating disorder, now or before',
  none: 'None of these',
  disclaimer: 'General wellness guidance, not medical advice.',
};

export const advice = {
  title: 'Plan this with your doctor',
  body: ['Thank you for telling us.', 'Your energy needs can differ from what general equations predict. We recommend setting targets with your doctor or a dietitian.', 'Ontrack can still help you track, with a maintenance target only.'],
  edTitle: 'Support comes first',
  edBody: ['Thank you for telling us.', 'Counting calories without professional support can make an eating disorder harder. We advise against tracking unless your care team agrees.', 'You can leave setup now. If your care team agrees, Ontrack sets a maintenance target only.'],
  maintain: 'Use a maintenance target',
};

export const born = {
  q: 'What year were you born?',
  field: 'Year',
  invalid: (from: string, to: string) => `Enter a year from ${from} to ${to}.`,
};

export const young = {
  title: 'This plan is for adults',
  body: (age: string) => `Ontrack sets calorie targets for people ${age} and over, because younger bodies are still growing and need a different approach. A doctor or a school nurse can help you plan meals around training.`,
};

export const goalStep = {
  qLose: 'What weight are you aiming for?',
  qGain: 'What weight are you building to?',
  caption: 'Optional. It marks your finish line.',
  range: (a: string, b: string) => `Healthy for you: ${a} to ${b}`,
  today: 'Today',
  goal: 'Goal',
  skip: 'Skip',
};

export const body = {
  qHeight: 'How tall are you?',
  qWeight: 'What do you weigh?',
  caption: 'Only you see it.',
  height: 'Height',
  weight: 'Weight',
  units: 'Units',
  metric: 'Metric',
  imperial: 'Imperial',
  heightRange: (from: string, to: string) => `Enter a height from ${from} to ${to}.`,
  weightRange: (from: string, to: string) => `Enter a weight from ${from} to ${to}.`,
};

export const plan = {
  title: 'Your plan',
  onRest: (n: string) => `${n} on rest days`,
  trainOn: (days: string) => `Training days: ${days}`,
  expectLose: (kg: string) => `About ${kg} down a week.`,
  expectGain: (kg: string) => `About ${kg} up a week.`,
  expectHold: 'Your weight holds steady.',
  recomp: "The gentle pace with a cut's protein, so muscle can still grow while you lift.",
  estimate: 'Corrected from your own results after two weeks.',
  toGo: (w: string) => `${w} to go`,
  how: 'How your target is calculated',
  howTraining: 'For a training day',
  howEven: 'Every day, training averaged',
  howRest: 'For a rest day',
  bmr: 'Resting energy',
  movement: 'Daily movement',
  results: 'From your results',
  resultsLine: 'What your check-ins measured',
  training: 'Training',
  goal: 'Goal adjustment',
  floorLift: 'Raised to the minimum',
  total: 'Daily target',
  assumption: 'Working assumption',
  provisional: 'Its source is still being checked',
  bodyFat: 'Body fat',
  bodyFatHint: 'If you know it, resting energy comes from your lean mass.',
  goalWeight: 'Goal weight',
  goalWeightBy: (month: string) => `Around ${month}`,
  goalWeightHint: 'Optional. Does not change your target.',
  goalWeightLow: (min: string) => `A goal weight below ${min} is not offered. It would put your BMI under the healthy range.`,
  even: 'Same target every day',
  noneYet: 'None yet',
  save: 'Save my plan',
  flags: {
    floor: (n: string) => `Your target never goes below the minimum of ${n} kcal a day.`,
    deficitCap: (pct: string) => `We limited the deficit to ${pct} percent of your maintenance.`,
    surplusCap: (pct: string) => `We limited the surplus to ${pct} percent of your maintenance.`,
    maintainOnly: 'From your answers at the start, Ontrack sets a maintenance target only.',
  },
  doctor: 'See a doctor first',
  doctorBody: (bmi: string) => `Your BMI is under ${bmi}. We suggest a visit to your doctor before you change how you eat.`,
};
