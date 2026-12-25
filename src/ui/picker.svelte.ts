// One card with a ruler for a number asked over the page (weigh in, goal weight, body fat): `await picker.ask({...})`.
// Callers read a number, 0 for Clear, or null when the card was dismissed.
export interface PickerOptions {
  title: string;
  value: number;
  min: number;
  max: number;
  /** whole steps; a decimal value uses `decimals` */
  step?: number;
  decimals?: 0 | 1;
  unit: string;
  /** caption under the title; a function says something about the number as it moves */
  hint?: string | ((v: number) => string);
  saveLabel?: (v: number) => string;
  /** offer Clear, which answers 0 */
  clearable?: boolean;
  /** a typed value outside min and max: the words that say the range, which may depend on the side it fell */
  range?: (typed: number) => string;
  /** a value worth a second look: what is odd about it, and the words that keep it all the same */
  odd?: (v: number) => { ask: string; yes: string } | null;
  /** what else the ruler shows (Ruler.svelte) */
  ruler?: { major?: number; band?: [number, number]; mark?: { at: number; name: string }; show?: (v: number) => string; say?: (v: number) => string; read?: (text: string) => number };
}
export type PickerResult = number | null;

class Picker {
  open = $state(false);
  opts = $state<PickerOptions | null>(null);
  #resolve: ((r: PickerResult) => void) | null = null;

  ask(opts: PickerOptions): Promise<PickerResult> {
    this.#resolve?.(null);
    this.opts = opts;
    this.open = true;
    return new Promise((res) => (this.#resolve = res));
  }
  finish(r: PickerResult) {
    this.#resolve?.(r);
    this.#resolve = null;
    this.open = false;
  }
}

export const picker = new Picker();
