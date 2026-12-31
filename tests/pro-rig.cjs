const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(13000)
 const hit=async a=>p.locator((await p.locator('dialog[open]').count()?'#modal ':'')+'[data-act="'+a+'"]:visible').last().tap()
 const through=async(...actions)=>{for(const a of actions)await hit(a)}
 try{
  await p.goto(process.argv[2]||'http://127.0.0.1:4173/pro.html')
  await through('dispatch','job:charge','accept','speed','air','connect:return','connect:supply','connect:filter','connect:hood','save:air','manifold','connect:high','connect:low','valve:red','valve:blue','connect:suction','connect:liquid')
  await p.getByText(/Running sample/).waitFor()
  await through('save:gauges','kit','part:leakTest','save:leakTest','power','toggle','repair')
  await p.selectOption('#cause','charge')
  await p.fill('#reason','Low SC, high SH, normal flow. Leak detected at liquid joint.')
  await hit('fix')
  await p.waitForSelector('#padWorld canvas')
  const next=()=>p.tap('#advanceRig button')
  const pair=async name=>{for(const port of name.split('.'))await p.tap('[data-port="'+port+'"]')}
  for(const [i,path] of ['- gas.low liquid.high service.in out.tank - - - - - - - out.tank service.in liquid.high gas.low','- tank.in out.service liquid.high - - liquid.high out.service tank.in','gas.low service.in liquid.tank - - service.in liquid.tank gas.low','- liquid.high tank.service low.in - - low.in - -'].entries()){
   for(const connection of path.split(' ')){
    if(i===2&&connection==='service.in'&&await p.getByText('Remove pump hose',{exact:false}).count()){
      await p.getByText(/Isolated decay · 410 µm/).first().waitFor()
    }
    if(connection==='-')await next()
    else await pair(connection)
   }
   console.log('Passed station',i+1)
  }
  await p.fill('#weight','104')
  await next()
  assert.match(await p.innerText('#rigError'),/blocked/)
  await p.fill('#weight','116')
  await next();await next()
  await pair('tank.service');await pair('liquid.high');await next()
  await through('power','toggle','repair','advance','verify')
  assert.match(await p.innerText('#modal'),/Performance verified/)
  assert.deepEqual(errors,[])
  console.log('PASS Pro leak call, all hoses, timed recovery, hold, evacuation, decay, weighed charge & return to service')
 }catch(e){
  console.error(errors,(await p.innerText('#modal')).slice(0,650));await p.screenshot({path:'/tmp/errRig.png'});throw e
 }finally{await browser.close()}
})()
