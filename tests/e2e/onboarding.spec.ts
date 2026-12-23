// From the first question to a saved plan: the number that grows, each goal and safety rule, the wait and the count, what is
// saved, and that every page fits the smallest phone. Most tests open on a draft, past what another test already walks through.
import { expect, test, type Page } from '@playwright/test';
import type { Draft } from '../../src/core/draft';
import { EMAIL, TODAY, choose, onboard, openDraft, openFresh, pickerSave, seedAccount, signIn, startPlan, rulerType } from './helpers';

type Hook = { ontrack: { db: { get(c: string, id: string): unknown; live(c: string): { data: unknown }[] } } };
const record = (page: Page, c: string, id: string) => page.evaluate(([c, id]) => (window as unknown as Hook).ontrack.db.get(c, id), [c, id] as const);
const plans = (page: Page) => page.evaluate(() => (window as unknown as Hook).ontrack.db.live('plan').map((r) => r.data)) as Promise<Record<string, unknown>[]>;
const draft = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('ot-ui')!).draft as Draft | null);
const kcal = (page: Page) => page.getByTestId('plan-kcal');
const pace = (page: Page, name: string) => page.getByTestId('plan-pace').getByRole('radio', { name });

const NONE = { pregnant: false, medical: false, eatingDisorder: false };
/** Vector A of docs/SCIENCE.md, the hardgainer, with every question answered. */
const A: Draft = { at: 'plan', units: 'metric', goal: 'gain', screening: NONE, sex: 'male', birthYear: 2001, heightCm: 175, weightKg: 60, neat: 'seated', days: 4, kind: 'lifting', experience: 'beginner' };

test('a stranger has a saved plan in under 90 seconds', { tag: '@smoke' }, async ({ page }) => {
  test.slow();
  await openFresh(page);
  const started = Date.now();
  await startPlan(page);
  await choose(page, 'choice-gain');
  await choose(page, 'screen-none');
  await choose(page, 'choice-male');
  // the rulers start at a 25 year old and the median man
  await expect(page.getByTestId('ruler-year').getByRole('slider')).toHaveAttribute('aria-valuenow', '2001');
  await page.getByTestId('continue').click();
  await expect(page.getByTestId('ruler-height').getByRole('slider')).toHaveAttribute('aria-valuenow', '175');
  await page.getByTestId('continue').click();
  await expect(page.getByTestId('ruler-weight').getByRole('slider').first()).toHaveAttribute('aria-valuetext', '67 kg');
  await expect(page.getByTestId('so-far-value')).toHaveCount(0); // no number before the body is known
  await rulerType(page, 'ruler-weight', '60');
  await page.getByTestId('continue').click();
  await expect(page.getByTestId('goal-range')).toContainText('Healthy for you: 57 kg to 77 kg');
  await rulerType(page, 'ruler-goal-weight', '66');
  await page.getByTestId('continue').click();

  // the plan grows on the tap that answers, before Continue
  await expect(page.getByTestId('so-far-value')).toHaveText('1,574');
  await page.getByTestId('choice-seated').click();
  await expect(page.getByTestId('so-far-value')).toHaveText('1,890');
  await page.getByTestId('continue').click();
  await choose(page, 'days-4');
  await choose(page, 'choice-lifting');
  await expect(page.getByTestId('so-far-value')).toHaveText('2,130');
  await choose(page, 'choice-beginner');

  await expect(page.getByTestId('building')).toBeVisible();
  await expect(page.getByTestId('build-line').last()).toContainText('Mifflin and St Jeor, 1990');
  await expect(page.getByTestId('your-plan')).toBeVisible({ timeout: 15_000 });
  await expect(kcal(page)).toHaveText('2,460');
  await expect(page.getByTestId('plan-count')).toHaveText('2,460');
  await expect(page.getByTestId('plan-rest')).toHaveText('2,220 on rest days');
  await expect(page.getByTestId('plan-macros')).toContainText('108 g protein');
  await expect(page.getByTestId('plan-expect')).toContainText('About 0.3 kg up a week.');
  await expect(page.getByTestId('tune-goalweight')).toContainText('Around March 2027'); // 6 kg at 0.3 kg a week

  await pace(page, 'Faster').click();
  await expect(page.getByTestId('pace-faster')).toContainText('Being checked');
  await expect(kcal(page)).toHaveText('2,530'); // inside the 20 percent surplus cap
  await pace(page, 'Standard').click();
  await page.getByTestId('tune-even').click();
  await expect(kcal(page)).toHaveText('2,360');
  await expect(page.getByTestId('plan-rest')).toHaveCount(0);
  await page.getByTestId('tune-even').click();

  await page.getByTestId('plan-save').click();
  await expect(page.getByTestId('signin-sheet')).toContainText('Save your plan');
  await signIn(page);
  expect(Date.now() - started).toBeLessThan(90_000);
  await expect.poll(() => record(page, 'profile', 'profile')).toMatchObject({ sex: 'male', birthYear: 2001, heightCm: 175, calorieMode: 'matched', experience: 'beginner', units: 'metric' });
  expect(await record(page, 'weight', `weight:${TODAY}`)).toEqual({ date: TODAY, kg: 60 });
  expect(((await record(page, 'program', 'program')) as { sessions: { type: string }[] }).sessions.map((s) => s.type)).toEqual(['strength', 'strength', 'strength', 'strength']);
  expect(await plans(page)).toMatchObject([{ goal: 'gain', ratePctPerWeek: 0.5, delta: 330, proteinG: 108, goalWeightKg: 66, effectiveFrom: TODAY, source: 'onboarding' }]);
  expect(await draft(page)).toBeNull();
  await expect(page.getByTestId('first-meal')).toBeAttached(); // Today asks for the first photo
});

test('a tap selects and stays; Continue moves on, and before an answer it shakes the choices', async ({ page }) => {
  await openDraft(page, {});
  const cont = page.getByTestId('continue'), way = page.getByRole('progressbar');
  const shaking = () => page.locator('[data-answers]').evaluate((el) => el.getAnimations().filter((a) => !(a instanceof CSSAnimation)).length);   // its own arrival is one
  await expect(cont).toHaveAttribute('aria-disabled', 'true');
  expect(await shaking()).toBe(0);
  await cont.click({ force: true }); // Playwright counts aria-disabled as disabled; a finger does not
  expect(await shaking()).toBe(1);
  await page.getByTestId('choice-lose').click();
  await page.waitForTimeout(500);
  await expect(page.getByTestId('step-goal')).toBeVisible();
  await expect(cont).toBeEnabled();
  const [b, c] = [await page.getByTestId('back').boundingBox(), await cont.boundingBox()];
  expect(b!.x + b!.width).toBeLessThan(c!.x);
  await cont.click();
  await expect(way).toHaveAttribute('aria-label', 'Step 2 of 10');
  // None of these unticks like any box, and a tick takes it back
  const none = page.getByTestId('screen-none');
  await none.click();
  await expect(none).toHaveAttribute('aria-checked', 'true');
  await none.click();
  await expect(cont).toBeDisabled();
  await none.click();
  await page.getByTestId('screen-medical').click();
  await expect(none).toHaveAttribute('aria-checked', 'false');
  await page.getByTestId('screen-medical').click();
  await choose(page, 'screen-none');
  // a reload lands on the same page with its answers
  await page.reload();
  await expect(page.getByTestId('step-sex')).toBeVisible();
  await page.getByTestId('back').click();
  await expect(none).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('back').click();
  await page.getByTestId('back').click();
  await expect(page.getByTestId('landing')).toBeVisible();
});

test('Other goals shows two more: a faster gain, and a gentle cut with no pace to pick', async ({ page }) => {
  await openDraft(page, { ...A, at: 'goal', goal: undefined });
  await expect(page.getByTestId('step-goal').getByRole('radio')).toHaveText([/Lose weight/, /Build muscle/, /Maintain/]);
  await page.getByTestId('goal-more').click();
  await expect(page.getByTestId('choice-weight')).toBeFocused();
  await page.getByTestId('choice-weight').click();
  expect(await draft(page)).toMatchObject({ goal: 'gain', aim: 'weight' });
  await page.getByTestId('choice-recomp').click();
  expect(await draft(page)).toMatchObject({ goal: 'lose', aim: 'recomp' });
});

// what the plan says for one body and goal after another: the number, the paces offered, and why one is missing
const CASES: [name: string, d: Partial<Draft>, target: string, paces: string[], says: [id: string, text: string][]][] = [
  ['gain weight leads with the faster pace (vector J)', { aim: 'weight' }, '2,530', ['Lean', 'Standard', 'Faster'], [['pace-faster', 'Being checked'], ['plan-rest', '2,290']]],
  ['the in-between goal is a gentle cut (vector K)', { goal: 'lose', aim: 'recomp', sex: 'female', birthYear: 1996, heightCm: 165, weightKg: 70, neat: 'light', days: 3 }, '1,930', [], [['plan-recomp', 'gentle pace'], ['plan-macros', '140 g protein'], ['plan-expect', 'About 0.2 kg down']]],
  ['a cut below BMI 18.5 holds steady', { goal: 'lose', weightKg: 55 }, '', [], [['pace-why', 'below a BMI of 18.5'], ['plan-expect', 'holds steady']]],
  ['a cut between BMI 18.5 and 20 is gentle only', { goal: 'lose', weightKg: 60 }, '', [], [['pace-why', 'only the gentle pace']]],
  ['gaining after three years is lean only', { weightKg: 70, experience: 'advanced' }, '', [], [['pace-why', 'After three years']]],
  ['gaining from BMI 20 has no faster pace', { weightKg: 70, experience: 'intermediate' }, '', ['Lean', 'Standard'], [['pace-why', 'below a BMI of 20']]],
  ['a fast cut is capped, and says so', { goal: 'lose', sex: 'female', birthYear: 1990, units: 'imperial', heightCm: 167.6, weightKg: 90.72, neat: 'light', days: 0, rate: 0.75 }, '', ['Gentle', 'Steady', 'Faster'], [['plan-flag', 'We limited the deficit to 25 percent'], ['plan-expect', ' lb down a week.']]],
  ['maintaining has no pace', { goal: 'maintain', kind: 'both', days: 5 }, '', [], [['plan-expect', 'holds steady']]],
  ['a medical condition means a maintenance target only', { screening: { ...NONE, medical: true } }, '', [], [['plan-flag', 'a maintenance target only']]],
  ['a draft from before "What do you train?" opens on the same plan', { at: 'pace', days: undefined, kind: undefined, train: { kind: 'custom', days: 4, type: 'strength', minutes: 60, intensity: 'moderate' } } as never, '2,460', ['Lean', 'Standard', 'Faster'], []],
];
for (const [name, d, target, paces, says] of CASES) {
  test(name, async ({ page }) => {
    await openDraft(page, { ...A, ...d });
    if (target) await expect(kcal(page)).toHaveText(target);
    await expect(page.getByTestId('plan-pace').getByRole('radio')).toHaveText(paces);
    for (const [id, text] of says) await expect(page.getByTestId(id)).toContainText(text);
  });
}

test('under BMI 16 a doctor comes first, and a goal weight under the healthy range is refused', async ({ page }) => {
  await openDraft(page, { ...A, weightKg: 48 });
  await expect(page.getByTestId('plan-doctor')).toContainText('See a doctor first');
  const row = page.getByTestId('tune-goalweight');
  await row.click();
  await rulerType(page, 'picker-ruler', '50');
  await expect(page.getByTestId('picker-hint')).toContainText('A goal weight below 56.7 kg is not offered');
  await pickerSave(page, '62');
  await expect(row).toContainText('62 kg');
  await row.click();
  await page.getByTestId('picker-clear').click();
  await expect(row).toContainText('None yet');
  // its own page starts no lower either
  await openDraft(page, {});
  await page.evaluate((d) => localStorage.setItem('ot-ui', JSON.stringify({ draft: d })), { ...A, weightKg: 48, at: 'goalWeight' });
  await page.reload();
  await page.getByTestId('continue').click();
  await expect(page.getByTestId('step-move')).toBeVisible();
  expect((await draft(page))!.goalWeightKg).toBeCloseTo(56.66, 1);
});

test('the wait and the count play under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openDraft(page, { ...A, at: 'experience' });
  await page.getByTestId('continue').click();
  const at = Date.now();
  await expect(page.getByTestId('building')).toBeVisible();
  await expect(page.getByTestId('your-plan')).toBeVisible({ timeout: 15_000 });
  expect(Date.now() - at).toBeGreaterThan(3000);
  expect(Number((await page.getByTestId('plan-count').innerText()).replace(',', ''))).toBeLessThan(2460);
  await expect(page.getByTestId('plan-count')).toHaveText('2,460');
  // once a visit: a changed answer goes straight back to the plan
  await page.getByTestId('back').click();
  await choose(page, 'choice-advanced');
  await expect(page.getByTestId('your-plan')).toBeVisible({ timeout: 1000 });
});

test('an eating disorder is advised against tracking, and leaving comes first', async ({ page }) => {
  await openDraft(page, { at: 'screening', goal: 'lose' });
  await page.getByTestId('screen-eatingDisorder').click();
  await page.getByTestId('continue').click();
  await expect(page.getByTestId('step-advice')).toContainText('Support comes first');
  await expect(page.getByTestId('so-far')).toHaveCount(0);
  await page.getByTestId('back').click();
  await page.getByTestId('screen-eatingDisorder').click();
  await page.getByTestId('screen-pregnant').click();
  await page.getByTestId('continue').click();
  await expect(page.getByTestId('step-advice')).toContainText('Plan this with your doctor');
  await page.getByTestId('advice-continue').click();
  await expect(page.getByTestId('step-sex')).toBeVisible();
  await page.getByTestId('back').click();
  await page.getByTestId('advice-leave').click();
  await expect(page.getByTestId('landing')).toBeVisible();
  expect(await draft(page)).toBeNull();
});

test('under 18 there is no plan, and a wrong year can be put right', async ({ page }) => {
  await openDraft(page, { ...A, at: 'born' });
  await rulerType(page, 'ruler-year', '1850');
  await expect(page.getByRole('alert')).toHaveText('Enter a year from 1916 to 2026.');
  await rulerType(page, 'ruler-year', '2012');
  await page.getByTestId('continue').click();
  await expect(page.getByTestId('step-young')).toContainText('people 18 and over');
  await expect(page.getByTestId('continue')).toHaveCount(0);
  await page.getByTestId('back').click();
  await expect(page.getByTestId('ruler-year').getByRole('slider')).toHaveAttribute('aria-valuenow', '2012');
  await page.getByTestId('continue').click();
  await page.getByTestId('young-leave').click();
  await expect(page.getByTestId('landing')).toBeVisible();
});

test('a number is what was typed, never what was passed, and one out of range is shown before it is kept', async ({ page }) => {
  const at = (id: string) => page.getByTestId(id).getByRole('slider');
  await openDraft(page, { ...A, goal: 'lose', heightCm: 160, weightKg: 82, goalWeightKg: 50, at: 'height' });
  // still gliding when Continue is tapped: the next page keeps its own answer
  await page.evaluate(() => {
    const line = document.querySelector('[data-testid=ruler-height] [role=slider]')!;
    const glide = () => { line.scrollLeft += 12; if (line.isConnected) requestAnimationFrame(glide); };
    glide();
  });
  await page.getByTestId('continue').click();
  await expect(at('ruler-weight')).toHaveAttribute('aria-valuenow', '82');
  await page.waitForTimeout(400);
  await expect(at('ruler-weight')).toHaveAttribute('aria-valuenow', '82');
  // pressed without leaving the field, as a screen reader does
  await page.getByTestId('back').click();
  await expect(page.getByTestId('step-height')).toBeVisible();
  await page.getByTestId('ruler-height').getByRole('textbox').fill('185');
  await page.getByTestId('continue').dispatchEvent('click');
  await expect(page.getByTestId('step-weight')).toBeVisible();
  expect(await draft(page)).toMatchObject({ heightCm: 185, weightKg: 82 });
  // 820 for 82.0: the same tap does not save the 300 it became
  await page.getByTestId('ruler-weight').getByRole('textbox').fill('820');
  await page.getByTestId('continue').click();
  await expect(page.getByRole('alert')).toContainText('Enter a weight from');
  await expect(at('ruler-weight')).toHaveAttribute('aria-valuenow', '300');
  await rulerType(page, 'ruler-weight', '82');
  await page.getByTestId('continue').click();
  // 50 kg is too light for 185 cm, so what is shown is a new start, and what is shown is kept
  await expect(page.getByTestId('step-goal-weight')).toBeVisible();
  const shown = Number(await at('ruler-goal-weight').getAttribute('aria-valuenow'));
  expect(shown).toBeGreaterThan(63);
  await page.getByTestId('continue').click();
  await expect(page.getByTestId('step-move')).toBeVisible();
  expect((await draft(page))!.goalWeightKg).toBeCloseTo(shown, 1);
});

test('the line finds its place again when the keyboard goes', async ({ page }) => {
  await openDraft(page, { ...A, at: 'height' });
  const line = () => page.locator('[data-testid=line] [data-ink]').getAttribute('d');
  await page.setViewportSize({ width: 390, height: 420 });
  await rulerType(page, 'ruler-height', '185');
  await page.setViewportSize({ width: 390, height: 664 });
  await page.waitForTimeout(1300);
  const after = await line();
  await page.reload();
  await expect(page.getByTestId('ruler-height')).toBeVisible();
  await rulerType(page, 'ruler-height', '185');
  await page.waitForTimeout(1300);
  expect(after).toBe(await line());
});

test('feet and pounds are kept in cm and kg, and Google brings the draft back signed in', async ({ page }) => {
  await openDraft(page, { ...A, goal: 'lose', at: 'height' });
  await page.getByRole('radio', { name: 'Imperial' }).click();
  await rulerType(page, 'ruler-height', '8 9'); // taller than anyone
  await expect(page.getByRole('alert')).toContainText('Enter a height from');
  await rulerType(page, 'ruler-height', '5 6');
  await page.getByTestId('continue').click();
  await rulerType(page, 'ruler-weight', '200');
  await page.getByTestId('continue').click();
  await page.getByTestId('goal-skip').click();
  expect(await draft(page)).toMatchObject({ heightCm: 167.6, weightKg: 90.72, units: 'imperial' });
  await choose(page, 'choice-light');
  await choose(page, 'days-0');
  await page.getByTestId('plan-save').click({ timeout: 15_000 });
  await page.getByTestId('signin-google').click();
  await expect(page.getByTestId('dock')).toBeVisible();
  await expect.poll(() => record(page, 'profile', 'profile')).toMatchObject({ units: 'imperial', neat: 'light' });
  expect(await plans(page)).toMatchObject([{ goal: 'lose', ratePctPerWeek: 0.5 }]);
});

test('a draft that meets an account with a plan gives way to it', { tag: '@smoke' }, async ({ page }) => {
  const s = await seedAccount(page, { signedIn: false });
  await openFresh(page, s);
  await onboard(page, { goal: 'lose', sex: 'female', year: '1985', weight: '80' });
  await page.getByTestId('plan-save').click();
  await expect(page.getByTestId('signin-sheet')).toBeVisible();
  await signIn(page);
  await expect(page.getByTestId('tab-today')).toBeVisible();
  expect(await record(page, 'profile', 'profile')).toMatchObject({ sex: 'male', birthYear: 2001 });
  expect(await plans(page)).toHaveLength(1);
  expect(await draft(page)).toBeNull();
});

test('a signed in account without a plan saves without signing in again', async ({ page }) => {
  const s = await seedAccount(page, { onboarded: false, signedIn: false });
  await openFresh(page, s);
  await signIn(page, EMAIL, { shell: false });
  await onboard(page, { goal: 'gain' });
  await page.getByTestId('plan-save').click();
  await expect(page.getByTestId('tab-today')).toBeVisible();
  await expect(page.getByTestId('signin-sheet')).toHaveCount(0);
  expect(await plans(page)).toHaveLength(1);
});

test('on an iPhone SE every page shows its last answer and Continue', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 548 });
  await openDraft(page, { ...A, at: 'goal', aim: 'weight', goalWeightKg: 66 });
  for (const at of ['goal', 'screening', 'sex', 'born', 'height', 'weight', 'goalWeight', 'move', 'days', 'kind', 'experience', 'plan'] as const) {
    if (at === 'plan') { await expect(page.getByTestId('your-plan')).toBeVisible({ timeout: 15_000 }); await expect(page.getByTestId('plan-save')).toBeInViewport({ ratio: 1 }); break; }
    await expect(page.getByTestId(at === 'goalWeight' ? 'step-goal-weight' : `step-${at}`)).toBeVisible();
    await page.waitForTimeout(600);
    await expect(page.getByTestId('continue')).toBeInViewport({ ratio: 1 });
    const [answers, way] = [await page.locator('[data-answers]').boundingBox(), await page.getByTestId('way').boundingBox()];
    expect(answers!.y + answers!.height, at).toBeLessThanOrEqual(way!.y + 1);
    await page.getByTestId('continue').click();
  }
});
