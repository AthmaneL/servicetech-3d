// Run from the project root with Playwright and ffmpeg installed.
const {chromium}=require('playwright'),{mkdtempSync,writeFileSync,readFileSync,rmSync}=require('fs')
;(async()=>{
 const {furnaceFrames}=await import('../lab/playback.js')
 const {equipment}=await import('../lab/cutaway.js')
 const dir=mkdtempSync(require('path').join(require('os').tmpdir(),'furnace-'))
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
 const p=await browser.newPage({viewport:{width:450,height:800},deviceScaleFactor:1.6})
 const css=readFileSync('lab/style.css','utf8').replace('url(cabinet.webp)','url(data:image/webp;base64,'+readFileSync('lab/cabinet.webp').toString('base64')+')').replace(/url\((vendor\/[^)]+)\)/g,(_,f)=>'url(data:font/woff2;base64,'+readFileSync('lab/'+f).toString('base64')+')')
 await p.setContent('<style>'+css+'body{padding:23px;background:#10161e}header{padding:0;height:auto;border:0;background:none;margin:16px 0 28px;display:flex;justify-content:space-between;font-size:17px;font-weight:bold}#n{color:#ff9250;font:13px Plex}h1{font-size:25px;margin-bottom:15px}article{padding:18px 0}article h2{font-size:24px;margin:10px 0}#tip{font-size:18px;line-height:1.42;color:#ced9e4}#bar{height:4px;border-radius:3px;background:#ff8b41;margin-bottom:16px}footer{position:fixed;bottom:28px;color:#8599ae;font:12px Plex}</style><header>ServiceTech <span id="n">RESIDENTIAL HVAC</span></header><h1>Gas furnace · Heating cycle</h1><section></section><article><div id="bar"></div><small></small><h2></h2><div id="tip"></div></article><footer>ACCELERATED REPLAY / TRAINING VALUES</footer>')
 const frames=furnaceFrames()
 let n=0
 for(const [index,v] of frames.entries()){
   await p.evaluate(async({svg,v,index})=>{
     document.querySelector('section').innerHTML=svg
     document.querySelector('small').textContent='Step '+(index+1)+' / 11   ·   '+v.time+' s'
     document.querySelector('h2').textContent=v.title
     document.querySelector('#tip').textContent=v.caption
     await document.fonts.ready
     for(const a of document.getAnimations())a.pause()
   },{svg:equipment(v,2000),v,index})
   for(let j=0;j<40;j++){
     await p.evaluate(({n,stage})=>{
       document.querySelector('#bar').style.width=(n+1)/440*100+'%'
       for(const a of document.getAnimations())a.currentTime=['hsiHeat','heatSpill'].includes(a.animationName)?(a.effect.target.closest('.cooling')||stage==='igniter'?n%40*50:0):n*50
     },{n,stage:v.stage})
     const pic=await p.screenshot({type:'jpeg',quality:92})
     writeFileSync(dir+'/'+n+'.jpg',pic)
     n++
   }
 }
 require('child_process').execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','20','-i',dir+'/%d.jpg','-pix_fmt','yuv420p','-c:v','libx264','-threads','3','-crf','19','-movflags','+faststart','lab/heating-cycle.mp4'])
 }finally{await browser.close();rmSync(dir,{recursive:true,force:true})}
})()
