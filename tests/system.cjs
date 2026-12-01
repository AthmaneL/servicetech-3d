const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto('http://127.0.0.1:4173/');
    const click=id=>page.locator('#'+id).click();
    async function pair(scope,a,b){
      await click('red');
      for(const name of [a,b]) await page.locator(scope).getByRole('button',{name,exact:true}).click();
      await click('save');
    }
    for(const fault of ['wire','fuse']){
      if(fault==='fuse') await click('next');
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
      await pair('#pins','W','C');
      await click('verify');
      assert.match(await page.locator('#feedback').innerText(),/Call complete/);
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});