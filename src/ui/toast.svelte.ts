import * as t from '$words';

// One line of words after something happened, with one thing to do about it (Undo). One at a time.
export type Toast = { id: string; text: string; action?: { label: string; onClick: () => void } };
let timer: ReturnType<typeof setTimeout> | undefined;
let n = 0;
/** the one that waits for an answer (an update is ready): back once a passing one has gone */
let stays: Toast | null = null;

export const toasts = $state({ now: null as Toast | null });
export function toast(text: string, { id = `t${++n}`, action, duration = action ? 5000 : 3000 }: { id?: string; action?: Toast['action']; duration?: number } = {}) {
  clearTimeout(timer);
  toasts.now = { id, text, action };
  if (duration === Infinity) stays = toasts.now;
  else timer = setTimeout(() => dismiss(id), duration);
  return id;
}
/** Takes a toast away: this one, or whichever is showing. */
export function dismiss(id?: string) {
  if (id && toasts.now?.id !== id) return;
  if (toasts.now?.id === stays?.id) stays = null;
  toasts.now = stays;
}

let last = { id: '', of: undefined as string | undefined, count: 0, undo: () => {} };
/** Said after something was logged or deleted, with the way back. A new one replaces the last; deletes of one kind (`of`, from
 *  the action that deleted) join, so Undo brings back all of them. */
export function undoToast(text: string, undo: (() => void) & { of?: string }) {
  const was = last, say = t.several[undo.of ?? ''], joins = !!say && was.of === undo.of && toasts.now?.id === was.id;
  const all = joins ? () => { undo(); was.undo(); } : undo;
  last = { id: `undo${++n}`, of: undo.of, count: joins ? was.count + 1 : 1, undo: all };
  return toast(joins ? say(String(last.count)) : text, { id: last.id, action: { label: t.toast.undo, onClick: all } });
}
