// Record types and their zod schemas (docs/ARCHITECTURE.md). Used by the app, the mock backend and the tests.
// Weekdays are 0 for Monday to 6 for Sunday. Dates are YYYY-MM-DD strings in the device's calendar.
// zod/mini: the same schemas at a fraction of the bundle, because actions.ts ships in the first chunk
import * as z from 'zod/mini';

export const COLLECTIONS = ['profile', 'plan', 'weight', 'meal', 'saved', 'program', 'slog', 'checkin', 'day', 'food', 'supplement', 'product', 'social'] as const;
export type Collection = (typeof COLLECTIONS)[number];

/** The database checks id at 1 to 80 characters and data at 64 KB as jsonb text, which spaces out JSON.stringify's
 * output; half of that keeps a record the device accepted from ever being refused by the server. */
export const MAX_ID = 80;
export const MAX_DATA_BYTES = 32768;

export type Rec<T = unknown> = {
  collection: Collection;
  id: string;
  /** ms since epoch on the editing device. Set only by the store, through actions.ts */
  updatedAt: number;
  /** tombstone */
  deleted?: true;
  data: T;
};

const num = (min: number, max: number) => z.number().check(z.gte(min), z.lte(max));
const int = (min: number, max = Number.MAX_SAFE_INTEGER) => z.int().check(z.gte(min), z.lte(max));
const str = (min: number, max: number) => z.string().check(z.minLength(min), z.maxLength(max));
const date = z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/));
const weekday = int(0, 6);
const kcal = num(0, 100000);
const grams = num(0, 10000);

export const profileSchema = z.object({
  sex: z.enum(['male', 'female', 'unspecified']),
  birthYear: int(1900, 2100),
  heightCm: num(50, 272),
  bodyFatPct: z.optional(num(2, 70)),
  neat: z.enum(['seated', 'light', 'moving', 'physical']),
  experience: z.enum(['beginner', 'intermediate', 'advanced']),
  units: z.enum(['metric', 'imperial']),
  calorieMode: z.enum(['matched', 'even']),
  checkinWeekday: weekday,
  screening: z.object({ pregnant: z.boolean(), medical: z.boolean(), eatingDisorder: z.boolean(), at: z.string() }),
  onboardedAt: z.string(),
});

export const sessionSchema = z.object({
  key: str(1, 20),
  weekday,
  name: str(1, 60),
  type: z.enum(['strength', 'circuit', 'cardio', 'sport', 'mobility', 'walk']),
  minutes: int(1, 600),
  intensity: z.enum(['light', 'moderate', 'hard']),
  /** a cardio session's machine and settings, as the user runs it (speed km/h, incline percent, level) */
  setup: z.optional(z.object({
    machine: z.enum(['treadmill', 'bike', 'elliptical', 'rower', 'stairs', 'outdoor']),
    speedKmh: z.optional(z.number().check(z.minimum(0), z.maximum(40))),
    inclinePct: z.optional(z.number().check(z.minimum(-10), z.maximum(40))),
    level: z.optional(z.number().check(z.minimum(1), z.maximum(40))),
  })),
  exercises: z.optional(
    z.array(z.object({ exerciseId: str(1, 80), sets: int(1, 20), repsMin: int(1, 100), repsMax: int(1, 100) })).check(z.maxLength(20)),
  ),
});

export const programSchema = z.object({ name: str(0, 60), sessions: z.array(sessionSchema).check(z.maxLength(28)) });

export const planSchema = z.object({
  effectiveFrom: date,
  goal: z.enum(['lose', 'maintain', 'gain']),
  ratePctPerWeek: num(0, 5),
  goalWeightKg: z.optional(num(20, 400)),
  weightKg: num(20, 400),
  bmr: kcal,
  baseline: kcal,
  eeeByWeekday: z.array(kcal).check(z.length(7)),
  delta: num(-5000, 5000),
  proteinG: grams,
  fatG: grams,
  flags: z.array(z.enum(['floor', 'deficitCap', 'surplusCap', 'maintainOnly'])),
  tdeeSource: z.enum(['formula', 'measured']),
  engineVersion: int(1),
  source: z.enum(['onboarding', 'checkin', 'edit']),
  /** The program's sessions, without exercises, as they were when the plan was made: a past day keeps its sessions
   * after the program changes. Plans from before M7 have none and use the program. */
  sessions: z.optional(z.array(z.omit(sessionSchema, { exercises: true })).check(z.maxLength(28))),
});

export const weightSchema = z.object({ date, kg: num(20, 400) });

export const mealItemSchema = z.object({
  name: str(1, 120),
  grams: z.optional(num(0, 10000)),
  kcal,
  protein: grams,
  carbs: grams,
  fat: grams,
  /** yours: the user's own numbers for this food (F15). off: Open Food Facts, label: read from a pack's label and
   * confirmed. typical: a supplement still on the table's typical values */
  source: z.enum(['db', 'estimate', 'manual', 'yours', 'off', 'label', 'typical']),
  foodId: z.optional(str(0, 80)),
  confidence: z.optional(z.enum(['high', 'medium', 'low'])),
  /** a logged supplement: the supplement it came from and how many scoops */
  supplementId: z.optional(str(1, 80)),
  scoops: z.optional(num(0.5, 10)),
  /** a scanned product: its barcode, the product's id */
  barcode: z.optional(str(8, 14)),
});

export const mealSchema = z.object({
  date,
  at: z.string(),
  title: str(0, 120),
  method: z.enum(['photo', 'text', 'search', 'quick', 'saved', 'supplement', 'barcode']),
  items: z.array(mealItemSchema).check(z.maxLength(30)),
  thumb: z.optional(z.literal(true)),
  /** no photo of its own: the meal whose photo it shows, because it is that one eaten again (`photoOf` in day.ts) */
  pic: z.optional(str(1, 80)),
  /** how much of the plate was eaten, when not all of it: the items are already at that much, and this leads back */
  part: z.optional(num(0.001, 1000)),
  /** the drawing a person chose for it, when the one its name gives was wrong (a FoodKind) */
  mark: z.optional(str(1, 20)),
  ai: z.optional(z.object({ model: str(0, 80), raw: z.optional(z.unknown()) })),
  /** on the food map (S1, F17): where the photo was taken, rounded to about 100 m on the device (`roundPosition`) */
  share: z.optional(z.object({ lat: num(-90, 90), lng: num(-180, 180) })),
});

export const savedSchema = z.object({
  title: str(1, 120),
  items: z.array(mealItemSchema).check(z.minLength(1), z.maxLength(30)),
  uses: int(0),
  lastUsedAt: z.string(),
  /** the meal whose photo it shows */
  pic: z.optional(str(1, 80)),
  mark: z.optional(str(1, 20)),
});

/**
 * A strength session logged set by set (Bevel's workout log). It rides on the day's session log, so it needs no new
 * collection: `kg` is always kilograms (the screen shows the user's units), `effort` is perceived effort 1 to 10, and a
 * set is what was lifted, not what was planned.
 */
export const workoutSchema = z.object({
  startedAt: z.string(),
  seconds: int(0, 86_400),
  effort: z.optional(int(1, 10)),
  lifts: z.array(z.object({ exerciseId: str(1, 80), sets: z.array(z.object({ kg: num(0, 1000), reps: int(0, 200) })).check(z.maxLength(30)) })).check(z.maxLength(20)),
});
/** `extra` is an activity added on a rest day for that day only (the program does not change); it is always done. */
export const sessionLogSchema = z.object({ date, sessionKey: str(1, 20), status: z.enum(['done', 'skipped']), workout: z.optional(workoutSchema), extra: z.optional(sessionSchema) });

export const checkinSchema = z.object({
  date,
  stats: z.object({
    days: int(0),
    weighIns: int(0),
    completeDays: int(0),
    ratePctPerWeek: z.nullable(z.number()),
    meanIntake: z.nullable(z.number()),
    meanTarget: z.number(),
    tdeeObserved: z.nullable(z.number()),
  }),
  proposal: z.object({ kcalChange: z.number(), reason: z.enum(['on_track', 'raise', 'lower', 'adherence', 'need_data']) }),
  decision: z.optional(z.enum(['accepted', 'kept'])),
  planId: z.optional(str(0, 80)),
});

export const daySchema = z.object({ date, closed: z.optional(z.literal(true)) });

/** Remembered nutrition (F15): the values a user corrected a food to, per 100 g. The id is the food's table id, or
 * `name:` and its normalised name when it has none (`foodKey`). Pure fat is about 900 kcal
 * (lard is 902 in the table); past 1,000 is a typo. */
export const foodSchema = z.object({
  name: str(1, 120),
  per100: z.object({ kcal: num(0, 1000), protein: num(0, 100), carbs: num(0, 100), fat: num(0, 100) }),
});

/** A supplement set up from its tub's label. `scoopG` 0 means the scoop's weight is not known. `lastMix` is the
 * milk it was last mixed with, from the food table; none means water. */
export const supplementSchema = z.object({
  name: str(1, 60),
  kind: z.enum(['whey', 'casein', 'plant', 'gainer', 'creatine', 'other']),
  scoopG: num(0, 1000),
  perScoop: z.object({ kcal: num(0, 2000), protein: num(0, 1000), carbs: num(0, 1000), fat: num(0, 1000) }),
  lastScoops: num(0.5, 10),
  lastMix: z.optional(z.object({ foodId: str(1, 80), grams: num(1, 1000) })),
  /** still on the food table's typical values, not the tub's: labelled Typical until set from the tub */
  typical: z.optional(z.literal(true)),
});

/** A packaged food by its barcode, kept once the user logs it or confirms its label, so the next scan is
 * instant and works offline. id: the barcode as 13 digits (UPC-A with a leading 0) or 8 (EAN-8). Values per 100 g, or
 * per 100 ml for a product measured in ml. off: from Open Food Facts; label: read from the pack's label and confirmed;
 * yours: typed or changed by the user. `lastG` is where the amount starts next time. Amounts stop at a meal item's
 * 10,000 g. */
export const productSchema = z.object({
  name: str(1, 120),
  brand: z.optional(str(1, 80)),
  source: z.enum(['off', 'label', 'yours']),
  unit: z.enum(['g', 'ml']),
  per100: z.object({ kcal: num(0, 1000), protein: num(0, 100), carbs: num(0, 100), fat: num(0, 100) }),
  servingG: z.optional(num(0.1, 5000)),
  packG: z.optional(num(0.1, 10000)),
  /** the serving as Open Food Facts prints it ("2 scoops (60 g)"), for a tub set up as a supplement later */
  serving: z.optional(str(1, 80)),
  lastG: z.optional(num(0.1, 10000)),
});

/** Handles (S1, F16): 3 to 20 lower case letters, digits and underscores, unique. The database checks the same. */
export const HANDLE = /^[a-z0-9_]{3,20}$/;

/** Your profile for friends (S1, F16), id 'social'. The server publishes it as you sync: anyone signed in can find the
 * handle, name and photo; friends see the program only while `showProgram` is set. `photo` names the picture, kept
 * at `meal-photos/<userId>/<photo>.jpg`; a new picture gets a new name. */
export const socialSchema = z.object({
  handle: z.string().check(z.regex(HANDLE)),
  name: str(1, 40),
  photo: z.optional(z.string().check(z.regex(/^[a-z0-9-]{1,64}$/))),
  showProgram: z.optional(z.literal(true)),
});

export const SCHEMAS = {
  profile: profileSchema,
  plan: planSchema,
  weight: weightSchema,
  meal: mealSchema,
  saved: savedSchema,
  program: programSchema,
  slog: sessionLogSchema,
  checkin: checkinSchema,
  day: daySchema,
  food: foodSchema,
  supplement: supplementSchema,
  product: productSchema,
  social: socialSchema,
} satisfies Record<Collection, z.ZodMiniType>;

export type Profile = z.infer<typeof profileSchema>;
export type Plan = z.infer<typeof planSchema>;
export type Weight = z.infer<typeof weightSchema>;
export type MealItem = z.infer<typeof mealItemSchema>;
export type Meal = z.infer<typeof mealSchema>;
export type Saved = z.infer<typeof savedSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type Program = z.infer<typeof programSchema>;
export type SessionLog = z.infer<typeof sessionLogSchema>;
export type Workout = z.infer<typeof workoutSchema>;
export type Checkin = z.infer<typeof checkinSchema>;
export type Day = z.infer<typeof daySchema>;
export type FoodMemory = z.infer<typeof foodSchema>;
export type Supplement = z.infer<typeof supplementSchema>;
export type Product = z.infer<typeof productSchema>;
export type DataOf = { [C in Collection]: z.infer<(typeof SCHEMAS)[C]> };

/** Deterministic ids for one-per-user and one-per-day records, so two devices converge instead of duplicating. */
export const ids = {
  profile: () => 'profile',
  social: () => 'social',
  program: () => 'program',
  weight: (date: string) => `weight:${date}`,
  slog: (date: string, key: string) => `slog:${date}:${key}`,
  checkin: (date: string) => `checkin:${date}`,
  day: (date: string) => `day:${date}`,
};

/** The record envelope as the database accepts it. Both backends check it before a write. */
export const recSchema = z.object({
  collection: z.enum(COLLECTIONS),
  id: str(1, MAX_ID),
  updatedAt: int(0),
  deleted: z.optional(z.literal(true)),
  data: z.record(z.string(), z.unknown()).check(z.refine((d) => new TextEncoder().encode(JSON.stringify(d)).length <= MAX_DATA_BYTES, 'too_large')),
});
