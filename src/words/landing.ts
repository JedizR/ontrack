/**
 * L1, the landing page for a signed-out visitor (SCREENS.md section 3). Words between asterisks read in violet in the
 * headline, and sit in pills in the statement. Words from onboarding COPY.md section 3.1 and the voice guide.
 */
export const landing = {
  signin: 'Sign in',
  start: 'Build your plan',
  noAccount: 'No account until you save it.',
  /** the time in the phones' status bars, as Apple's own pictures show it */
  phoneTime: '9:41',
  promise: 'Eat for the body *you are training for.*',
  lead: 'Your daily calories and protein, from published equations and how you train. Raised on training days, and checked against your weigh-ins every week.',
  statement: 'Ontrack builds your target from *how you train*, logs a meal from *one photo*, and corrects it from *your own weigh-ins* every week.',
  log: {
    tag: 'Logging',
    title: 'One photo logs a meal.',
    lead: 'Ontrack names each food and estimates the grams. Calories come from published food tables wherever there is a match, and an estimate says it is one.',
    cards: [
      { title: 'Snap the plate', line: 'Each food with its grams, ready to adjust before you add it.' },
      { title: 'Scan the barcode', line: 'Packaged food logged from its barcode, with Open Food Facts or a photo of the label.' },
      { title: 'Thai food by name', line: 'Thai dishes from published food tables, Thai ones first, found in English or in Thai script.' },
      { title: 'Shakes by the scoop', line: 'Set up your tub once, then log a shake in three taps.' },
    ],
  },
  train: {
    tag: 'Training',
    title: 'Your training sets the target.',
    lead: 'Tell Ontrack your week. Each session adds its own energy to the day you train, so training days get more food than rest days.',
    cards: [
      { title: 'More food on training days', line: 'Session energy comes from the Compendium of Physical Activities and goes to that day only.' },
      { title: 'A floor for lifters who struggle to gain', line: 'With a gain goal the target is a floor to reach, not a ceiling. If the scale stays flat, the check-in raises it.' },
    ],
  },
  checkin: {
    tag: 'Check-in',
    title: 'Corrected every week.',
    lead: 'Equations are a starting point. Your weigh-ins and meals show what your body really uses, and the target follows.',
    steps: [
      { title: 'Weigh in', line: 'On a few mornings a week. Your check-in reads from them.' },
      { title: 'Log your meals', line: 'A photo, a scan or a search.' },
      { title: 'Choose your next target', line: 'Once a week Ontrack proposes one, with the reason. Use it or keep yours. Nothing changes on its own.' },
    ],
  },
  friends: {
    tag: 'Friends',
    title: "Your friends' meals, on a map.",
    lead: 'Add friends by their handle. Share a meal to the map when you want to, and see where your friends ate theirs.',
    points: [
      { title: 'Friends by request', line: 'Find people by their handle. They see what you share only once you both say yes.' },
      { title: 'Off until you share', line: 'Share to map is off for every photo. Your weight, targets and food log are never shared.' },
      { title: 'Rounded, never tracked', line: 'A shared place is rounded to about 100\u00a0m on your phone. Ontrack never follows where you go.' },
    ],
  },
  sources: {
    tag: 'Sources',
    title: 'Every number shows its work.',
    lead: 'Tap any target to see each part of it and the paper it comes from.',
    resting: 'Resting energy',
    training: 'Training energy',
    gain: 'Gain pace',
    thai: 'Thai dishes',
    thaiSource: 'Thai Food Composition Database, Mahidol University',
    // 05, the card turned over (a card's own words, in the cards' order)
    showFound: 'Show what it found',
    insights: [
      'Worked out from 498 adults measured at rest. Later reviews found it the closest everyday formula for most people.',
      'Every activity has a measured cost, its MET. Ontrack multiplies it by your weight and your minutes.',
      'For lifters building muscle, gaining a quarter to half a percent of body weight a week keeps the extra fat small.',
      'Thai dishes as they are cooked here, from Mahidol University\'s food lab. A plate\'s oil and sauce are counted.',
    ],
  },
  // R5: the scan on the first phone, the foods in its photo found one by one (the shot's own meal)
  scan: { label: 'Ontrack reading the photo', chips: ['Holy basil pork', 'Fried eggs', 'Jasmine rice'], total: '752 kcal' },
  // R5: 06, the plans (freemium)
  plans: {
    tag: 'Plans',
    title: 'Free to start. Pro when you want more.',
    lead: 'Every way to track stays free, with AI every day. Pro takes the limits off.',
    billing: 'Billing',
    monthly: 'Monthly',
    yearly: 'Yearly',
    free: 'Free',
    freeLine: 'Track everything, with AI every day.',
    pro: 'Pro',
    proLine: 'AI on every meal, and a coach that adapts.',
    zero: '฿0',
    monthOf: (n: string) => `฿${n} a month, billed yearly`,
    save: (n: string) => `Save ${n}%`,
    trial: (n: string) => `${n} days free`,
    freeAi: (n: string) => `${n} AI meal logs a day`,
    freeAdvice: (n: string) => `${n} answers a month from Ask Ontrack and Adjust with AI`,
    freeHas: ['Search, barcode and quick add', 'Targets and the weekly check-in', 'Training plan with Done', 'Friends and the food map'],
    proHas: ['Unlimited AI meal logs', 'Unlimited Ask Ontrack and Adjust with AI', 'Week recap written by AI', 'Everything in Free'],
  },
  cta: {
    words: ['Plan.', 'Log.', 'Adjust.'],
    line: 'Your calories and protein for training days and rest days, from how you train.',
    account: 'Already have an account?',
  },
  footer: {
    keep: 'Keep your calories',
    year: 'Ontrack 2026',
  },
  alt: {
    today: 'Today on a training day: 1,980 of 2,070 kcal eaten and on track, with protein, carbs and fat below',
    photo: 'The review after a photo of basil pork with rice and a fried egg: each food with its grams and calories',
    scan: 'A scanned packet of instant noodles: 260 kcal a serving from Open Food Facts, with the amount to add',
    thai: 'Search in Thai script: rice noodles, pad kee mao, boat noodles and more, each with its calories',
    supplement: 'Whey protein, two scoops with 242 ml of whole milk: 393 kcal and 55.9 g protein',
    train: 'Train: four strength sessions a week, adding 137 kcal a day on average',
    progress: 'Progress: the weight trend at 60 kg and 12 days on track, gaining 0.1 percent a week against a target of 0.5',
    map: 'The food map around Bangkok: photo pins with each friend\'s avatar, one with 2 more at the same spot, and Search for friends below',
    checkin: 'The weekly check-in proposing a raise to 2,560 kcal on training days and 2,320 on rest days',
  },
};
