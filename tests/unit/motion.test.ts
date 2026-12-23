// The other half of the motion proof (tests/e2e/motion.spec.ts): nothing in the app may move without a scene that plays and
// measures it. And the measuring itself has to tell a movement from a jump.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SCENES } from '../motion/scenes';
import { judge, type Move } from '../motion/watch';

// `transition-colors` alone and `press` are left out: a colour that fades, and the one press every button shares (scene "press")
const MOVES = /transition-\[(?!stroke\]|fill\])|transition-(?:opacity|transform)|animate-|(?:^|[\s"'`{])(?:rise|grow-up|draw-in)\b(?=[\s"'`}])|@keyframes|(?:in|out|transition|animate):\w+|\.animate\(|\brequestAnimationFrame\(step|new (?:Tween|Spring)\b|\{@attach[^}]*\bdot\(|^\s*\.\S.*\btransition:/m;
const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(svelte|css|ts)$/.test(f) && !/^(core|words|data)\//.test(f));
// comments may name a motion without having one
const code = (f: string) => readFileSync(`src/${f}`, 'utf8').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

test('everything that moves is in a scene', () => {
  const proven = new Set(SCENES.flatMap((s) => s.of));
  expect(files.filter((f) => MOVES.test(code(f)) && !proven.has(f))).toEqual([]);
  expect([...proven].filter((f) => !files.includes(f)), 'files that are gone').toEqual([]);
  expect(new Set(SCENES.map((s) => s.name)).size, 'one name each').toBe(SCENES.length);
});

test('an animation keeps its name in a build', () => {
  // `animation: linear both` is legal, and the minifier turns it into `none`
  const nameless = files.flatMap((f) => [...code(f).matchAll(/animation:([^;}]+)/g)].map((m) => [f, m[1].trim()] as const)).filter(([, v]) => v.split(/,(?![^(]*\))/).some((one) => !/^(?:none|[a-z][\w-]*) /.test(`${one.trim()} `) || /^(?:linear|ease|both|forwards|backwards|infinite)\b/.test(one.trim())));
  expect(nameless).toEqual([]);
});

test('a jump is told from a movement', () => {
  const x: Move = { el: '', what: 'x' }, say = (v: (number | null)[], m = x) => judge(m, v.map((n) => (n === null ? null : String(n))));
  const glide = [0, 0, 5, 18, 40, 66, 84, 95, 100, 100, 100, 100];
  expect(say(glide)).toBeNull();
  expect(say([null, null, ...glide])).toBeNull();
  expect(say([0, 0, 0, 100, 100, 100, 100])).toMatch('switches');
  expect(say([0, 2, 4, 6, 8, 100, 100, 100, 100])).toMatch('leaps');
  expect(say([5, 5, 5, 5])).toMatch('did not move');
  expect(say(glide.slice(0, 9))).toMatch('not come to rest');
  expect(say([...glide, null])).toMatch('gone at the end');
  expect(say([...glide, null], { ...x, gone: true })).toBeNull();
  expect(say([0, 20, 40, 60, 40, 20, 5, 0, 0, 0, 0])).toMatch('ends where it began');
  expect(say([0, 20, 40, 60, 40, 20, 5, 0, 0, 0, 0], { ...x, back: true })).toBeNull();
  expect(judge({ el: '', what: 'text' }, ['0', '310', '702', '1,104', '1,390', '1,620', '1,840', '1,840', '1,840', '1,840'])).toBeNull();
});
