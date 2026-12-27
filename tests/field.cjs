const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
try{
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
p.setDefaultTimeout(7500)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>{
  const connect=AudioNode.prototype.connect
  window.outputs=[]
  AudioNode.prototype.connect=function(dest,...args){
    if(dest instanceof AudioDestinationNode){
      const analyser=this.context.createAnalyser()
      connect.call(this,analyser);outputs.push(analyser)
    }
    return connect.call(this,dest,...args)
  }
})
const url=process.argv[2]||process.env.BASE_URL||'http://127.0.0.1:4173/'
await p.goto(url)
const hit=a=>p.locator('[data-act="'+a+'"]').first().tap()
const wire=n=>p.locator('[data-terminal="'+n+'"]')
await hit('runAudio')
const canvas=()=>p.evaluate(()=>document.querySelector('#photo canvas').toDataURL())
const old=await canvas()
await p.waitForTimeout(420)
assert.ok(old!==await canvas())
assert.ok(await p.evaluate(()=>outputs.some(a=>{const samples=new Float32Array(2048);a.getFloatTimeDomainData(samples);return samples.some(x=>Math.abs(x)>.001)})))
await hit('part:contact')
for(const [a,b,v] of [['L1','L2','240.0'],['T1','T2','240.0'],['A1','A2','25.6']]){
  for(const [i,k] of [a,b].entries()){
    const src=await p.locator('.probeBar button').nth(i).boundingBox(),dest=await wire(k).boundingBox()
    await p.mouse.move(src.x+15,src.y+15);await p.mouse.down()
    await p.mouse.move(dest.x+18,dest.y+18,{steps:6});await p.mouse.up()
  }
  assert.equal(await p.innerText('.benchRead'),v+' VAC')
}
await hit('close');await hit('ampQuick')
await p.locator('[data-wire="amps"]').tap()
assert.equal(await p.textContent('#amps'),'8.60')
await hit('close');await hit('place:in')
assert.equal(await p.locator('.blower.running').count(),1)
await hit('ampQuick');await p.locator('[data-wire="blowerA"]').tap()
assert.equal(await p.textContent('#amps'),'4.30')
await hit('close');await hit('part:board');await wire('G').tap();await wire('C').tap()
assert.equal(await p.innerText('.benchRead'),'25.6 VAC')
await hit('close');await hit('calls');await hit('new:igniter')
assert.ok(await p.evaluate(()=>document.querySelector('.inducer').getAnimations().length>0))
assert.equal(await p.locator('.blower.running').count(),0)
await p.evaluate(()=>navigator.serviceWorker.ready)
await p.reload()
await hit('place:out');await hit('part:contact');await wire('L1').tap();await wire('L2').tap()
assert.equal(await p.innerText('.benchRead'),'240.0 VAC')
assert.deepEqual(errors,[])
console.log('PASS audio signal, rotor frames, probe drag, clamp, G–C, inducer and cached reload')
}finally{await browser.close()}
})()
