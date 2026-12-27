const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto(process.env.CONTROLS_URL || 'http://127.0.0.1:4173/controls.html');
    const click=id=>page.locator('#'+id).click();
    async function pair(scope,a,b){
      await click('red');
      for(const name of [a,b]) await page.locator(scope).getByRole('button',{name,exact:true}).click();
      await click('save');
    }
    for(const fault of ['wire','fuse','drop','supply']){
      if(fault!=='wire') await click('next');
      if (fault==='drop') {
        await page.locator('[data-location=board]').click();
        await pair('#pins','R','C');
        assert.equal(await page.locator('#meter').innerText(),'15.4 VAC');
        await pair('#pins','X1','X2');
        await page.locator('[data-location=wall]').click();
      }
      await click('lift');
      await pair('#plate','R','C');
      await page.locator('[data-location=board]').click();
      await pair('#pins','R','C');
      await pair('#pins','X1','X2');
      await page.locator('#fault').selectOption(fault);
      await click('fix');
      await page.locator('[data-location=wall]').click();
      await click('lift');
      await click('plus');
      await page.locator('[data-location=board]').click();
      await click('verify');
      assert.doesNotMatch(await page.locator('#feedback').innerText(),/Call complete/);
      await pair('#pins','W','C');
      await click('verify');
      assert.match(await page.locator('#feedback').innerText(),/Call complete/);
      const download=page.waitForEvent('download');
      await click('export');
      const report=require('node:fs').readFileSync(await (await download).path(),'utf8');
      assert.match(report,/After repair · Demand · Furnace · C–W · 25.6 VAC/);
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});