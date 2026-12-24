// Which card is up. Any screen opens one by setting it; App.svelte mounts each once.
import type { Meal, MealItem, Supplement } from '$core/records';

export const cards = $state({
  /** the camera, where the plus lands */
  add: false,
  /** say or type a meal, find a food, or type a number; `pick` hands one food back to an open meal instead of logging it,
   *  `over` is the plate that could not be read and that these words stand in for */
  write: null as { listen?: boolean; over?: string; pick?: (item: MealItem) => void; /** the grams of the food it stands in for */ grams?: number } | null,
  /** every meal so far, and the saved ones: one tap logs again */
  again: false,
  /** a barcode just read, or a label just photographed */
  product: null as { code: string } | { label: Blob } | null,
  supplement: null as { id: string | null; meal?: string; kind?: Supplement['kind'] } | null,
  /** a logged meal */
  meal: null as string | null,
  /** a meal not on the day yet, from the ones eaten before: looked at, changed, then added. `saved`: the kept one it is */
  plate: null as { title: string; items: Meal['items']; pic?: string; part?: number; mark?: string; saved?: string } | null,
  /** a meal held down: lifted off the page, with what can be done to it */
  lift: null as string | null,
  /** how today's number is worked out */
  how: false,
  /** the date an extra activity is added to */
  activity: null as string | null,
  /** a session's menu: skip it today */
  session: null as { date: string; key: string; name: string } | null,
  /** the date of the check-in: today's, or a stored one */
  checkin: null as string | null,
  /** the goal, its pace and its weight */
  goal: false,
  signin: false,
  /** you: your profile, and settings behind it */
  me: false,
  account: false,
  /** your name and photo for friends */
  profile: null as object | null,
  friends: false,
  paywall: null as { from: 'onboarding' | 'limit' | 'ask' | 'adjust' | 'settings' | 'welcome' } | null,
});

/** Every card away: what one of them needed could not be fetched, and a second tap has to work. */
export const noCards = () => { for (const k of Object.keys(cards) as (keyof typeof cards)[]) Object.assign(cards, { [k]: typeof cards[k] === 'boolean' ? false : null }); };

/** The cards the logging flow owns, loaded together. */
export const logOpen = () => cards.add || cards.again || cards.how || !!(cards.write || cards.product || cards.supplement || cards.meal || cards.plate || cards.activity || cards.session || cards.lift);
