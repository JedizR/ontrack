export const account = {
  backup: 'Backup',
  backedUp: 'Everything is backed up',
  waiting: (n: string) => (n === '1' ? '1 change waiting to back up' : `${n} changes waiting to back up`),
  signOut: 'Sign out',
  signingOut: 'Signing out',
  unsent: (n: string) => `${n === '1' ? '1 change is' : `${n} changes are`} not backed up yet. Signing out deletes them from this phone.`,
  signOutAnyway: 'Sign out anyway',
  delete: 'Delete account',
  deleteLead: 'This deletes your account and everything in it, on every device. It cannot be undone.',
  deleteConfirm: 'Type your email to confirm',
  deleting: 'Deleting',
  deleteFailed: 'Your account was not deleted. Check your connection and try again.',
  back: 'Back',
};

export const membership = {
  /** the plan in a word or two, beside "Ontrack Pro" */
  free: 'You are on Free',
  on: 'On',
  trialEnds: (d: string) => `Free trial until ${d}`,
  renews: (d: string) => `Renews ${d}`,
  ends: (d: string) => `Until ${d}, then Free`,
  cancel: 'Cancel Pro',
  resume: 'Keep Pro',
  cancelled: 'Pro stays until the end of this period.',
  resumed: 'Pro carries on.',
  failed: 'That did not go through. Try again when you are online.',
};

export const settings = {
  // the list: a title, and beside it how it is set now
  goal: 'Goal',
  goals: { gain: 'Gain', lose: 'Lose', maintain: 'Maintain' },
  body: 'Body',
  training: 'Training',
  daysAWeek: (n: string) => `${n} ${n === '1' ? 'day' : 'days'} a week`,
  noTraining: 'None yet',
  checkinDay: 'Check-in day',
  food: 'Food and units',
  reminders: 'Reminders',
  remindersOn: (n: string) => (n === '0' ? 'Off' : `${n} on`),
  look: 'Look and text size',
  photos: 'Photos and privacy',
  nothingShared: 'Nothing shared',
  shared: (n: string) => `${n} ${n === '1' ? 'meal' : 'meals'} shared`,
  data: 'Your data',
  backedUp: 'Backed up',
  waiting: (n: string) => `${n} waiting`,
  offline: 'Offline',
  about: 'Help and about',
  version: (v: string) => `Version ${v}`,

  // food and units
  units: 'Units',
  dayEnds: 'My day ends at',
  midnight: 'Midnight',
  dayEndsLine: 'Food you log before this hour counts for the day before.',
  dayEndsShort: (time: string) => `Day ends ${time}`,
  thai: 'Thai dishes first',
  thaiLine: 'When you search for a food',

  // reminders
  remindersLine: 'They show on Today. Your phone stays silent.',
  remindersLineApp: 'The first one is a notification. The others show on Today.',
  remindCheckin: 'Weekly check-in',
  remindCheckinLine: (day: string) => `On ${day}`,
  remindEasy: 'Easy foods in the evening',
  remindEasyLine: (time: string) => `From ${time}, when you want to gain and have food left`,

  // look and text size
  autoLine: "Auto follows your phone's own setting.",

  // photos and privacy
  privacyLine: 'Ontrack keeps a small copy of each meal photo, never the full one. Your name and place do not go with it when it is read.',
  sharedMeals: 'Shared with friends',
  policy: 'The whole privacy page',
  privacy: 'Privacy',

  // your data
  exportAll: 'Copy of your data',
  exportAllLine: 'Everything you logged, in one file',
  exportMeals: 'Meals for a spreadsheet',
  exportMealsLine: 'One line for each food',
  exported: 'The file is in your downloads',
  syncNow: 'Back up now',
  offlineLine: 'You are offline. Changes wait on this phone',

  // help and about
  report: 'Report a problem',
  reportSubject: 'Ontrack problem',
  reportBody: (version: string, device: string) => `What happened:\n\n\nOntrack ${version}\n${device}`,
  terms: 'Terms',

  // the body page
  sex: 'Sex',
  birthYear: 'Birth year',
  height: 'Height',
  weight: 'Weight',
  movement: 'Daily movement',
  experience: 'Lifting experience',
  newTarget: 'From tomorrow',
  targetSame: 'Your target stays as it is.',
  useTarget: 'Use the new target',
  saveChanges: 'Save changes',
  saved: 'Saved. Your targets change from tomorrow',
  savedOnly: 'Saved',
};

export const profile = {
  title: 'Settings',
  noName: 'Add a name for friends',
  edit: 'Edit',
  days: (n: number) => (n === 1 ? 'Day' : 'Days'),
  meals: (n: number) => (n === 1 ? 'Meal' : 'Meals'),
  friends: (n: number) => (n === 1 ? 'Friend' : 'Friends'),
  waiting: (n: string) => `${n} waiting`,
};
