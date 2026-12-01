const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function runCall(page, id, flashes, reading) {
  const click = name => page.locator('#' + name).click();
  const select = (name, value) => page.locator('#' + name).selectOption(value);
  await click('cycle');
  await page.clock.runFor(4500);
  assert.match(await page.locator('#code').innerText(), new RegExp(flashes + ' flashes'));
  assert.equal(await page.locator('#panel').isDisabled(), true);
  await page.locator('[data-snapshot="draft"]').click();
  await page.locator('[data-snapshot="output"]').click();
  await click('power');
  await click('panel');
  assert.equal(await page.locator('#power').isDisabled(), true);
  await page.locator('#photo img').evaluate(img => img.decode());
  await page.locator('#hotspots [data-component="igniter"]').click();
  await click('zoom');
  assert.equal(await page.locator('#zoom').getAttribute('aria-pressed'), 'true');
  await click('plug');
  await select('mode', 'OHM');
  await page.locator('[data-view="circuit"]').click();
  await page.locator('#circuit-view [data-terminal="H1"]').click();
  await page.locator('#circuit-view [data-terminal="H2"]').click();
  assert.equal(await page.locator('#meter').innerText(), reading);
  await click('record');
  await select('cause', id);
  await page.locator('#reason').fill('The startup sequence and measured evidence support this diagnosis.');
  await page.locator('#diagnosis button').click();
  assert.match(await page.locator('#feedback').innerText(), /Diagnosis accepted/);
  await select('part', id);
  await click('repair');
  assert.match(await page.locator('#feedback').innerText(), /Replacement fitted/);
  await click('plug');
  await click('panel');
  await click('power');
  await click('cycle');
  await page.clock.runFor(4500);
  assert.match(await page.locator('#code').innerText(), /Heating verified/);
  assert.match(await page.locator('#evidence').innerText(), /Post-repair heating cycle passed/);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.clock.install();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:4173/electrical.html');
    await page.getByRole('button', { name: /Enter the service bay/ }).click();
    await page.getByRole('button', { name: 'Close resource panel' }).click();
    await page.getByRole('link', { name: /Open furnace simulator/ }).click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const calls = [['igniter', 3, 'OL'], ['pressure', 2, '58 Ω'], ['board', 3, '58 Ω']];
    for (const [index, call] of calls.entries()) {
      if (index) await page.locator('#new-call').click();
      await runCall(page, ...call);
    }
    assert.deepEqual(errors, []);
    console.log('All three furnace calls passed in the mobile browser.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
