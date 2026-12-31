import {createSession,tick,furnaceVisual,sequenceText,measureMicroamps} from './core/engine.js'
import * as audio from './core/audio.js'
import {cutaway,equipment} from './cutaway.js'
import {$,icon,esc} from './ui.js'

const faults={draft:'pressure_switch_open',igniter:'open_igniter',sensor:'dirty_flame_sensor'}
const phases={call:'Heat requested',inducer:'Inducer starts',prepurge:'Draft proven',igniter:'Igniter heats',gas:'Gas valve opens','heat-delay':'Flame proven',run:'Blower starts',shutdown:'Post-purge','fan-delay':'Blower off-delay',idle:'Cycle complete','draft-fail':'Draft not proven','igniter-fail':'Ignition stopped',retry:'Retry delay',lockout:'Ignition lockout'}
export function furnaceFrames(fault='normal'){
 let s={...createSession({equipmentId:'furnace-80',faultIds:faults[fault]?[faults[fault]]:[]}),mode:'heat',indoorF:64,setpoint:70}
 let runningAt,previous=''
 const frames=[]
 for(let i=0;i<300;i++){
   if(runningAt&&s.timeSec-runningAt>=15)s.mode='off'
   s=tick(s,1)
   const v=furnaceVisual(s),stage=v.stage
   const key=stage+'-'+v.flame
   if(key===previous)continue
   previous=key
   const limit=fault==='heatAir'&&stage==='shutdown'
   const blocked=limit||stage.endsWith('-fail')||stage==='lockout'
   if(stage==='run')runningAt=s.timeSec
   const trial=stage==='gas'&&v.flame
   const signal=measureMicroamps(s,'FS','FS-GND').value
   const caption=limit?'The high limit interrupts the gas valve. The blower carries away residual heat.':
     trial?(signal<1?'The burners light, but the signal is too weak for this board to prove flame.':'The burners light. The board waits for a steady flame signal.'):
     stage==='run'?'The blower moves cool return air across the hot exchanger and into the supply duct.':
     stage==='idle'?'The blower stops. The control board waits for another call.':
     stage==='prepurge'?'The pressure switch closes. The inducer clears the combustion path.':
     stage==='call'?'The thermostat closes R to W. The board checks that the draft switch is open.':
     stage==='igniter-fail'?'The igniter never heats on this fixture. The burners stay dark.':
     stage==='gas'&&s.furnaceTimer>0?'Flame is lost. The gas trial ends without proof.':sequenceText(s)
   frames.push({...v,signal,time:s.timeSec,type:'furnace',call:s.mode==='heat'||limit,limit,blocked,
     warm:stage==='shutdown'||stage==='fan-delay',title:limit?'High limit opens':trial?'Burners light':stage==='gas'&&s.furnaceTimer>0?'Flame lost':phases[stage],caption})
   if(blocked||stage==='idle')break
 }
 return frames
}
export function coolingFrames(type='split',fault='normal'){
 const pump=type==='pump',frames=[]
 let state={type}
 function add(time,title,caption,change){
   state={...state,...change,time,title,caption}
   frames.push(state)
 }
 if(fault==='drain'){
   add(0,'Control power interrupted','The thermostat and board are dark. No Y or G signal reaches the equipment.',{power:false,blocked:true})
   return frames
 }
 add(0,pump?'Heating requested':'Cooling requested',pump?'Y calls the outdoor unit. This heat pump leaves O off in heating.':'R closes to Y and G. The board receives the cooling and fan requests.',{call:true})
 if(['contact','drop'].includes(fault)){
   add(1,'Contacts stay open','The outdoor loads receive no line voltage. The indoor blower still starts.',{blocked:true,blower:true})
   return frames
 }
 add(1,'Contactor pulls in','The low-voltage coil closes both poles and connects the outdoor loads.',{closed:true})
 add(2,'Outdoor unit starts',pump?'The outdoor coil absorbs heat. Hot discharge vapor travels indoors.':'The compressor circulates refrigerant. The outdoor fan rejects heat.',{compressor:true,fan:true})
 if(fault==='fan'){
   frames[2]={...state,fan:false,title:'Fan stays still',caption:'The compressor starts without outdoor airflow.'}
   add(5,'Protection trips','The compressor stops while the contactor remains closed.',{compressor:false,fan:false,blower:true,blocked:true})
   return frames
 }
 if(fault==='blower'){
   add(5,'No indoor airflow','The outdoor unit runs but the indoor wheel stays still.',{blocked:true})
   return frames
 }
 const weak={filter:'Airflow is restricted across the cold coil.',coil:'Heat rejection is limited even with the fan turning.',charge:'Air moves through the coil but cooling capacity is low.',restriction:'Cooling capacity is low. Compare line temperatures.'}
 add(5,'Indoor blower starts',weak[fault]||'Return air crosses the indoor coil and moves into the supply duct.',{blower:true})
 if(pump){
   add(90,'Defrost begins','The reversing valve shifts. The outdoor fan stops so the coil can warm.',{reverse:true,fan:false,defrost:true})
   add(105,'Heat resumes','The valve shifts back to heating and the outdoor fan restarts.',{reverse:false,fan:true,defrost:false})
 }
 if(!weak[fault]){
   add(180,'Demand ends','The contactor opens. The compressor and outdoor fan coast down.',{call:false,closed:false,compressor:false,fan:false})
   add(225,'Cycle complete','Indoor blower delay ends. The system is ready for the next call.',{blower:false})
 }
 return frames
}

let timer
export function stopPlayback(){
 clearTimeout(timer)
 audio.setMuted(true)
 audio.syncEquipmentSound({})
}
export function playback(show,{current,record='',sound=false,photo}={}){
 let diagram=false,type=current?.type||'furnace',index=0,frames,playing=false,delay=2200
 show('playback','Sequence of operation',`<div class="seqLab">
 <div class="seqControls">${current?'':`<select id="systemType" aria-label="Equipment"><option value="furnace">Gas furnace</option><option value="split">Split AC</option><option value="pump">Heat pump</option></select>`}
 <select id="trial" aria-label="Operating condition"></select>
 <button id="seqAudio" aria-label="Equipment sound"></button></div>
 <div id="cutStage"></div>
 <div class="seqPanel">
 <div class="seqRead"><button id="equipmentView">Diagram</button><small id="seqTime"></small><h3 id="seqTitle"></h3><div id="seqCaption"></div></div>
 <input type="range" id="seek" aria-label="Sequence step" min="0" step="1" value="0">
 <div class="transport">
 <button id="previousEvent" aria-label="Previous step">‹</button>
 <button id="playEvents" class="primary"></button>
 <button id="nextEvent" aria-label="Next step">›</button>
 <button id="speed" aria-label="Change speed">1×</button></div>
 <div id="events"></div>
 <div id="playbackLog">${record}</div>
 <p>Accelerated training replay · illustrative timings</p></div></div>`,true)
 const lab=$('cutStage')
 lab.closest('dialog').classList.add('seqDialog')
 function pause(){playing=false;clearTimeout(timer)}
 function paint(){
   clearTimeout(timer)
   const v=frames[index]
   if(index===frames.length-1)playing=false
   if(lab.frame!==v||lab.diagram!==diagram){
     lab.innerHTML=diagram?cutaway(v):equipment(v,delay,photo)
     lab.frame=v;lab.diagram=diagram
   }
   if(v.stage==='igniter'&&v.igniter){
     for(const el of lab.querySelectorAll('.element'))el.style.setProperty('--heat-time',delay*.91+'ms')
   }
   $('seqTime').textContent=`Step ${index+1} / ${frames.length}   ·   ${v.time} s${v.blocked?'   ·   Stopped':''}`
   $('seqTitle').textContent=v.title
   $('seqTitle').style.color=v.blocked?'#ff897e':'#fff'
   $('seqCaption').textContent=v.caption
   $('previousEvent').disabled=index===0
   $('nextEvent').disabled=index===frames.length-1
   $('playEvents').textContent=playing?'Pause':index===frames.length-1?'Replay':'Play'
   $('playEvents').disabled=frames.length===1
   $('seek').value=index
   $('seek').setAttribute('aria-valuetext',v.title)
   $('seqAudio').innerHTML=icon(sound?'volume-2':'volume-x')
   $('seqAudio').setAttribute('aria-pressed',String(sound))
   const events=$('events')
   ;[...events.children].forEach((b,i)=>b.setAttribute('aria-current',i===index?'step':'false'))
   const target=events.children[index]
   events.scrollLeft=target.offsetLeft-events.clientWidth/2+target.offsetWidth/2
   $('playbackLog').hidden=$('trial').value!=='current'
   audio.setMuted(!sound||document.hidden)
   audio.syncEquipmentSound(v)
   if(playing)timer=setTimeout(()=>{
     if(!lab.isConnected)return
     if(document.hidden)pause()
     else index++
     paint()
   },delay)
 }
 function start(){
   pause()
   const fault=$('trial').value==='current'?current.fault:$('trial').value
   frames=type==='furnace'?furnaceFrames(fault):coolingFrames(type,fault)
   index=0;playing=true
   $('events').innerHTML=frames.map((v,i)=>`<button data-step="${i}">${i+1} · ${esc(v.title)}</button>`).join('')
   $('seek').max=frames.length-1
   paint()
 }
 function build(){
   const choices=current?{current:'Current service call',normal:'Normal cycle'}:type==='furnace'?{normal:'Normal cycle',draft:'Draft not proven',igniter:'Igniter stays cold',sensor:'Flame drops out',heatAir:'High limit opens'}:{normal:'Normal cycle',contact:'Contacts open',fan:'Fan stopped',blower:'No indoor air'}
   $('trial').innerHTML=Object.entries(choices).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')
   start()
 }
 function seek(i){pause();index=i;paint()}
 $('events').onclick=e=>{if(e.target.dataset.step!==undefined)seek(Number(e.target.dataset.step))}
 $('seek').oninput=e=>seek(Number(e.target.value))
 $('previousEvent').onclick=()=>seek(index-1)
 $('nextEvent').onclick=()=>seek(index+1)
 $('playEvents').onclick=()=>{
   if(index===frames.length-1)index=0
   playing=!playing;paint()
 }
 $('speed').onclick=()=>{
   delay=delay===2200?1100:delay===1100?4400:2200
   $('speed').textContent=(2200/delay)+'×';paint()
 }
 $('equipmentView').onclick=()=>{
   diagram=!diagram
   $('equipmentView').textContent=diagram?'Equipment':'Diagram'
   paint()
 }
 $('seqAudio').onclick=()=>{
   try{audio.unlockAudio();sound=!sound;paint()}catch{$('seqAudio').textContent='Unavailable'}
 }
 if($('systemType'))$('systemType').onchange=e=>{type=e.target.value;build()}
 $('trial').onchange=start
 if(sound)try{audio.unlockAudio()}catch{sound=false}
 build()
}
