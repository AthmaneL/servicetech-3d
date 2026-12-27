const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const browser=process.env.WEBKIT?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 page.setDefaultTimeout(9000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(process.argv[2]||'http://127.0.0.1:4173/')
 const tap=act=>page.locator('[data-act="'+act+'"]').first().tap()
 await tap('tool:wiring');await tap('map:flow')
 await page.screenshot({path:'/tmp/refrigeration.png'})
 assert.equal(await page.locator('.flowPulse').count(),4)
 assert.equal(await page.locator('.flowPulse').first().evaluate(el=>el.getAnimations().length),1)
 assert.match(await page.innerText('.circuitView'),/psig/)
 await tap('schematic:Off')
 assert.equal(await page.locator('.flowPulse').count(),0)
 await tap('schematic:Run');await tap('close')
 await tap('part:cap');assert.match(await page.innerText('.benchRead'),/LOCK/)
 await tap('capSafety');await tap('capOff')
 for(const [pin,value] of [['FAN','5.0'],['HERM','44.8']]){
   if(pin==='HERM')await tap('part:cap')
   for(const n of ['C',pin])await page.locator('[data-terminal="'+n+'"]').tap()
   assert.equal(await page.innerText('.benchRead'),value+' µF')
   assert.ok(await page.locator('.testFace img').evaluate(e=>e.naturalWidth>0))
   await tap('save:'+(pin==='FAN'?'cap':'herm'))
 }
 assert.deepEqual(errors,[])
 console.log('PASS',page.url(),'cycle motion, off state, isolation and both capacitor sections')
}finally{await browser.close()}
})()
