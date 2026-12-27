const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
p.setDefaultTimeout(5500)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(process.argv[2]||'http://127.0.0.1:3000/')
const hit=a=>p.locator('[data-act="'+a+'"]:visible').first().click()
await hit('tool:wiring')
for(const id of ['heat','flow','power','control']){
 await hit('map:'+id)
 assert.ok(await p.evaluate(()=>document.querySelector('.map').scrollWidth<=document.querySelector('.map').clientWidth))
}
await hit('point:coilV');await hit('trace:coilV')
assert.match(await p.innerText('.lcd'),/25.6/)
await hit('save:coilV')
await hit('tool:wiring');await hit('map:power');await hit('point:cap')
assert.equal(await p.locator('[data-act="trace:cap"]').count(),0)
await p.click('.bank [data-act="power"]');await hit('toggle')
await hit('tool:wiring');await hit('trace:cap')
assert.match(await p.innerText('.lcd'),/5 µF/)
await hit('close');await hit('tool:wiring');await hit('map:flow');await hit('point:gauges');await hit('trace:gauges')
assert.ok(await p.isVisible('.dials'))
assert.deepEqual(errors,[]);console.log('PASS schematic navigation, 25.6 VAC, isolation, 5 µF, gauges')
}finally{await browser.close()}
})()
