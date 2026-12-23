// See a screen in seconds: `pnpm look <name> [tall|bars|se|wide] [dark] [still] [camera|scan]` runs tests/looks/<name>.ts against the dev server on LOOK_PORT
// (5301, started if it is not up) and tiles its shots into one image, screenshots/look-<name>.png.
import { chromium, webkit, devices, type Page } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export type Look = (o: { page: Page; shot: (label?: string) => Promise<void> }) => Promise<void>;
const SIZES: Record<string, [number, number]> = { tall: [390, 844], bars: [390, 664], se: [375, 548], wide: [1280, 800] };

const [name, ...flags] = process.argv.slice(2);
const port = Number(process.env.LOOK_PORT) || 5301;
const url = `http://localhost:${port}`;
const up = () => fetch(url).then(() => true, () => false);
if (!(await up())) {
  // on its own, so it outlives this run; no hot reload, so another edit never reloads a page mid shot
  spawn('pnpm', ['vite', '--port', String(port), '--strictPort'], { env: { ...process.env, VITE_BACKEND: 'mock', VISION_PROVIDER: 'mock', NO_HMR: '1' }, stdio: 'ignore', detached: true }).unref();
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 250));
}
const run = ((await import(pathToFileURL(resolve(`tests/looks/${name}.ts`)).href)) as { default: Look }).default;
const size = flags.find((f) => f in SIZES) ?? 'bars';
// `camera`: Chromium, which has a fake camera (WebKit has none); `scan`: the same, playing a clip of a barcode
const scan = flags.includes('scan'), fake = scan || flags.includes('camera');
const browser = fake ? await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(scan ? ['--use-file-for-fake-video-capture=tests/fixtures/barcodes/scan.y4m'] : [])] }) : await webkit.launch();
const [width, height] = SIZES[size];
const context = await browser.newContext({ ...(size === 'wide' ? {} : devices[fake ? 'Pixel 7' : 'iPhone 13']), ...(fake ? { permissions: ['camera'] } : {}), viewport: { width, height }, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'Asia/Bangkok', baseURL: url, colorScheme: flags.includes('dark') ? 'dark' : 'light', reducedMotion: flags.includes('still') ? 'reduce' : 'no-preference' });
const page = await context.newPage();
page.setDefaultTimeout(5000);
// another screen's build error is not this look's business
await page.addInitScript(() => { if (!customElements.get('vite-error-overlay')) customElements.define('vite-error-overlay', class extends HTMLElement { close() {} }); });
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message.slice(0, 300), (e.stack ?? '').split('\n').slice(0, 4).join(' | ')));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 300)); });
const shots: { data: string; label: string }[] = [];
const shot = async (label = '') => { shots.push({ data: (await page.screenshot()).toString('base64'), label }); };
try { await run({ page, shot }); } catch (e) { console.log('STOPPED', (e as Error).message.slice(0, 600)); await shot('stopped here').catch(() => {}); }
// one image, the shots side by side
const sheet = await browser.newPage({ viewport: { width: Math.min(shots.length, 6) * (width / 1.5 + 12) + 12, height: 100 }, deviceScaleFactor: 1.5 });
await sheet.setContent(`<body style="margin:0;padding:12px;background:#9aa;display:flex;flex-wrap:wrap;gap:12px;font:12px sans-serif">${shots.map((s) => `<div style="width:${width / 1.5}px"><img src="data:image/png;base64,${s.data}" style="width:100%;display:block"><b>${s.label}</b></div>`).join('')}`);
await sheet.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
mkdirSync('screenshots', { recursive: true });
const out = `screenshots/look-${name}-${size}${flags.includes('dark') ? '-dark' : ''}${fake ? '-camera' : ''}.png`;
await sheet.screenshot({ path: out, fullPage: true });
console.log(out, `${shots.length} shots`);
await browser.close();
