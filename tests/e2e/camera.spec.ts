// A barcode read by the camera, end to end. Chromium plays tests/fixtures/barcodes/scan.y4m (Mama tom yum,
// 8850987101021, from scripts/barcode-fixtures.ts) as its camera; Open Food Facts answers from the mock backend.
import { expect, test, type Page } from '@playwright/test';
import { open, openDraft, rulerType, vision } from './helpers';

/** A reader that never finds a code: the fake camera plays a barcode, which would be read before any tap. */
const blind = (page: Page) => page.addInitScript(() => {
  (window as unknown as { BarcodeDetector: unknown }).BarcodeDetector = class { static getSupportedFormats() { return Promise.resolve(['ean_13', 'ean_8', 'upc_a', 'upc_e']); } detect() { return Promise.resolve([]); } };
});

for (const reader of ["the browser's own reader where it has one", 'the WebAssembly reader Safari uses']) {
  test(`plus, the camera reads the barcode by itself, Add: two taps, with ${reader}`, async ({ page }) => {
    // without BarcodeDetector the camera loads zxing-cpp's WebAssembly, as on an iPhone
    if (reader.includes('WebAssembly')) await page.addInitScript(() => { delete (window as { BarcodeDetector?: unknown }).BarcodeDetector; });
    await open(page);
    await page.getByTestId('add').click();
    await expect(page.getByTestId('product-kcal')).toContainText('260', { timeout: 20_000 });
    await page.getByTestId('product-add').click();
    await expect(page.getByTestId('hero-value')).toContainText('260');
  });
}

test('Label mode photographs the label and, with no barcode, logs it from the card', async ({ page }) => {
  await blind(page);
  const space = await open(page);
  await vision(page, space, { fixture: 'label-snack' });
  await page.getByTestId('add').click();
  await page.getByTestId('mode-label').click();
  await page.getByTestId('scanner-shutter').click();
  await expect(page.getByTestId('label-name')).toHaveValue('Rice crackers, seaweed', { timeout: 15_000 });
  await page.getByTestId('label-save').click();
  await page.getByTestId('product-add').click();
  await expect(page.getByTestId('hero-value')).toContainText('120');
});

// the owner's iPhone 14 Pro: the main camera cannot focus close, so a macro toggle switches to the ultra-wide (found by
// its name), framed at 2x. The fake camera has none, so one is listed and the request for it is answered by the fake one
test('the zoom chips zoom and macro opens the ultra-wide at 2x', async ({ page }) => {
  await blind(page);
  await page.addInitScript(() => {
    const md = navigator.mediaDevices;
    const gum = md.getUserMedia.bind(md), list = md.enumerateDevices.bind(md);
    const w = window as unknown as { lenses: unknown[] };
    w.lenses = [];
    md.getUserMedia = (c) => {
      const { deviceId, ...video } = (c?.video ?? {}) as MediaTrackConstraints;
      w.lenses.push(deviceId ?? 'main');
      return gum({ ...c, video });
    };
    md.enumerateDevices = async () => [...(await list()), { kind: 'videoinput', label: 'Back Ultra Wide Camera', deviceId: 'uw', groupId: 'g' } as MediaDeviceInfo];
  });
  await open(page);
  await page.getByTestId('add').click();
  const chip = (z: number) => page.getByRole('button', { name: `Zoom to ${z} times` });
  await expect(chip(1)).toHaveAttribute('aria-pressed', 'true');
  await chip(2).click();
  await expect(chip(2)).toHaveAttribute('aria-pressed', 'true');
  const macro = page.getByTestId('scanner-macro');
  await macro.click();
  await expect(macro).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => (window as unknown as { lenses: unknown[] }).lenses.at(-1))).toEqual({ exact: 'uw' });
  await expect(chip(2)).toHaveAttribute('aria-pressed', 'true');
  await macro.click();
  await expect(chip(1)).toHaveAttribute('aria-pressed', 'true');
});

// the mic takes Thai, English or both. The fake microphone's tone is recorded as a WAV and written down by the mock provider
test('Speak records, Stop sends the clip, and the words land in the field', async ({ page }) => {
  await blind(page);
  await open(page);
  await page.getByTestId('add').click();
  await page.getByTestId('add-write').click();
  const mic = page.getByTestId('mic');
  await mic.click();
  await expect(page.getByTestId('write-note')).toHaveText('Listening. Speak Thai, English or both.');
  await page.waitForTimeout(2500); // Chrome's fake microphone beeps about once a second, silent between
  await mic.click();
  await expect(page.getByTestId('write-field')).toHaveValue('ข้าวมันไก่ with soup');
  await expect(page.getByTestId('write-read')).toBeEnabled();
});

test('a number typed far from the last one stays as typed: Chrome glides there slowly, past others', async ({ page }) => {
  await openDraft(page, { goal: 'gain', sex: 'male', birthYear: 2001, heightCm: 175, weightKg: 57, at: 'weight' });
  await rulerType(page, 'ruler-weight', '120');
  for (let i = 0; i < 12; i++) { await page.waitForTimeout(120); expect(await page.getByRole('slider').getAttribute('aria-valuenow')).toBe('120'); }
});
