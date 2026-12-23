// See an animation: `pnpm film <scene> [dark] [se] [from-to in ms]` plays a scene of tests/motion/scenes.ts and tiles its frames into
// screenshots/film-<scene>.png, left to right, with the time under each. FILM_URL: another server than pnpm look's.
import { webkit, devices } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SCENES } from '../tests/motion/scenes.ts';

const [name, ...flags] = process.argv.slice(2);
const scene = SCENES.find((s) => s.name === name);
if (!scene) { console.log(`Scenes: ${SCENES.map((s) => s.name).join(', ')}`); process.exit(1); }
const url = process.env.FILM_URL ?? 'http://localhost:5301';
const up = () => fetch(url).then(() => true, () => false);
if (!process.env.FILM_URL && !(await up())) {
  spawn('pnpm', ['vite', '--port', '5301', '--strictPort'], { env: { ...process.env, VITE_BACKEND: 'mock', VISION_PROVIDER: 'mock', NO_HMR: '1' }, stdio: 'ignore', detached: true }).unref();
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 250));
}
const [from, to] = flags.find((f) => /^\d+-\d+$/.test(f))?.split('-').map(Number) ?? [0, scene.ms ?? 1000];
const size = flags.includes('se') ? { width: 375, height: 548 } : { width: 390, height: 664 };
const dir = mkdtempSync(join(tmpdir(), 'film-'));
const browser = await webkit.launch();
const context = await browser.newContext({ ...devices['iPhone 13'], viewport: size, deviceScaleFactor: 1, locale: 'en-US', timezoneId: 'Asia/Bangkok', baseURL: url, colorScheme: flags.includes('dark') ? 'dark' : 'light', recordVideo: { dir, size } });
await context.addInitScript('globalThis.__name = (f) => f');   // tsx names functions this way, the page has never heard of it
const page = await context.newPage(), t0 = Date.now();
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message.slice(0, 300)));
await scene.open(page);
const at = Date.now() - t0;
await scene.act(page);
await page.waitForTimeout(to + 300);
const video = await page.video()!.path();
await context.close();
await browser.close();
mkdirSync('screenshots', { recursive: true });
const out = `screenshots/film-${name}.png`, COUNT = 20, every = (to - from) / COUNT;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String((at + from) / 1000), '-t', String((to - from) / 1000 + 0.2), '-i', video, '-vf', `fps=${1000 / every},scale=195:-1,pad=iw+6:ih+6:3:3:gray,tile=10x2`, '-frames:v', '1', out]);
rmSync(dir, { recursive: true });
console.log(out, `${COUNT} frames, one each ${Math.round(every)} ms`);
