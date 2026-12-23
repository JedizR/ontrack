import * as t from '$words';

// One line of words after something happened, with one thing to do about it (Undo). One at a time.
export type Toast = { id: string; text: string; action?: { label: string; onClick: () => void } };
let timer: ReturnType<typeof setTimeout> | undefined;
let n = 0;

export const toasts = $state({ now: null as Toast | null });
export function toast(text: string, { id = `t${++n}`, action, duration = action ? 5000 : 3000 }: { id?: string; action?: Toast['action']; duration?: number } = {}) {
  clearTimeout(timer);
  toasts.now = { id, text, action };
  if (duration !== Infinity) timer = setTimeout(() => dismiss(id), duration);
  return id;
}
/** Takes a toast away: this one, or whichever is showing. */
export function dismiss(id?: string) { if (!id || toasts.now?.id === id) toasts.now = null; }

/** Said after something was logged or deleted, with the way back. A new one replaces the last, so Undo is never ambiguous. */
export const undoToast = (text: string, undo: () => void) => toast(text, { id: `undo${++n}`, action: { label: t.toast.undo, onClick: undo } });
/** Signing out: what Undo would bring back is gone. */
export const dismissUndo = () => { if (toasts.now?.id.startsWith('undo')) toasts.now = null; };
