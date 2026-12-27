const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
const p=await browser.newPage({viewport:{width:390,height:844}})
p.setDefaultTimeout(7000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto(process.argv[2]||'http://127.0.0.1:3000/')
const act=a=>p.click('[data-act="'+a+'"]')
await p.waitForSelector('#photo canvas')
await act('sound')
await act('part:fan')
console.log(await p.innerText('#peek'))
await act('test:A')
for(const [wire,reading] of [['amps','8.60'],['fanA','0.80']]){
const j=await p.locator('#jaws').boundingBox(), w=await p.locator('[data-wire="'+wire+'"]').boundingBox()
await p.mouse.move(j.x+j.width/2,j.y+30)
await p.mouse.down()
await p.mouse.move(w.x+w.width/2,w.y+90,{steps:7})
await p.mouse.up()
console.log(await p.innerText('#capture'),await p.textContent('#amps'))
assert.equal(await p.textContent('#amps'),reading)
}
await act('save:fanA');await act('power');await act('toggle')
assert.equal(await p.locator('#photo canvas').count(),0)
await act('tool:meter');await p.click('[data-wire="amps"]')
assert.equal(await p.textContent('#amps'),'0.00')
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
