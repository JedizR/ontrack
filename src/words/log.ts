export const add = {
  title: 'Add a meal',
  prompt: 'What did you eat?',
  library: 'Photos',
  write: 'Type',
  listLabel: 'Meals to add again',
  recent: 'Recent',
  saved: 'Saved',
  again: (title: string) => `Add ${title} again`,
  again0: 'Again',
  more: 'More to add',
  supplement: 'Whey',
  supplementAnother: 'Supplement',
  noRecent: 'Meals you log show here, ready to add again in one tap.',
  logged: (title: string) => `Added ${title}`,
};

export const describe = {
  hint: 'Two eggs, toast and a latte',
  hintThai: 'Pad kra pao, rice, fried egg',
  speak: 'Speak',
  stop: 'Stop',
  /** the clip, written down by the server in the languages said */
  listening: 'Listening. Speak Thai, English or both.',
  writing: 'Writing down what you said',
  nothing: 'Nothing came through. Try again a little closer to the phone.',
  offline: "You're offline. Type it instead, or try again when you're back.",
  failed: "That didn't come through. Try again, or type it.",
  micOff: "The microphone is off for Ontrack. Allow it in Settings, or type it.",
};

export const review = {
  looking: 'Looking at your meal',
  // the wait in words, one step every --d-step; the last stays until the answer comes
  steps: ['Finding each food', 'Estimating the grams', 'Looking up the food table'],
  reading: 'Reading what you wrote',
  fix: 'What is wrong',
  fixLine: 'Say it in your own words. The plate is read again with them.',
  fixHint: 'It was brown rice, and there was no egg',
  fixSend: 'Read it again',
  fixing: 'Reading it again',
  fixed: 'Read again',
  fixLimit: "You have used today's reads. Tap a food to change it by hand.",
  waiting: 'Waiting for a connection. It is read as soon as you are back.',
  typeIt: 'Type it',
  retry: 'Try again',
  notFood: 'We could not find food in that photo.',
  notFoodText: 'We could not find food in that description. Name the foods, like rice with chicken curry.',
  limit: (n: string) => `You have used today's ${n} reads. Search and quick add still work.`,
  /** the free plan's limit, and how many are left after one: "reads", as the plans card offers them */
  limitFree: (n: string) => `You have used today's ${n} free reads. Log this one by hand, or get Pro for no daily limit.`,
  freeLeft: (n: string) => (n === '0' ? 'No free reads left today' : n === '1' ? '1 free read left today' : `${n} free reads left today`),
  getPro: 'Get Pro',
  /** the AI's other guesses for an item, one tap each */
  couldBe: (name: string) => `Not ${name}? It could be`,
  offlineText: 'Describing a meal needs a connection.',
  busy: 'AI is busy right now. Try again in a few minutes, or add it by hand.',
  failed: 'Could not read the photo. Try again or add it by hand.',
  failedText: 'Could not read the description. Try again or add it by hand.',
};

export const search = {
  title: 'Search',
  field: 'Search foods',
  none: 'No food matches that. Try a simpler word, or type the calories.',
  failed: 'The food list did not load. Check your connection and try again.',
  retry: 'Try again',
  back: 'Back to results',
  /** a "1 plate" portion at another count: 1.5 plates, 2 tbsp (the unit words in foods.json) */
  times: (n: string, label: string) => label.replace(/^1 (\S+)/, (_, w: string) => `${n} ${/^(tbsp|tsp|oz|g|ml|medium|small|large|handful)$/.test(w) ? w : /(s|sh|ch|x)$/.test(w) ? `${w}es` : `${w}s`}`),
  portion: 'Portion',
  grams: 'Grams',
  add: (kcal: string) => `Add ${kcal} kcal`,
  from: (source: string) => `Values from ${source}.`,
  terms: 'Terms of use',
  page: 'Source page',
};

export const quick = {
  title: 'Quick add',
  calories: 'Calories',
  protein: 'Protein',
  carbs: 'Carbs',
  fat: 'Fat',
  name: 'Name',
  optional: 'Optional',
  nameHint: 'What was it? (optional)',
  tooMuch: (n: string) => `Enter up to ${n} kcal at a time.`,
  tooMuchGrams: (n: string) => `Enter up to ${n} g.`,
};

/** "Yesterday" on a button, "yesterday" inside a sentence; a weekday or a date as it is */
const within = (day: string) => (/^(Today|Yesterday)$/.test(day) ? day.toLowerCase() : day);

export const meal = {
  title: 'Meal',
  name: 'Name',
  rename: 'Rename the meal',
  time: 'Time',
  /** when it was eaten: the day and the time, on one line */
  eaten: 'Eaten',
  day: 'Day',
  today: 'Today',
  yesterday: 'Yesterday',
  movedTo: (day: string) => `Moved to ${within(day)}`,
  /** what the reader made of the photo, or the words, and how sure it is */
  read: { photo: 'Read from your photo.', text: 'Read from your words.' },
  sure: { high: 'It is sure of every food.', medium: 'Amounts are close.', low: (n: string) => (n === '1' ? 'One amount is a guess.' : `${n} amounts are a guess.`) },
  guess: 'A guess',
  /** how much of the whole meal */
  howMuch: 'How much of it',
  parts: { third: 'A third', half: 'Half', all: 'All', double: 'Double' },
  addItem: 'Add a food',
  wrong: 'Something is wrong',
  replace: 'Choose another food',
  remove: 'Remove',
  removed: (name: string) => `${name} removed`,
  done: 'Done',
  save: 'Save changes',
  /** kept to log again in one tap, and let go */
  keep: 'Keep',
  kept: 'Kept',
  keepLong: 'Keep in your meals',
  keepChanged: 'Kept with these changes',
  map: 'Map',
  onMap: 'On the map',
  photo: 'Photo',
  photoLong: 'Add a photo',
  photoFailed: 'That photo could not be opened.',
  /** the drawing on a meal without a photo, and what each one is */
  mark: 'Its drawing',
  markLine: 'Pick what it looks like. Ontrack remembers it for this name.',
  marks: { rice: 'Rice', noodles: 'Noodles', soup: 'Curry or soup', wok: 'From the wok', grill: 'Grilled', chicken: 'Chicken', meat: 'Meat', fish: 'Fish', shrimp: 'Seafood', egg: 'Egg', greens: 'Vegetables', fruit: 'Fruit', bread: 'Bread', burger: 'Burger', pizza: 'Pizza', cake: 'Cake', cookie: 'Cookie', candy: 'Sweets', icecream: 'Ice cream', snack: 'Snack', nuts: 'Nuts', coffee: 'Coffee', tea: 'Tea', drink: 'Soft drink', beer: 'Beer', milk: 'Milk', shake: 'Shake', food: 'Anything' },
  delete: 'Delete',
  deleteLong: 'Delete meal',
  /** a meal held down on the day */
  again: 'Again',
  otherDay: 'Another day',
  portions: { half: 'Half', same: 'Same', more: 'One and a half', double: 'Double' },
  empty: 'No foods left. Add one, or delete the meal.',
  /** a food's calories and macros, set by hand */
  numbers: 'Change its numbers',
  useDefault: 'Use default values',
  remembered: 'Ontrack remembers your numbers for this food.',
};

/** A packaged food by its barcode, from the user's products, Open Food Facts or its label */
export const scan = {
  title: 'Scan food',
  viewfinder: 'Camera',
  modes: 'What to scan',
  modeMeal: 'Meal',
  modeLabel: 'Label',
  holdLabel: 'Fill the camera with the label.',
  holdEither: 'Show the barcode, or photograph the label.',
  /** the Add sheet's camera: a barcode is read in any mode */
  readsCodes: 'Your plate, or a barcode',
  shutter: 'Take photo',
  lightOn: 'Turn on the light',
  lightOff: 'Turn off the light',
  /** the close-focusing lens, and the zoom chips on the picture */
  macroOn: 'Use the macro lens',
  macroOff: 'Use the main lens',
  zoom: 'Zoom',
  zoomTo: (n: string) => `Zoom to ${n} times`,
  typeIt: 'Type the number',
  field: 'Barcode number',
  find: 'Find product',
  badCode: 'Those digits do not make a barcode. Check them against the pack.',
  denied: "Camera access is off for Ontrack. Allow it in Settings.",
  noCamera: 'This browser cannot open a camera here.',
  busy: 'Another app is using the camera. Close it and try again.',
  reader: 'The scanner needs a connection the first time.',
  retry: 'Try again',
  back: 'Back',
  finding: 'Finding the product',
  newTitle: "We don't have this yet",
  missing: 'Photograph its nutrition label once. The next scan finds it, for everyone.',
  empty: (name: string) => `${name} has no nutrition yet. Photograph its label once, for everyone.`,
  /** the toast once a label saved here is added for every user */
  shared: 'Added for everyone. Thank you',
  photo: 'Photograph the label',
  typeLabel: 'Type the numbers instead',
  offline: 'Finding a new product needs a connection. Products you scanned before work offline.',
  failed: 'Open Food Facts did not answer. Try again, or type the numbers from the label.',
  reading: 'Reading the label',
  notLabel: 'We could not read a nutrition label in that photo. Take it straight on and close enough to read.',
  limit: (n: string) => `You have used today's ${n} reads. You can still type the numbers.`,
  readOffline: 'Reading a label needs a connection. You can still type the numbers.',
  readFailed: 'Could not read the label. Try again or type the numbers.',
  checkTitle: 'Check the label',
  correct: 'Correct the numbers',
  name: 'Name',
  nameHint: 'Name on the pack',
  serving: 'Serving',
  perServing: 'In one serving',
  check: 'Check each number against the pack.',
  heavy: 'Protein, carbs and fat add up to more than the serving. Check the label.',
  noServing: 'Add the serving size from the label.',
  /** a macro the label photo did not show stays empty until typed: the empty ones, in order */
  fillIn: (v: { protein: number | null; carbs: number | null; fat: number | null }) => {
    const w = [v.protein == null && 'protein', v.carbs == null && 'carbs', v.fat == null && 'fat'].filter((x) => x !== false);
    return `Fill in ${w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0]} from the label.`;
  },
  tooMuch: 'Those calories are more than this serving could hold. Check the label.',
  save: 'Save product',
  amount: 'Amount',
  portions: { serving: (n: string) => (n === '1' ? '1 serving' : `${n} servings`), pack: 'Whole pack', hundred: (unit: string) => `100 ${unit}` },
  unnamed: 'Packaged food',
  /** Use default values on a product with the user's numbers (F15, M9a) */
  defaultOffline: 'Going back to the default values needs a connection.',
  defaultFailed: 'Open Food Facts did not answer. Try again.',
  noDefault: 'Open Food Facts has no values for this product. Your numbers stay.',
};

/** a strength session logged set by set */
/** Saved meals */
export const saved = {
  items: (n: string) => `${n} ${n === '1' ? 'food' : 'foods'}`,
  deleted: (name: string) => `${name} removed`,
};

export const history = {
  nothing: 'Nothing logged',
  earlier: 'Earlier month',
  later: 'Later month',
  logged: (n: string) => (n === '1' ? '1 day logged' : `${n} days logged`),
};

/** Several of one kind taken away while the first can still be undone: Undo brings back all of them. */
export const several: Record<string, (n: string) => string> = {
  meal: (n) => `${n} meals deleted`,
  food: (n) => `${n} foods removed`,
  saved: (n) => `${n} no longer kept`,
  supplement: (n) => `${n} supplements removed`,
  slog: (n) => `${n} taken off the day`,
  dose: (n) => `${n} supplements taken off the day`,
};

/** which sport it was, when a person wants to say */
export const sport = { name: 'Which sport', hint: 'Badminton, football (optional)' };

/** Set up from the tub's label, logged by the scoop. Ontrack never suggests a supplement or an amount. */
export const supplement = {
  setup: 'Add a supplement',
  kinds: { whey: 'Whey protein', plant: 'Plant protein', casein: 'Casein', gainer: 'Mass gainer', creatine: 'Creatine', other: 'Something else' },
  scanTub: 'Scan the tub',
  tubMissing: 'This tub is not in Open Food Facts yet. Photograph its label.',
  tubOffline: 'Finding it needs a connection. Type the numbers instead.',
  fromOff: 'From Open Food Facts. Check them against your tub.',
  fromPhoto: "Read from your tub's label. Check each number.",
  define: 'Set it from your tub',
  noAdvice: 'Ontrack logs what you take. It does not recommend supplements or amounts.',
  back: 'Back',
  name: 'Name',
  kind: 'Kind',
  reading: 'Reading the tub',
  nameHint: 'Name on the tub',
  serving: 'Serving',
  perServing: 'In one serving',
  scoopsPer: 'Scoops in a serving',
  why: (source: string) => `Brands differ, so the label on your tub is more accurate than this average from ${source}.`,
  copy: 'Copy the numbers from the label on your tub.',
  zero: 'No calories, so Today shows it as taken.',
  heavy: 'Protein, carbs and fat add up to more than the serving. Check the label.',
  save: 'Save supplement',
  remove: 'Remove supplement',
  removed: (name: string) => `${name} removed`,
  edit: 'Edit supplement',
  scoops: 'Scoops',
  /** how it is logged, when the type card offers it by its name */
  how: (daily: boolean) => (daily ? 'Once a day' : 'By the scoop'),
  amount: (n: string, milk: boolean) => `${n} ${n === '1' ? 'scoop' : 'scoops'}${milk ? ' with milk' : ''}`,
  mix: 'Mixed with',
  water: 'Water',
  milk: 'Milk',
  /** the mix chips, short so the next one shows past the edge; the entry keeps the table's name */
  milks: { 'milk-whole': 'Whole milk', 'milk-2': '2% milk', 'milk-skim': 'Skim milk', 'soy-milk': 'Soy milk', 'almond-milk': 'Almond milk' },
  milkFailed: 'The milk values did not load. Water still works.',
  take: 'Log as taken',
  tookToast: (name: string) => `${name} taken`,
  takenChip: (name: string) => `${name}, taken. Edit`,
  delete: 'Delete',
  deleted: (name: string) => `${name} deleted`,
};

/** the one field for words, numbers and barcodes */
export const write = {
  read: 'Add this meal',
  /** the same button while foods are listed over it, each with a plus of its own */
  typed: 'Add what you typed',
  code: 'Find this product',
  codeLine: 'That looks like a barcode.',
  none: 'Add it, and Ontrack works out the calories from your words.',
  hint: 'A sentence, a food, or just the calories.',
  /** beside the microphone while the field is empty */
  say: 'Say it',
  recent: 'Lately',
};
