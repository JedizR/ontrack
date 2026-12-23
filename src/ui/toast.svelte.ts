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

/** Said after something was logged or deleted, with the way back. A new one replaces the last, so Undo is never ambiguous. */
export const undoToast = (text: string, undo: () => void) => toast(text, { id: `undo${++n}`, action: { label: t.toast.undo, onClick: undo } });
