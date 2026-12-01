const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    await page.goto('http://127.0.0.1:4173/control-power.html');
    await page.locator('#camera img').evaluate(img => img.decode());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
    for (const [index,fault] of ['transformer','fuse','wire'].entries()) {
      if (index) await page.locator('#next').click();
      await page.locator('#zoom').click();
      for (const station of [index,index+1]) {
        await page.locator('#stations button').nth(station).click();
        await page.locator('#measure').click();
        assert.equal(Number(await page.locator('#display').innerText()) > 0,station === index);
      }
      await page.locator('#choice').selectOption(fault);
      await page.locator('#resolve').click();
      await page.locator('#resolve').click();
      await page.locator('#measure').click();
      assert.match(await page.locator('#status').innerText(),/Verified/);
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode=1; });
