// The day Today shows. A past day stays picked until Back to today; the calendar day follows the clock, since the
// tab can stay open past the end of one.
import '$data/prefs.svelte'; // it says when a day ends, before the first question
import { clock, today } from '$core/dates';

class View {
  today = $state(today());
  /** the day's own clock, to the minute, past 24:00 while a late day goes on: the evening cards follow it */
  time = $state(clock());
  #picked = $state<string | null>(null);

  /** the day on screen, and the day new meals are logged to */
  get date() { return this.#picked !== null && this.#picked < this.today ? this.#picked : this.today; }
  set date(d: string) { this.#picked = d < this.today ? d : null; }
  get past() { return this.date !== this.today; }
  tick() { this.today = today(); this.time = clock(); }
}

export const view = new View();
