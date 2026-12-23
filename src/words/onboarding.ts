export const signin = {
  save: 'Save your plan',
  welcomeBack: 'Welcome back',
  lead: 'Your plan stays in this browser and backs up to your account for your other devices.',
  google: 'Continue with Google',
  or: 'Or',
  email: 'Email',
  sendCode: 'Send code',
  sending: 'Sending',
  codeSent: (email: string) => `Enter the 6 digit code we sent to ${email}.`,
  codeWhy: 'We email you a 6 digit code. Type it here, even if you open the email on another device.',
  code: 'Code',
  checking: 'Checking the code',
  sendAgain: 'Send again',
  sendAgainIn: (s: string) => `Send again in ${s} s`,
  sentAgain: 'We sent a new code',
  otherEmail: 'Use another email',
  badEmail: 'Enter an email address, like name@example.com.',
  wrongCode: 'That code did not match. Check the email and try again.',
  expired: 'That code has expired. Send a new one.',
  offline: 'You are offline. Connect to the internet to sign in.',
  rateLimited: 'Too many tries for now. Wait a few minutes, then send a new code.',
  failed: 'Sign in did not work. Try again in a moment.',
  /** M9a: the small print, with Terms and Privacy as links under it */
  legal: 'By signing in you accept the Terms and the Privacy notice.',
};

/** R1: the bell */
export const onboarding = {
  label: 'Set up your plan',
  /** U1a: the short screen before Your plan; each row names work the engine does */
  building: 'Building your plan',
  buildEnergy: 'Daily energy use',
  buildDays: 'Training day targets',
  buildEvery: 'One daily target',
  buildProtein: 'Protein for your goal',
  buildPace: 'Safe pace',
  buildSources: 'Sources for each number',
  buildPercent: (n: string) => `${n} percent`,
  built: 'Your plan is ready',
  back: 'Back',
  continue: 'Continue',
  progress: (n: string, total: string) => `Step ${n} of ${total}`,
  leave: 'Leave setup',
  soFar: 'So far',
  soFarLabel: (n: string) => `So far, ${n} kcal`,
};

export const screening = {
  q: 'Before we start',
  lead: 'Tick any that apply.',
  pregnant: 'Pregnant or breastfeeding',
  medical: 'A condition or medication that affects diet',
  eatingDisorder: 'A current or past eating disorder',
  none: 'None of these apply',
  disclaimer: 'Ontrack gives general wellness guidance, not medical advice.',
};

export const advice = {
  thanks: 'Thank you for telling us.',
  title: 'Plan this with your doctor',
  body: 'Your energy needs can differ from what general equations predict. We recommend setting targets with your doctor or a dietitian.',
  offer: 'Ontrack can still help you track, with a maintenance target only.',
  edTitle: 'Support comes first',
  edBody: 'Counting calories without professional support can make an eating disorder harder. We advise against tracking unless your care team agrees.',
  edOffer: 'You can leave setup now. If your care team agrees, Ontrack sets a maintenance target only.',
  maintain: 'Track with a maintenance target',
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

/** R2: goal weight, its own step (the owner) */
export const goalStep = {
  qLose: 'What weight are you aiming for?',
  qGain: 'What weight are you building to?',
  caption: 'Optional. It marks your finish line.',
  range: (a: string, b: string) => `Healthy for you: ${a} to ${b}`,
  today: (w: string) => `Today ${w}`,
  goal: (w: string) => `Goal ${w}`,
  inRange: 'Healthy',
  below: 'Below the range',
  above: 'Above the range',
  skip: 'Skip for now',
};

export const body = {
  q: 'Height and weight',
  caption: 'Your first weigh-in. Only you see it.',
  height: 'Height',
  weight: 'Weight',
  feet: 'Height in feet',
  inches: 'Height in inches',
  units: 'Units',
  metric: 'Metric',
  imperial: 'Imperial',
  heightRange: (from: string, to: string) => `Enter a height from ${from} to ${to}.`,
  weightRange: (from: string, to: string) => `Enter a weight from ${from} to ${to}.`,
};

export const plan = {
  title: 'Your plan',
  onRest: (n: string) => `${n} on rest days`,
  expectLose: (kg: string) => `Expect to lose about ${kg} a week.`,
  expectGain: (kg: string) => `Expect to gain about ${kg} a week.`,
  expectHold: 'Expect your weight to hold steady.',
  /** the in-between goal (U1a): why its pace is fixed */
  recomp: "The gentle pace with a cut's protein, so muscle can still grow while you lift.",
  estimate: 'This is a starting estimate. Ontrack corrects it from your results after two weeks.',
  toGo: (w: string) => `${w} to go`,
  how: 'How your target is calculated',
  howTraining: 'For a training day',
  howEven: 'Every day, training averaged',
  howRest: 'For a rest day',
  bmr: 'Resting energy',
  movement: 'Daily movement',
  training: 'Training',
  goal: 'Goal adjustment',
  floorLift: 'Raised to the minimum',
  total: 'Daily target',
  assumption: 'Working assumption',
  provisional: 'Being checked',
  bodyFat: 'Body fat',
  bodyFatHint: 'If you know it, resting energy comes from your lean mass.',
  goalWeight: 'Goal weight',
  goalWeightHint: 'Optional. Does not change your target.',
  goalWeightLow: (min: string) => `A goal weight below ${min} is not offered. It would put your BMI under the healthy range.`,
  even: 'Same target every day',
  noneYet: 'None yet',
  save: 'Save this plan',
  saveLine: 'Next: sign in with Google or an email code.',
  flags: {
    floor: (n: string) => `Your target never goes below the minimum of ${n} kcal a day.`,
    deficitCap: (pct: string) => `We limited the deficit to ${pct} percent of your maintenance.`,
    surplusCap: (pct: string) => `We limited the surplus to ${pct} percent of your maintenance.`,
    maintainOnly: 'From your answers at the start, Ontrack sets a maintenance target only.',
  },
  doctor: 'See a doctor first',
  doctorBody: (bmi: string) => `Your BMI is under ${bmi}. We suggest a visit to your doctor before you change how you eat.`,
};
