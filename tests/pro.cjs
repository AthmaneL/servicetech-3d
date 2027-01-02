const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await (process.env.WEBKIT?webkit:chromium).launch(process.env.WEBKIT?{}:{executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 p.setDefaultTimeout(20000)
 const hit=async a=>p.locator((await p.locator('dialog[open]').count()?'#modal ':'')+'[data-act="'+a+'"]:visible').last().tap()
 const through=async(...actions)=>{for(const a of actions)await hit(a)}
 const sample=async()=>JSON.parse(await p.evaluate(()=>localStorage.getItem('stPro2-job')))
 const meter=async(range,a,b)=>{
  for(const i of [0,1]){await p.tap('[data-plug="'+i+'"]');await p.tap('[data-jack="'+i+'"]')}
  await p.tap('[data-range="'+range+'"]')
  for(const t of [a,b])await p.tap('[data-terminal="'+t+'"]')
  return p.innerText('.benchRead')
 }
 try{
  await p.goto(process.argv[2]||'http://127.0.0.1:4173/pro.html')
  await through('sound','where:stat','set:1','where:out','meter')
  assert.equal(await meter('VAC','L1','L2'),'240.0 VAC')
  await p.tap('[data-range="A"]')
  await p.tap('[data-wire="amps"]')
  assert.match(await p.innerText('.benchRead'),/[0-9]+\.[0-9]+ A~/)
  await through('tool:wiring','map:flow','trace:gauges','connect:low','valve:blue','connect:high','valve:red','connect:suction','connect:liquid')
  assert.doesNotMatch(await p.innerText('#readings'),/Connect low/)
  await hit('calculate')
  assert.match(await p.innerText('#ptResult'),/9.68 °F/)
  await through('close','where:in','work','interview','ask:0','close','mentor','hint:next','close','kit','part:vent','save:vent','power','toggle','meter')
  await p.tap('#resetDmm')
  await p.selectOption('#device','blower')
  assert.equal(await meter('µF','B1','B2'),'2.1 µF')
  await through('save:blowerCap','repair')
  await p.selectOption('#cause','blower')
  await p.fill('#reason','No airflow and 2.1 µF below the 10 µF rating.')
  await through('fix','task:inspect','task:1')
  assert.match(await p.innerText('#alertLine'),/capacitance/)
  await p.reload()
  await through('continue','task:0','task:confirm','power','toggle','advance','verify')
  assert.match(await p.innerText('#modal'),/Performance verified/)
  await through('close','pause')
  assert.ok(await p.locator('#lesson').isVisible())
  await through('resume','career','close','dispatch','season:heat','job:sensor','accept')
  assert.equal((await sample()).heat,true)
  await through('kit','heat','restart','close','trends','close')
  await p.reload()
  await p.waitForSelector('#insidePhoto svg')
  await through('dispatch','season:heat','reference:heat','stage','resume')
  assert.equal((await sample()).original[0],'sensor')
  if(!process.env.WEBKIT){
   await through('walk','move:left','where:out','zoom:in')
   await p.waitForSelector('#environment.model canvas')
   await hit('walk')
  }
  assert.deepEqual(errors,[])
  console.log('PASS Pro touch controls, meter, clamp, manifold, interview, coaching, verified repair, heating dispatch & reload')
 }catch(e){
  console.error(errors,await p.innerText('#modal').catch(()=>''));await p.screenshot({path:'/tmp/errPro.png'});throw e
 }finally{await browser.close()}
})()
