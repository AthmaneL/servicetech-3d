const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 try{
  // Advance the same one-second scheduler deterministically, one call at a time.
  await page.addInitScript(()=>{
   const interval=window.setInterval,now=Date.now
   window.elapsed=0
   Date.now=()=>now()+window.elapsed
   window.setInterval=(fn,ms,...args)=>{
    if(ms===1000){window.advanceLab=()=>{window.elapsed+=1000;fn(...args)};return -1}
    return interval(fn,ms,...args)
   }
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4173/pro.html')
  await page.waitForSelector('#kit button')
  const {pool}=await import('../pro/system.js')
  for(const heat of [false,true])for(const id of pool(heat)){
   const outcome=await page.evaluate(({heat,id})=>{
    const choose=(selector,scope=document)=>{
     const el=scope.querySelector(selector)
     if(!el||el.disabled)throw Error(id+' cannot use '+selector+' in '+document.querySelector('#modal').innerText.slice(0,300))
     el.click()
    }
    const act=a=>choose('[data-act="'+a+'"]',document.querySelector('dialog[open]')||document)
    const trigger=(el,v,evt='input')=>{el.value=v;el.dispatchEvent(new Event(evt,{bubbles:true}))}
    const run=n=>{for(let i=0;i<n;i++)window.advanceLab()}
    act('dispatch');act('season:'+(heat?'heat':'cool'));act('job:'+id);act('accept')
    act('speed');run(id==='drop'?1:heat?id==='sensor'?18:9:5)
    act('repair')
    trigger(document.querySelector('#cause'),id,'change')
    trigger(document.querySelector('#reason'),'The measured values agree with the proposed failure.')
    const tests=Array.from(document.querySelectorAll('.testList button'),el=>el.dataset.act.slice(8))
    for(const test of tests){
     act('collect:'+test)
     if(document.querySelector('#modal [data-act="toggle"]')){act('toggle');act('collect:'+test)}
     if(document.querySelector('.measure')){
      if(test==='fuseOhm')choose('[data-fixture="lifted"]')
      if(test==='cableRC'){choose('[data-fixture="statFree"]');choose('[data-fixture="boardFree"]')}
      const points={fuseV:['F1','F2'],fuseOhm:['F1','F2'],cableRC:['R','C'],float:['X1','F1'],source:['X1','C'],demand:['Y','C'],coilV:['A1','A2'],ohm:['A1','A2'],cap:['C','FAN'],blowerCap:['B1','B2'],hsi:['H1','H2']}[test]
      if(points){
       for(const i of [0,1])choose('[data-jack="'+i+'"]')
       for(const point of points)choose('[data-terminal="'+point+'"]')
      }else document.querySelector('[data-wire="'+test+'"]').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))
     }
     const inputs={air:['return','supply','filter','hood'],delivery:['hood'],lines:['drier'],draft:['draft'],gauges:['low','high','suction','liquid']}[test]||[]
     for(const k of inputs)if(document.querySelector('[data-act="connect:'+k+'"]').getAttribute('aria-pressed')!=='true')act('connect:'+k)
     if(test==='gauges'){act('valve:blue');act('valve:red')}
     act('save:'+test)
    }
    if(document.querySelectorAll('.testList button.met').length!==tests.length)throw Error(id+' incomplete evidence '+document.querySelector('#modal').innerText)
    if(document.querySelector('#modal [data-act="power"]').textContent.includes('Open')){act('power');act('toggle')}
    act('fix')
    if(document.querySelector('.repairSteps')){
     act('task:inspect')
     const index={blower:0,fan:1,contact:2,drop:1,drain:2,fuse:0,filter:1,coil:2,leak:0,motor:1,draft:2,igniter:0,sensor:1}[id]
     act('task:'+index);act('task:confirm')
    }else{
     choose('#photoRig')
     for(let i=0;i<52&&document.querySelector('#advanceRig');i++){
      run(8)
      const weight=document.querySelector('#weight')
      if(weight)weight.value=document.querySelector('#advanceRig').innerText.includes('+12 oz')?'116':'112'
      const ports=document.querySelector('#advanceRig > strong')?.textContent.split(' · ').pop().split(' ↔ ')
      if(ports)for(const name of ports){
       const port=[...document.querySelectorAll('[data-port]')].find(el=>el.textContent===name)
       if(!port)throw Error(id+' port '+name)
       port.click()
      }else choose('#advanceRig button')
     }
    }
    act('power');act('toggle');act('advance');act('verify')
    const report=document.querySelector('#modal').innerText
    act('close')
    return report
   },{heat,id})
   assert.match(outcome,/Performance verified/,id+' '+outcome.slice(0,400))
   assert.deepEqual(errors,[])
   console.log('PASS',heat?'heating':'cooling',id)
  }
 }finally{await browser.close()}
})()
