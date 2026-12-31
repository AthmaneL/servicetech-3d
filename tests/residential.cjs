const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
;(async()=>{
  const {ids,cases,heatCall}=await import('../lab/plant.js')
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']})
  try{
    const context=await browser.newContext({viewport:{width:1366,height:820},reducedMotion:'reduce'})
    const page=await context.newPage(), errors=[]
    page.setDefaultTimeout(8000)
    page.on('pageerror',e=>errors.push(String(e)))
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:4173/')
    const act=a=>page.locator('[data-act="'+a+'"]').first().click()
    const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('st5-job')))
    const power=async()=>{await act('power');await act('toggle')}
    const multimeter=async(mode,a,b,key)=>{
      await act('tool:meter');await act('quickMeter');await act('mode:'+mode)
      await act('pin:'+a);await act('pin:'+b);await act('save:'+key)
    }
    const gauges=async()=>{
      await act('tool:gauges')
      for(const id of ['low','high','temps'])await act('hose:'+id)
      await act('save:gauges')
    }
    const checks={
      vent:async()=>{await act('part:vent');await act('save:vent')},
      blowerCap:async()=>{await power();await multimeter('µF','B1','B2','blowerCap')},
      pan:async()=>{await act('part:pan');await act('save:pan')},
      float:async()=>{await act('part:board');await page.click('[data-terminal=X1]');await page.click('[data-terminal=R]');await act('save:float')},
      air:async()=>{await act('tool:air');await act('save:air')},
      filter:async()=>{await act('place:in');await act('part:filter');await act('save:filter')},
      fan:async()=>{await act('part:fan');await act('save:fan')},
      coil:async()=>{await act('part:coil');await act('save:coil')},
      sequence:async()=>{await act('part:sequence');await act('sequence');await act('save:sequence')},
      draft:async()=>{await act('tool:air');await act('save:draft')},
      lines:async()=>{await act('tool:temp');await act('save:lines')},
      cap:async()=>{await power();await multimeter('µF','COM','FAN','cap')},
      coilV:()=>multimeter('VAC','A1','A2','coilV'),
      ohm:async()=>{await power();await multimeter('Ω','A1','A2','ohm')},
      hsi:async()=>{await power();await multimeter('Ω','H1','H2','hsi')},
      demand:()=>multimeter('VAC','Y','C','demand'),
      gauges
    }
    for(const id of ids){
      if(id==='filter')await page.setViewportSize({width:390,height:844})
      if(id==='fan')await page.setViewportSize({width:1280,height:720})
      if(id==='charge'){
        await act('tool:wiring');await act('schematic:Off')
        assert.equal((await state()).mode,'Off')
        await act('schematic:Run');await act('close')
        await act('tool:meter');await act('quickMeter');await act('mode:µF');await act('pin:COM');await act('pin:FAN')
        assert.equal((await state()).blocks,1);await act('close')
        await act('coach');await act('ask:Next test');await act('close')
        await act('diagnose')
        await page.selectOption('#fault',{label:cases[id][3]});await page.selectOption('#fix',{label:cases[id][5]})
        await page.click('#submit button');assert.match(await page.innerText('#feedback'),/Log these/);await act('close')
      }else{await act('calls');await act('new:'+id)}
      for(const key of cases[id][4].split(' ').reverse().sort((a,b)=>Number(['cap','ohm','hsi','blowerCap'].includes(a))-Number(['cap','ohm','hsi','blowerCap'].includes(b))))await checks[key]()
      if(id==='filter')await page.reload()
      await act('diagnose')
      await page.selectOption('#fault',{label:cases[id][3]});await page.selectOption('#fix',{label:cases[id][5]})
      await page.click('#submit button')
      if(id==='charge'){
        for(const path of [
          '- gas.low liquid.high service.in out.tank - - - - - - - out.tank service.in liquid.high gas.low',
          '- tank.in out.service liquid.high - - liquid.high out.service tank.in',
          'gas.low service.in liquid.tank - - service.in liquid.tank gas.low',
          '- liquid.high tank.service low.in - - low.in - - - - tank.service liquid.high -'
        ])for(const pair of path.split(' ')){
          if(pair!=='-'){
            assert.ok(await page.isDisabled('#advanceRig button'))
            for(const port of pair.split('.'))await page.click('[data-port="'+port+'"]')
            continue
          }
          if(await page.locator('#weight').count()){
            await page.fill('#weight','90')
            await page.click('#advanceRig button')
            assert.match(await page.innerText('#rigError'),/blocked/)
            await page.fill('#weight','112')
          }
          await page.click('#advanceRig button')
        }
      }
      assert.equal((await state()).phase,'verify',id)
      assert.equal(await page.locator('[data-act="finish"]').count(),0)
      await act('close');await power()
      await act('tool:temp');await act('save:split')
      if(heatCall(id))await checks.sequence()
      else await gauges()
      await act('diagnose');await act('finish')
      assert.equal((await state()).phase,'complete')
      assert.match(await page.innerText('#modal'),/Evidence review/)
      const file=page.waitForEvent('download');await act('export')
      assert.match(readFileSync(await (await file).path(),'utf8'),/verify · (Cool|Heat) demand/)
      await act('close')
      console.log('PASS',id)
    }
    await act('progress');assert.match(await page.innerText('.result'),/12\s*\/ 12/);await act('close')
    await act('calls');await act('new:exam')
    assert.equal(await page.locator('[data-act="coach"]').count(),0)
    await page.evaluate(()=>{const job=JSON.parse(localStorage['st5-job']);job.start-=1000000;localStorage['st5-job']=JSON.stringify(job)})
    await page.reload();await page.getByText('Assessment expired').waitFor();await act('close')
    await page.evaluate(()=>navigator.serviceWorker.ready)
    await context.setOffline(true);await page.reload();await act('place:in')
    await act('three');await act('explode');await act('reset');await act('cover')
    await act('three');await act('place:out');await act('three');await act('explode');await act('three')
    assert.deepEqual(errors,[])
    console.log('PASS journal, assessment expiry, offline rendering, both models')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
