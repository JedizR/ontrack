// Undo after deletes: one offer at a time, and it covers every delete it stands for.
import { expect, test, vi } from 'vitest';
import { dismiss, toasts, undoToast } from '$ui/toast.svelte';

const gone = (of: string | undefined, back: () => void) => Object.assign(() => back(), { of });

test('deletes of one kind join while the offer stands, and Undo brings back all of them, the last one first', () => {
  const back: string[] = [];
  undoToast('Meal deleted', gone('meal', () => back.push('a')));
  undoToast('Meal deleted', gone('meal', () => back.push('b')));
  undoToast('Meal deleted', gone('meal', () => back.push('c')));
  expect(toasts.now?.text).toBe('3 meals deleted');
  toasts.now!.action!.onClick();
  expect(back).toEqual(['c', 'b', 'a']);
});

test('another kind, a thing logged, or an offer that has gone starts a new one', () => {
  const first = vi.fn(), second = vi.fn();
  dismiss();
  undoToast('Meal deleted', gone('meal', first));
  undoToast('Rice removed', gone('food', second));
  expect(toasts.now?.text).toBe('Rice removed');
  undoToast('Rice logged', second);
  undoToast('Oats logged', second);
  expect(toasts.now?.text).toBe('Oats logged');
  undoToast('Meal deleted', gone('meal', first));
  dismiss();
  undoToast('Meal deleted', gone('meal', second));
  expect(toasts.now?.text).toBe('Meal deleted');
  toasts.now!.action!.onClick();
  expect(first).not.toHaveBeenCalled();
});
