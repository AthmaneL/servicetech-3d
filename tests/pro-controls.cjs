const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await (process.env.WEBKIT?webkit:chromium).launch(process.env.WEBKIT?{}:{executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
 const url=process.argv[2]||'http://127.0.0.1:4173/pro.html'
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 // Sample the actual Web Audio output, including the master mute and device gain.
 await p.addInitScript(()=>{
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(dest,...args){
     if(dest instanceof AudioDestinationNode){
       const analyser=this.context.createAnalyser()
       connect.call(this,analyser)
       window.output=analyser
     }
     return connect.call(this,dest,...args)
   }
   window.rms=()=>{
     const buf=new Float32Array(2048)
     window.output?.getFloatTimeDomainData(buf)
     return Math.sqrt(buf.reduce((a,b)=>a+b*b,0)/buf.length)
   }
 })
 const tap=a=>p.locator('[data-act="'+a+'"]:visible').first().tap()
 const go=async(...commands)=>{for(const a of commands)await tap(a)}
 const toggle=()=>go('power','toggle')
 const waitSound=async active=>{
   await p.waitForTimeout(active?900:1600)
   const result=await p.evaluate(()=>[window.output?.context.state,window.rms()])
   console.log(active?'Playing':'Quiet',result)
   if(active){assert.equal(result[0],'running');assert.ok(result[1]>.003)}else assert.ok(result[1]<.001)
 }
 const fit=async()=>{
   const misses=await p.evaluate(()=>{
     const nodes=document.querySelectorAll('.bolt,#sceneTools button,#strip button,#mainNav button,#movement button,.statHelp button')
     return Array.from(nodes).filter(el=>{
       const r=el.getBoundingClientRect()
       return r.left<0||r.right>innerWidth+1||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
     }).map(el=>[el.dataset.act,el.getBoundingClientRect().x])
   })
   assert.deepEqual(misses,[])
 }
 try{
  await p.goto(url)
  await tap('sound');await waitSound(true)
  await tap('sound');await waitSound(false)
  await p.reload();await tap('where:in')
  assert.equal(await p.innerText('#soundControl'),'Off')
  await tap('sound');await waitSound(true)
  await p.evaluate(()=>window.output.context.suspend())
  await tap('where:out');await waitSound(true)
  await tap('pause');await waitSound(false)
  await go('where:in','cover')
  await toggle()
  for(const place of ['in','out']){
   if(place==='out')await go('where:out','cover')
   assert.equal(await p.locator('.bolt').count(),4)
   for(const [width,height] of [[320,568],[375,667],[430,932],[644,720],[1280,720],[390,844]]){
     await p.setViewportSize({width,height})
     await p.waitForTimeout(180)
     assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
     await fit()
   }
   for(const i of [3,0,2,1]){
     await tap('bolt:'+i)
     assert.equal(await p.locator('[data-act="bolt:'+i+'"]').count(),0)
   }
   assert.equal(await p.locator('.panelCover').count(),0)
  }
  await go('where:in','where:stat')
  assert.match(await p.innerText('.lcd'),/Power isolated/)
  await p.tap('.statHelp button');await tap('toggle')
  assert.match(await p.innerText('.lcd'),/Cool on/)
  await go('set:1','fanOn')
  assert.match(await p.innerText('.lcd'),/73°/)
  await go('where:in')
  assert.equal(await p.locator('.panelCover').count(),0)
  await go('where:out')
  assert.equal(await p.locator('.panelCover').count(),0)
  await p.waitForSelector('#real canvas')
  await waitSound(true)
  await go('cover','cover')
  assert.equal(await p.locator('.panelCover').count(),0)
  await p.reload()
  await tap('where:stat')
  assert.match(await p.innerText('.lcd'),/73°/)
  await go('dispatch','job:drain','accept','where:stat')
  assert.match(await p.innerText('.lcd'),/No 24 V/)
  await p.tap('.statHelp button')
  assert.equal(await p.inputValue('#device'),'board')
  await go('close','dispatch','season:heat','reference:heat','cover')
  await toggle()
  for(const i of [0,1,2,3])await tap('bolt:'+i)
  await toggle()
  await tap('speed')
  await p.waitForSelector('#insidePhoto .blueFire')
  await p.waitForSelector('#insidePhoto svg[data-running~="blower"]')
  await waitSound(true)
  if(!process.env.WEBKIT){
    await go('walk','cover')
    await p.waitForSelector('#environment.model canvas')
    await toggle()
    for(let i=4;i>0;i--){
      assert.match(await p.innerText('[data-act="cover"]'),new RegExp(String(i)))
      await tap('cover')
    }
    await toggle()
    await p.waitForSelector('#environment.model canvas')
    assert.match(await p.innerText('[data-act="cover"]'),/Show cover/)
  }
  assert.deepEqual(errors,[])
  console.log('PASS Pro audio, mute, resume, fasteners, open views, thermostat and furnace restart')
 }finally{await browser.close()}
})()
