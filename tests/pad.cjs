const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 p.setDefaultTimeout(7000)
 p.on('pageerror',console.error)

 const url=process.argv[2]||'http://127.0.0.1:4173/mobile.html'
 await p.goto(url+"#tools3d")
 await p.waitForSelector("#padWorld canvas")
 await p.waitForTimeout(350)
 await p.screenshot({path:"/tmp/pad84.png"})
 const box=await p.locator('#padWorld').boundingBox()
 await p.mouse.move(box.x+182,box.y+219)
 await p.mouse.down()
 await p.mouse.move(box.x+270,box.y+256,{steps:6})
 await p.mouse.up()
 await p.waitForSelector('[data-port="gas"]')
 for(const [i,path] of ['gas.low liquid.high service.in out.tank - - - - - - - out.tank service.in liquid.high gas.low','- tank.in out.service liquid.high - - liquid.high out.service tank.in','gas.low service.in liquid.tank - - service.in liquid.tank gas.low','- liquid.high tank.service low.in - - low.in - -'].entries()){
   for(const pair of path.split(' ')){
     if(pair==='-')await p.locator('#advanceRig button').tap()
     else for(const port of pair.split('.'))await p.locator('[data-port="'+port+'"]').tap()
     if(['out.tank','liquid.high','liquid.tank','low.in'][i]===pair)await p.locator('#padWorld').screenshot({path:'/tmp/pad84stage'+i+'.png'})
   }
 }
 await p.waitForSelector('#weight')
 await p.fill('#weight','112')
 await p.tap('#advanceRig button')
 await p.tap('#advanceRig button')
 for(const port of ['tank','service','liquid','high'])await p.tap('[data-port="'+port+'"]')
 await p.tap('#advanceRig button')
 await p.getByText('Practice complete').waitFor()
 console.log('PASS drag to scale and all four 3D stations')
 }finally{await browser.close()}
})()
