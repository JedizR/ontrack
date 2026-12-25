// The pairs docs/DESIGN.md relies on, read from src/ui/tokens.css: 4.5 to 1 for words, 3 to 1 for a control known by its shape
// and for a state shown by a fill (WCAG 1.4.3 and 1.4.11).
import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/ui/tokens.css', 'utf8');
const vars = (from: string) => { const at = css.indexOf(from); return Object.fromEntries([...css.slice(at, css.indexOf('}', at)).matchAll(/--([\w-]+):\s*(#[0-9a-f]{6}|rgba\([^)]+\))/gi)].map((m) => [m[1], m[2]])); };
const light = vars(':root, [data-theme="light"] {'), dark = vars(':root[data-theme="dark"]');

type RGBA = [number, number, number, number];
const parse = (v: string): RGBA => (v.startsWith('#') ? [0, 2, 4].map((i) => parseInt(v.slice(1 + i, 3 + i), 16)).concat(1) : v.match(/[\d.]+/g)!.map(Number)) as RGBA;
const lum = (c: RGBA) => { const l = c.slice(0, 3).map((x) => (x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(parse(a)), lum(parse(b))].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

const WORDS: [string, string][] = [
  ...['canvas', 'surface', 'surface-2'].flatMap((bg) => ['ink', 'ink-2', 'ink-3', 'done-ink', 'over-ink', 'alert'].map((fg): [string, string] => [fg, bg])),
  ['on-action', 'action'], ['on-action', 'action-press'], ['done-ink', 'done-soft'], ['alert', 'alert-soft'], ['ink', 'surface-3'],
];
const SHAPES: [string, string][] = [
  ['edge', 'canvas'], ['edge', 'surface'], ['done', 'canvas'], ['done', 'surface'], ['on-done', 'done'], ['over', 'canvas'], ['over', 'track'],
  // a selected choice is ink on the grey it sits in; the empty meter is the other way round
  ['action', 'surface-2'], ['action', 'track'],
];

describe.each([['light', light], ['dark', dark]] as const)('%s', (_, t) => {
  test.each(WORDS)('words: %s on %s', (fg, bg) => expect(ratio(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5));
  test.each(SHAPES)('shape: %s on %s', (fg, bg) => expect(ratio(t[fg], t[bg])).toBeGreaterThanOrEqual(3));
});
// dark has no shadow to lift a card with, so its greys have to stand apart
test('dark greys stand apart', () => {
  expect(ratio(dark.surface, dark.canvas)).toBeGreaterThan(1.1);
  expect(ratio(dark['surface-2'], dark.surface)).toBeGreaterThan(1.12);
});
