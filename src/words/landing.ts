/** The landing page. One sentence a scene; the interface beside it says the rest. */
export const landing = {
  title: 'The quietest calorie tracker.',
  line: 'Take one photo. Then eat.',
  start: 'Start',
  signin: 'Sign in',
  noAccount: 'No account until you save it.',
  one: {
    title: 'One photo, one number.',
    dish: 'Basil pork on rice',
  },
  thai: {
    title: 'Thai food read properly, oil included.',
    parts: { pork: ['Basil pork', 'กะเพราหมูสับ'], rice: ['Jasmine rice', 'ข้าวสวย'], egg: ['Fried egg', 'ไข่ดาว'], oil: ['Cooking oil', 'น้ำมัน'] },
  },
  move: {
    title: 'Your target moves when you do.',
    label: 'The day',
    adds: (n: string) => `An hour of lifting adds ${n} kcal`,
    none: 'No session, nothing added',
  },
  check: {
    title: 'Once a week, your own results correct it.',
    from: 'Three weeks ago',
    to: 'Today',
    chart: 'Three weeks of weigh-ins with the trend going slowly down',
    was: (n: string) => `Was ${n} kcal`,
    why: (kg: string) => `You ate to your target and still lost ${kg} kg a week. Your body uses more than the formula said.`,
  },
  table: {
    title: 'Friends see your plate, never your weight.',
    names: ['You', 'Ploy', 'Mek', 'Nina', 'Bank'],
    full: 'Full table',
  },
  plans: {
    title: (n: string) => `${n} photos a day, free.`,
    free: 'Free',
    freeLine: 'Search and barcodes, your target, your training and your friends, always.',
    pro: 'Pro',
    proLine: (days: string) => `As many photos as you eat. ${days}\u00a0days free first.`,
    price: (n: string) => `฿${n}`,
    month: 'a month',
    year: (n: string) => `or ฿${n} a year`,
  },
  sources: {
    title: 'Every number has a source.',
    resting: 'Energy at rest',
    training: 'Energy in training',
    protein: 'Protein',
    thai: 'Thai dishes',
    thaiSource: 'Mahidol University food tables',
  },
  end: 'Start with your next meal.',
  /** the main plate, for someone who cannot see it */
  plate: 'Basil pork with rice and a fried egg, from above',
};
