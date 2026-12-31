const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const {serviceCalls:cases,faults}=await import('../lab/core/catalog.js')
 const serviceCalls=cases.filter(c=>c.equipmentId!=='cascade-chamber')
 assert.equal(serviceCalls.length,16)
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('dialog',d=>d.accept())
  await p.goto(process.argv[2]||'http://127.0.0.1:4173/')
  await p.waitForSelector('[data-act="studio:home"]')
  for(const c of serviceCalls){
    const result=await p.evaluate(({call,repairs})=>{
      const find=x=>document.querySelector(x)
      const click=x=>find(x).click()
      const select=(id,value)=>{const el=find(id);el.value=value;el.dispatchEvent(new Event('change'))}
      const go=k=>click('[data-act="studio:'+k+'"]')
      go('home');go('calls')
      if(/cascade|chamber/i.test(find('dialog').innerText))throw Error('Paused equipment displayed')
      go(call.id)
      const furnace=call.equipmentId==='furnace-80'
      const overflow=document.querySelector('dialog .body').scrollWidth>document.querySelector('dialog .body').clientWidth+1
      const presets=document.querySelectorAll('#suggested button')
      if(presets.length<3)throw Error(call.id+' missing suggested tests')
      for(const button of presets){
        button.click()
        if(find('#instrument').value!==button.dataset.meter)throw Error(call.id+' wrong meter')
        if(button.dataset.points){
          const pair=[find('#red').value,find('#black')?.value].filter(Boolean)
          if(pair.join(' ')!==button.dataset.points||find('#displayA').textContent.includes('----'))throw Error(call.id+' invalid test '+button.textContent)
        }
      }
      select('#instrument','VAC')
      click('#measure')
      select('#instrument',furnace?'Manometer':'A')
      click('#measure')
      for(let i=0;i<3;i++)click('#switch')
      click('#measure');click('#switch')
      for(const {repairId,rootCause} of repairs){
        select('#cause',rootCause);select('#remedy',repairId);click('#apply')
      }
      click('#switch')
      if(furnace)for(let i=0;i<10&&!find('#sequence').innerText.includes('Furnace heating');i++)click('#nextSeq')

      if(call.equipmentId==='hp-3t')click('#nextSeq')
      click('#verifyCase')
      return {message:find('#academyMessage').innerText,overflow}
    },{call:c,repairs:c.faultIds.map(f=>faults.find(x=>x.id===f))})
    console.log(c.id,result.message.split("\n")[0])
    assert.match(result.message,/Score/)
    assert.equal(result.overflow,false)
  }
  await p.locator('dialog [data-act="studio:home"]').click()
  await p.locator('[data-act="studio:reports"]').click()
  assert.equal(await p.locator('dialog details').count(),serviceCalls.length)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
