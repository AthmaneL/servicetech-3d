import {cutaway,equipment,hotSurface,radiance} from './cutaway.js'
import * as engine from './core/engine.js'
import * as audio from './core/audio.js'
import {ladderFor} from './core/ladder.js'
import {emptyManifold,readManifold} from './core/manifold.js'
import {animate} from './live.js'
import {$,esc,icon,row} from './ui.js'

export const mouths=[306,639,977,1313]
export const flameIsVisible=(gas,flame)=>gas&&flame
let clock,enabled=false
export function leaveStation(exit=false){
 clearInterval(clock)
 if(exit)enabled=false
 audio.setMuted(true)
 audio.syncEquipmentSound({})
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
 if(enabled)audio.setMuted(document.hidden)
})
function fire(v){
 const ignition=`<defs>${radiance.replace('radiance','closeGlow')}</defs><g transform="translate(110 314) rotate(22) scale(3.5)">${hotSurface(v).replace('radiance','closeGlow')}</g>`
 return `<svg viewBox="0 0 1536 1024" aria-hidden="true">${ignition}
 <defs><linearGradient id="jet" x2="0%" y2="100%"><stop stop-color="#3649ff" stop-opacity="0"/><stop offset=".68" stop-color="#046cff" stop-opacity=".85"/><stop offset="1" stop-color="#5adaff"/></linearGradient></defs>
 ${flameIsVisible(v.gas,v.flame)?mouths.map((x,i)=>`<g transform="translate(${x} 408)">
 <g class="jet" style="animation-delay:-${i*53}ms"><path d="M-77 0 Q-52 -140 -93 -307 Q-10 -273 2 -356 Q35 -297 80 -319 L77 0 Q0 73 -77 0" fill="url(#jet)"/>
 <ellipse rx="74" ry="41" fill="#1677ff" stroke="#62f5ff" stroke-width="6"/>
 ${Array.from({length:9},(_,j)=>`<path d="M${j*15-68} 3 q7 -${110+j%3*19} 15 0" fill="#94f7ff" opacity=".78"/>`).join('')}</g></g>`).join(''):''}</svg>`
}
function stateOf(s){
 if(!s.disconnectClosed)return {}
 if(s.kind==='furnace')return engine.furnaceVisual(s)
 if(s.kind==='cascade'){
   const x=engine.chamberState(s)
   return {compressor:x.highStageRunning,fan:x.lowStageRunning}
 }
 const x=s.kind==='split'?engine.splitState(s):engine.hpState(s)
 return {compressor:x.compressorRunning,compressorLocked:x.compressorLocked,fan:x.fanRunning,blower:x.blowerRunning}
}
function ladder(s){
 const rungs=ladderFor(s)
 if(!rungs.length){
   const c=engine.chamberState(s)
   for(const [title,items] of [['Refrigeration',[['Demand',c.coolDemand],['High stage',c.highStageRunning],['Low stage',c.lowStageRunning]]],['Heater',[['Heat call',c.heatDemand],['SSR input',c.ssrInput],['Heater load',c.heaterCurrent]]]]){
     rungs.push({title,nodes:items.map(([label,live])=>({label,live}))})
   }
 }
 return '<small>Green · active &nbsp; Orange · open or stopped</small>'+rungs.map(r=>`<div class="rungTitle">${esc(r.title)}</div><div class="rung">${r.nodes.map(n=>`<span class="${n.stop||n.open?'broken':n.live?'lit':''}">${esc(n.label)}</span>`).join('')}</div>`).join('')
}
export function station(s,photo){
 const furnace=s.kind==='furnace',cascade=s.kind==='cascade'
 return `<div class="equipmentView"><div class="seg"><button id="cutBtn">Cutaway</button><button id="visual">Close-up</button><button id="ladderBtn">Schematic</button></div>
 <div id="machine"><img alt="Simulated equipment" src="${furnace?'lab/burners.webp':cascade?'lab/chamber.webp':photo}"><div id="flames"></div><div id="indicators"></div></div>
 <div id="liveCut"></div><div id="circuit" hidden></div>
 <div id="sequence"></div>
 <div class="seg"><button id="playSeq"></button><button id="nextSeq">${furnace?'Next event':'+30 s'}</button><button id="fast">+5 min</button><button id="soundSeq"></button></div></div>`
}
export function bindStation(run,save,refresh){
 let prev='',playing=false
 const paint=()=>{
   const s=run.s,v=stateOf(s),f=s.kind==='furnace',cascade=s.kind==='cascade'
   const key=JSON.stringify([s.furnaceStage,v,s.defrost,cascade&&engine.chamberState(s).heatDemand])
   $('sequence').innerHTML='<small>'+s.timeSec+' s · '+(s.disconnectClosed?f?s.furnaceStage+' · '+s.ignitionTries+' failed tries':cascade?s.chamberC.toFixed(1)+' °C / '+s.setpoint+' °C':s.mode+(s.defrost?' · defrost':''):'Isolated')+'</small><div>'+esc(s.disconnectClosed?engine.sequenceText(s):'Power disconnected')+'</div>'
   $('playSeq').textContent=playing?'Pause':'Run'
   $('soundSeq').innerHTML=icon(enabled?'volume-2':'volume-x')
   $('soundSeq').setAttribute('aria-label',enabled?'Mute Academy':'Enable Academy sound')
   if(key!==prev){
     if(f)$('flames').innerHTML=fire(v)
     else if(!cascade){
       $('machine').querySelector('canvas')?.remove()
       animate($('machine'),{running:v.fan},false)
     }
     $('circuit').innerHTML=ladder(s)
     const power=s.disconnectClosed&&(!f||Math.abs(engine.measureVoltage(s,'R','C','vac').value)>18)
     const call=power&&(f?s.mode==='heat'&&s.indoorF<s.setpoint-.4:s.mode!=='off')
     const pump=s.kind==='heatpump'
     $('liveCut').innerHTML=(f?equipment:cutaway)({...v,room:Math.round(s.indoorF),target:s.setpoint,power,call,signal:f?engine.measureMicroamps(s,'FS','FS-GND').value:0,type:f?'furnace':pump?'pump':'split',
       warm:['shutdown','fan-delay'].includes(s.furnaceStage),blocked:v.failedAt||s.furnaceStage==='lockout',
       defrost:s.defrost,reverse:pump&&engine.hpState(s).oVolts>18,locked:v.compressorLocked,
       closed:!!(v.compressor||v.compressorLocked),blower:pump?call:v.blower})
     const lights=f?[['Inducer',v.inducer],['Igniter',v.igniter],['Valve',v.gas],['Flame',v.flame],['Blower',v.blower]]:cascade?[['High stage',v.compressor],['Low stage',v.fan]]:[['Compressor',v.compressor],['Fan',v.fan],['Locked',v.compressorLocked]]
     $('indicators').innerHTML=lights.map(([t,on])=>`<span class="${on?'lit':''}">${t}</span>`).join('')
     audio.setMuted(!enabled||document.hidden);audio.syncEquipmentSound(v)
     prev=key
   }
   refresh()
 }
 function stop(){clearInterval(clock);playing=false;save()}
 const views={cutBtn:'liveCut',visual:'machine',ladderBtn:'circuit'}
 const selectView=key=>{
   run.view=key
   for(const [id,target] of Object.entries(views)){
     $(target).hidden=id!==key
     $(id).classList.toggle('active',id===key)
   }
 }
 for(const id of Object.keys(views))$(id).onclick=()=>selectView(id)
 selectView(run.view||'cutBtn')
 $('soundSeq').onclick=()=>{
   try{audio.unlockAudio();enabled=!enabled;prev='';paint()}catch{$('academyMessage').textContent='Sound unavailable in this browser.'}
 }
 $('playSeq').onclick=()=>{
   if(playing)stop()
   else{
     playing=true
     clock=setInterval(()=>{
       if(document.hidden){stop();paint();return}
       run.s=engine.tick(run.s,1);paint();save()
     },1000)
   }
   paint()
 }
 for(const id of ['nextSeq','fast'])$(id).onclick=()=>{
   stop()
   const before=run.s.furnaceStage,lit=run.s.flame
   for(let i=0;i<(id==='fast'?300:run.s.kind==='furnace'?60:30);i++){
     run.s=engine.tick(run.s,1)
     if(id==='nextSeq'&&run.s.kind==='furnace'&&(run.s.furnaceStage!==before||run.s.flame!==lit))break
   }
   paint();save()
 }
 paint()
}
export function gauges(run,log){
 const m=run.manifold??=emptyManifold()
 const draw=()=>{
   const pairs=[['low',run.s.kind==='cascade'?'Low-stage sensor':'Suction hose',m.hoses.low],['high',run.s.kind==='cascade'?'High-stage sensor':'Liquid hose',m.hoses.high],['suctionClamp','Suction clamp',m.suctionClamp],['liquidClamp','Liquid clamp',m.liquidClamp]]
   $('pick').innerHTML=`<div style="grid-column:1/-1"><div class="grid hoseGrid">${pairs.map(([k,t,on])=>`<button class="secondary ${on?'connected':''}" data-fit="${k}">${on?'✓ ':'＋ '}${t}</button>`).join('')}</div><div id="pressurePair"></div></div>`
   for(const el of $('pick').querySelectorAll('[data-fit]'))el.onclick=()=>{
     const k=el.dataset.fit
     if(k in m.hoses)m.hoses[k]=m.hoses[k]?null:k==='low'?'suction':'liquid'
     else m[k]=!m[k]
     draw()
   }
   update()
 }
 function update(){
   const v=readManifold(run.s,m)
   const chamber=run.s.kind==='cascade'
   const note=chamber?'Independent sensors only. Suction is on the R-508B low stage. Liquid is on the '+run.s.highStageRefrigerant+' high stage. The two circuits stay separate.':v.note
   $('pressurePair').innerHTML=row('Suction / liquid',v.low+' / '+v.high+' psig')+row('Dew / bubble',v.lowSat+' / '+v.highSat)+row('Line temperatures',v.suctionLine+' / '+v.liquidLine)+row('SH / SC',v.superheat+' / '+v.subcool)+'<p>'+esc(note)+'</p>'
 }
 $('measure').onclick=()=>{
   if(!m.hoses.low&&!m.hoses.high)return $('academyMessage').textContent='Connect a pressure hose first.'
   const v=readManifold(run.s,m)
   log('Manifold',v.refrigerant+' · '+v.low+' / '+v.high+' psig · SH '+v.superheat+' · SC '+v.subcool,'Manifold')
 }
 draw();return update
}
