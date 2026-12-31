import {leavePad} from './pad.js'
import {playback,stopPlayback} from './playback.js'
import {leaveStation} from './academy.js'
import {directory,bindDirectory} from './residential.js'
import {studio,guidedCases} from './studio.js'
import {recovery as renderRig} from './recovery.js'
import {freshMeter,manualMeter} from './dmm.js'
import {motors} from './bench.js'
import {wiring,mapState,selectMap,route} from './maps.js'
import {animate,machinery,bindClamp,discharge} from './live.js'
import {ids,cases,heatCall,start,plant,measured,names,isolated,sample,missing,score,timeLeft} from './plant.js'
import {coach,debrief,localFeedback} from './coach.js'
import {b,ib,icon,row,clock,esc,$} from './ui.js'
import {air,temp,gauges,meter,record} from './tools.js'

const mobile=document.documentElement.hasAttribute('data-portable')
const storageKey=key=>'st5-'+(mobile&&key==='job'?'portable-job':key)
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(storageKey(key)))||fallback}catch{return fallback}}
function write(key,item){try{localStorage.setItem(storageKey(key),JSON.stringify(item))}catch{notify('Browser storage unavailable. Export your report before leaving.')}}
let s=read('job',start()), journal=read('journal',[]), sound=false
if(!ids.includes(s.id))s=start()
const home=()=>heatCall(s.id)||['drain','blower'].includes(s.id)?'in':'out'
const tools={
  inspect:['scan-search','Inspect'],meter:['zap','Multimeter'],gauges:['gauge','Gauges'],air:['wind','Airflow'],
  temp:['thermometer','Temperature'],wiring:['network','Schematics']
}
const places={out:['fan','Outdoor unit'],in:['house','Indoor unit'],stat:['thermometer','Thermostat']}
const parts={
  out:{fan:[26.5,14,'Condenser fan'],coil:[16,54,'Condenser coil'],cap:[36,31,'Run capacitor'],contact:[36.5,46,'Contactor'],ports:[39,69,'Service ports'],disconnect:[91.5,17,'Disconnect']},
  in:{pan:[60,24,'Drain safety'],inducer:[47.8,43.8,'Inducer'],filter:[32,59,'Return filter'],sequence:[52,31,'Burner assembly'],draft:[58,45,'Draft switch'],board:[51,56,'Control board'],vent:[55,77,'Blower'],evap:[57,18,'Evaporator coil']}
}
let place=home(),tool='inspect',zoom=1,dx=0,dy=0,points=true,full=false,three=null,loading=0
let hand=freshMeter()
let m={mode:'VAC',points:[],active:0},connections=[],panel='',peek='',timer,ctx
const job=()=>cases[s.id],persist=()=>write('job',s)
const number=id=>1042+ids.indexOf(id)
const closed=()=>s.phase==='complete'||s.phase==='expired'
const modal=$('modal')
const phase=()=>s.rig&&s.phase==='test'?'Resume service':({test:'Diagnose fault',verify:'Verify repair',complete:'View report',expired:'Review attempt'})[s.phase]
function notify(text){
  clearTimeout(timer);$('toast').textContent=text;$('toast').classList.add('show')
  timer=setTimeout(()=>$('toast').classList.remove('show'),2900)
}
function tick(){
  if(!sound)return
  try{
    ctx??=new AudioContext()
    const osc=ctx.createOscillator(),gain=ctx.createGain()
    osc.frequency.value=530;gain.gain.setValueAtTime(.035,ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.07)
    osc.connect(gain).connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.08)
  }catch{}
}
function header(){
  $('tabs').innerHTML=b('sim','Simulator','box','current')+b('calls','Service calls','clipboard-list')+b('progress','Progress','chart-no-axes-column')+b('studio:home','Academy','graduation-cap')
  $('extras').innerHTML='<a href="pro.html?v=9.0" style="color:#ff995c;font-weight:700;padding:6px">Pro</a>'+b('guide','Field guide','book-open','reference')+ib('sound',sound?'volume-2':'volume-x',sound?'Mute equipment audio':'Enable equipment audio')+ib('help','circle-help','How to use the lab')
}
function rail(){
  $('tools').innerHTML='<small>Tools</small>'+Object.entries(tools).map(([id,[ic,name]])=>b('tool:'+id,name,ic,id===tool?'current':'','aria-pressed="'+(id===tool)+'"')).join('')+
    b('power','Power','circle-power','power '+(s.power?'live':'off'),'title="System power and isolation"')
}
function meterReset(){m.points=[];m.active=0;hand.tips=[];hand.active=0}
function status(){
  if(!$('runLab'))$('stage').insertAdjacentHTML('beforeend','<div id="runLab"></div>')
  $('runLab').style.display=place==='stat'?'none':'flex'
  $('runLab').innerHTML=b('runAudio',sound?'Mute':'Start sound & motion',sound?'volume-2':'volume-x')+b('ampQuick','Amps','zap')+b('currentSeq','Sequence','play')

  const p=plant(s)
  $('status').innerHTML=`<div class="glass badge"><i class="dot ${s.power?'':'off'}"></i>${s.power?!p.board?'No R power':p.call?'System on':'Standby':'Isolated'}</div><div class="glass badge">${icon(heatCall(s.id)?'flame':'sun',17)}${s.outside}°F outside</div>`
  $('places').innerHTML=Object.entries(places).map(([id,[ic,label]])=>b('place:'+id,label,ic,place===id?'on':'','aria-pressed="'+(id===place)+'"')).join('')
  $('viewport').classList.toggle('outdoorTools',place==='out')
  $('viewport').innerHTML=(place==='stat'?'':`
    ${b('three',three?'Photo':'3D',three?'image':'box','glass view3d')}
    ${three?ib('explode','layers-3','Explode or reassemble unit','glass')+ib('cover','package-open','Remove or replace panels','glass'):ib('points',points?'eye':'eye-off','Toggle inspection points','glass')}
    <div class="glass zoom">${ib('plus','plus','Zoom in')+ib('minus','minus','Zoom out')+ib('reset','rotate-ccw','Reset view')}</div>`)+ib('full',full?'minimize':'maximize',full?'Exit focus view':'Focus view','glass')
}
function fit(){
  const pic=$('photo')
  if(!pic)return
  const w=$('scene').clientWidth,h=$('scene').clientHeight
  const size=place==='out'?Math.min(w,(h-114)*1.5):Math.min(Math.max(w,h*1.5),h*1.83,w*1.99)
  pic.style.width=size+'px'
  dx=Math.max(-Math.abs(size*zoom-w)/2,Math.min(dx,Math.abs(size*zoom-w)/2))
  dy=Math.max(-Math.abs(size*zoom/1.5-h)/2,Math.min(dy,Math.abs(size*zoom/1.5-h)/2))
  pic.style.transform=`translate(-50%,-50%) translate(${dx}px,${dy}px) scale(${zoom})`
  pic.style.setProperty('--inverse',1/zoom)
}
new ResizeObserver(fit).observe($('scene'))
function thermostat(){
  const p=plant(s)
  const panel=p.board?`<div class="lcd"><div>Inside<strong>${s.inside}°</strong></div>
    <div>Set to<b>${s.target}°</b></div>
    <div>${p.call?s.mode+' on':s.mode==='Off'?'System off':'Standby'} · Fan ${s.fanOn?'On':'Auto'}</div></div>`:'<div class="lcd blank" aria-label="Blank display"></div>'
  return `<div class="stat"><small>ServiceTech</small><fieldset ${p.board?'':'disabled'}><div class="face">${panel}
    <div>${b('set:1','▲','','','aria-label="Raise setpoint"')}${b('set:-1','▼','','','aria-label="Lower setpoint"')}</div></div>
    <div class="switches">${['Off','Cool','Heat'].map(t=>b('hvac:'+t,t,'',t===s.mode?'selected':'',t!=='Off'&&t!==(heatCall(s.id)?'Heat':'Cool')?'disabled':'')).join('')}
    ${b('fanOn','Fan '+(s.fanOn?'On':'Auto'),'','','aria-pressed="'+!!s.fanOn+'"')}</div></fieldset>
    <p>${p.board?(heatCall(s.id)?'Heating':'Cooling')+' fixture · °F':'Display blank · no battery backup'}</p></div>`
}
function scene(){
  machinery(sound,place,plant(s))
  status()
  if(three){three.update(plant(s),sound);return}
  $('scene').className=place
  $('scene').innerHTML=place==='stat'?thermostat():`<div id="photo"><img draggable="false" src="lab/${place}.webp" alt="${places[place][1]} with service panel removed">
    ${points?Object.entries(parts[place]).map(([key,[x,y,label]])=>`<button class="spot" style="left:${x}%;top:${y}%" data-act="part:${key}" aria-label="${label}"><span>${label}</span></button>`).join(''):''}</div>`
  fit()
  animate(place==='out'?$('photo'):null,plant(s),sound)
  if(place==='in')motors($('photo'),plant(s),sound)
}
function clearView(){
  loading++
  three?.destroy();three=null;zoom=1;dx=dy=0;hidePeek()
}
async function model(){
  if(three){clearView();scene();return}
  const id=++loading
  hidePeek()
  try{
    const {build}=await import('./model.js')
    if(id!==loading)return
    three=build($('scene'),place,part)
    scene()
    notify('Drag to orbit · scroll to zoom · tap a component')
  }catch(e){console.error(e);clearView();scene();notify('3D needs WebGL 2. Photo inspection remains available.')}
}
function hidePeek(){peek='';$('peek').hidden=true;$('peek').innerHTML=''}
function handsOn(){
  hidePeek();tool='meter';rail()
  manualMeter(s,hand,show,()=>{if(!closed()){s.blocks++;persist()}})
}
function part(key){
  if(key==='contact'||key==='board'||key==='cap'){hand=freshMeter(key,true);handsOn();return}
  const p=plant(s)
  const d=discharge(s,p)
  const detail={
    pan:[p.values.pan,record('pan')+b('part:board','Test float circuit','zap','wide secondary')],
    inducer:[p.heating?'Inducer running':'Inducer idle',b('tool:air','Draft pressure','wind','primary')],
    fan:[p.values.fan+(d?' · '+d.cfm+' CFM · estimated exhaust '+d.temp+'°F (+'+d.rise+'°F)':''),record('fan')+b('test:A','Clamp current','zap','secondary wide')],coil:[p.values.coil,record('coil')],
    cap:['Dual run · 45/5 µF ±6%. Check the fan section between COM and FAN with power isolated.',b('test:µF','Test capacitance','zap','primary')],
    contact:[p.closed?'Contacts pulled in.':'Contacts open.',b('test:VAC','Test voltage','zap','primary')],
    ports:['R-410A · insulated suction line and smaller liquid line.',b('tool:gauges','Connect gauges','gauge','primary')],
    disconnect:['The wall disconnect is over 3 ft from this condenser. A flexible whip feeds the outdoor unit. '+(s.power?'Simulated feeds energized.':'Both feeds isolated.'),b('power','System power','circle-power','primary')],
    filter:[p.values.filter,record('filter')],sequence:[p.stage,b('sequence','Replay sequence','play','primary')],
    draft:['Switch setpoint −0.90 in. w.c.',b('tool:air','Check draft','wind','primary')],
    board:['24 VAC control · R, C, Y, W',b('test:VAC','Open meter','zap','primary')],
    vent:[p.values.vent,record('vent')+b('test:µF','Blower capacitor · B1–B2','zap','secondary wide')+b('tool:air','Airflow survey','wind','wide secondary')],
    evap:['TXV metering · 36,000 BTU/h nominal',b('tool:temp','Check temperature','thermometer','primary')]
  }[key]
  if(!detail||!parts[place]?.[key])return
  peek=key;$('peek').hidden=false
  $('peek').innerHTML=ib('dismiss','x','Close inspection')+'<small>Visual inspection</small><h3>'+parts[place][key][2]+'</h3><p>'+detail[0]+'</p>'+detail[1]
}
function logEntry(n){
  return `<div class="entry"><small>${n.phase==='verify'?'Post-repair · ':''}${esc(n.state)}</small><b>${esc(n.label)}</b><span>${esc(n.value)}</span></div>`
}
function work(){
  const [title,desc]=job()
  $('work').innerHTML=`<div class="scroll">
    <div class="meta"><small>Work order #${number(s.id)}</small>${b('calls',s.exam?'Assessment':'Practice','chevron-down','chip')}</div>
    <h1>${title}</h1>
    <div class="time">${icon('clock-3',16)}<span id="time"></span><i></i>${closed()?s.phase==='expired'?'Time expired':'Completed':s.phase==='verify'?'Verification':'In progress'}</div>
    <div class="quote"><div>${icon('message-square-text',17)} Customer complaint</div>“${desc}”</div>
    <section><h2>System details</h2>
    ${row('Equipment','Split system','air-vent')+row('Capacity','3 tons','gauge')+row('Refrigerant','R-410A','snowflake')+row('Indoor temp',s.inside+'°F','thermometer')+row('Setpoint',s.target+'°F','crosshair')}</section>
    <section><h2>Field notes <span class="count">${s.notes.length}</span>${ib('notes','notebook-pen','Edit field notes')}</h2>
    ${s.notes.length?s.notes.slice(-2).reverse().map(logEntry).join('')+b('notes','View all readings','arrow-up-right','link'):s.memo?'':'<p>Inspect components or use a tool to log your first reading.</p>'}
    ${s.memo?'<p class="memo">'+esc(s.memo)+'</p>':''}</section>
    </div>
    <div class="actions">${s.phase==='verify'?'<p>Restore power and log a new temperature split and '+(heatCall(s.id)?'ignition sequence.':'manifold sample.')+'</p>':''}
    ${s.exam||closed()?'':b('coach','Ask coach','sparkles','secondary wide')}${b('diagnose',phase(),'arrow-right','primary wide reverse')}</div>`
  updateTime()
}
function updateTime(){
  if($('time'))$('time').textContent=clock(s.exam?timeLeft(s):(s.end||Date.now())-s.start)
}
setInterval(()=>{
  updateTime()
  if(!closed()&&s.exam&&!timeLeft(s))finish(false)
},1000)
function render(){header();rail();scene();work();persist()}
function show(type,title,content,large=false){
  if(panel==='rig'&&type!=='rig')leavePad()
  if(type!=='studio'&&panel==='studio')leaveStation(true)
  if(panel==='playback')stopPlayback()
  panel=type
  modal.className=large?'large':''
  modal.innerHTML=`<div class="modal-head"><h2 id="modalTitle">${title}</h2>${ib('close','x','Close')}</div><div class="body">${content}</div>`
  if(!modal.open)modal.showModal()
  modal.querySelector('.body').scrollTop=0
}
function close(){leavePad();if(panel==='playback')stopPlayback();leaveStation(true);modal.close();panel='';tool='inspect';rail()}
modal.oncancel=e=>{e.preventDefault();close()}
modal.onclick=e=>{if(e.target===modal){
  const r=modal.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
}}
function instrument(id,quick=false){
  if(id==='meter'&&!quick&&m.mode!=='A')return handsOn()
  hidePeek();tool=id;rail()
  if(id==='inspect'){close();points=true;scene();return}
  const content={meter:()=>meter(s,m),air:()=>air(s),temp:()=>temp(s),gauges:()=>gauges(s,connections),wiring:()=>wiring(s)}
  show(id,icon(tools[id][0])+({meter:'Digital multimeter',gauges:'Digital manifold',temp:'Temperature probes',air:'Airflow & pressure',wiring:'System schematics'})[id],(id==='meter'?b('manualMeter','Manual dial & probes','zap','secondary wide'):'')+content[id]()+(id==='gauges'?b('studio:pt','P–T calculator','gauge','wide secondary'):'')+(id==='wiring'?'':b('tool:wiring','System schematics','network','secondary wide')))
  if(id==='meter')bindClamp(plant(s),record)
}
function save(key){
  const p=plant(s)
  if(closed()){close();report(s);return}
  if(isolated(key)&&s.power){s.blocks++;persist();return}
  const n=sample(s,key)
  if(key==='gauges')n.value+=' · Lines '+p.cycle.suction+' / '+p.cycle.liquid+' °F'
  if(key==='fan'&&discharge(s,p))n.value+=' · Exhaust '+discharge(s,p).temp+' °F'
  const dup=s.notes.some(x=>x.key===key&&x.phase===s.phase&&x.value===n.value&&x.state===n.state)
  if(!dup){s.notes.push(n);persist();work()}
  close();hidePeek();notify(dup?'Already in field notes':names[key]+' logged')
}
function isolation(cap=false){
  hidePeek()
  show('power',icon('circle-power')+'System power',s.power?
    '<p>The virtual safety station disconnects and locks both feeds, proves the tester, verifies zero voltage, rechecks the tester, discharges stored energy and isolates components for testing.</p><p>Simulation only. Never rely on a panel indicator for real equipment.</p>'+b(cap?'capOff':'toggle','Run isolation sequence','lock','wide primary'):
    '<p>Both feeds locked out. Absence of voltage verified and stored energy released. Restore returns test leads, guards and service panels to operating position.</p>'+b('toggle','Restore power','lock-open','wide primary'))
}
function sequence(demo=false){
  const p=plant(s)
  if(!demo&&(!s.power||!p.call&&p.board)){
    show('sequence','Sequence of operation','<p>No active demand. Check the power, thermostat mode and setpoint.</p>'+b('demoSeq','Watch a training cycle','play','secondary wide'))
    return
  }
  machinery(false,place,p)
  const current=demo?null:{type:heatCall(s.id)?'furnace':'split',fault:p.fault==='drop'&&p.closed?'normal':p.fault}
  playback(show,{current,sound,photo:'lab/out.webp',record:!demo&&p.heating?record('sequence'):''})
}
function calls(){
  const assessing=s.exam&&!closed()
  const items=ids.map(id=>{
    const active=!s.exam&&!closed()&&s.id===id&&Boolean(s.notes.length||s.hints||s.errors||s.blocks||s.memo||s.rig||s.phase==='verify'||s.cycle)
    return {id:'#'+number(id),system:heatCall(id)?'furnace':'split',mode:'Simulator',
      title:cases[id][0],complaint:cases[id][1],action:active?'close':'new:'+id,
      active,complete:journal.some(j=>j.id===id&&j.phase==='complete')}
  })
  if(!assessing)items.push(...guidedCases())
  const extras=`<div class="callExtras">${b('new:exam','15 min assessment','shuffle','secondary')}
    ${assessing?'':b('drill:0','Callback clinic','graduation-cap','secondary')}</div>
    <details class="specialties"><summary>Specialty workbenches</summary>${links()}</details>`
  show('calls','Residential service calls',directory(items,extras),true)
  bindDirectory()
}
function links(){
  return '<div class="grid">'+[['controls','Thermostat & furnace'],['electrical','Electrical safety bay'],['furnace','Ignition simulator'],['control-power','Control power'],['library','Equipment library & more calls']].map(([href,t])=>`<a href="${href}.html">${t} ${icon('arrow-up-right',16)}</a>`).join('')+'</div>'
}
function begin(id){
  const exam=id==='exam'
  s=start(exam?ids[Math.floor(Math.random()*ids.length)]:id,exam,exam?Math.floor(Math.random()*9)-4:0)
  place=home();clearView();hand=freshMeter();connections=[];points=true;m={mode:'VAC',points:[],active:0}
  full=false;document.body.classList.remove('focus');close();render()
}
const drills=[
  ['Cold room over a garage','The hallway holds 70°F. The room over the garage stays at 64°F. Furnace rise is normal. A supply takeoff has a visible gap.',
    ['Increase furnace capacity','Compare room airflow and check duct leakage','Order duct cleaning first'],1,
    'Measure delivery at the affected register and compare it with design airflow. Check the return path and quantify leakage. A gap is a clue. Insulation and room heat loss still matter.',
    'Heating Help · homeowner discussion','https://forum.heatinghelp.com/discussion/205557/panned-joist-return-and-leaky-supply-ducts-in-a-1958-split-level'],
  ['Water after maintenance','The unit cools again after maintenance. The drain pan is dry now, but the work order has no drainage test. What would prove the complaint is resolved?',
    ['Verify free flow at the outlet and check for leaks','Record the supply temperature','Photograph the empty pan'],0,
    'A dry pan is a snapshot. Confirm the complete drain path handles water without backup or leakage and document the result. A cooling split cannot verify drainage.',
    'HVAC School · callback prevention video notes','https://www.hvacrschool.com/videos/how-to-reduce-callbacks-drains-coils-pm-repairs/'],
  ['Cold coil, warm rooms','A three-ton system delivers 720 CFM instead of 1,200. Filter pressure drop is 0.58 in. w.c. and suction pressure is low. What comes first?',
    ['Assume the system needs refrigerant','Replace the TXV','Investigate the filter and restore airflow'],2,
    'The blower is delivering just 60% of design airflow. A reduced heat load can lower evaporating pressure. Verify airflow after correction, then reassess the refrigerant circuit under stable conditions.',
    'ENERGY STAR · maintenance checklist','https://www.energystar.gov/saveathome/heating-cooling/maintenance-checklist'],
  ['Fan stopped after service','The outdoor fan ran before a maintenance visit. Its capacitor tested within tolerance. Now the fan will not start. What is the most useful first review?',
    ['Review the isolated service connections against the diagram','Replace the motor immediately','Change the thermostat schedule'],0,
    'Check what changed during service. A passing component test does not prove that the circuit was restored. The electrical safety bay lets you practice isolated inspection, reassembly and a running current check.',
    'HVAC School · callback prevention video notes','https://www.hvacrschool.com/videos/how-to-reduce-callbacks-drains-coils-pm-repairs/']
]
let round=[]
function drill(i,answer){
  if(s.exam&&!closed())return
  if(i===0&&answer===undefined)round=[]
  const [title,text,options,right,why,source,url]=drills[i]
  const done=answer!==undefined
  if(done)round[i]=answer===right
  show('drill','Callback clinic',`<small>Case ${i+1} of ${drills.length} · ${round.filter(Boolean).length} correct</small>
    <h3>${title}</h3><p>${text}</p>
    ${options.map((o,j)=>b('answer:'+i+'-'+j,o,done&&j===right?'circle-check':answer===j?'x':'circle-dashed','option wide '+(done&&j===right?'selected':''),done?'disabled':'')).join('')}
    ${done?`<h3>${answer===right?'Correct':'Review the evidence'}</h3><p>${why}</p>
    <a href="${url}" target="_blank" rel="noopener noreferrer" class="link">${source} ${icon('arrow-up-right',16)}</a>
    ${b('drill:'+((i+1)%drills.length),i===drills.length-1?'Practice again':'Next case','arrow-right','primary wide')}`:''}`)
}

function guide(){
  const items=[
    ['Equipment','R feed · transformer X1 → normally closed drain float → board R. C common, G fan, Y cooling, W heat. Tap the contactor or board for direct probe placement. 3 ton split AC with TXV metering, 240 VAC outdoor feed, 24 VAC controls and a gas furnace. This is a virtual training fixture. The photo is a reference view. Use the inspection results for current condition.'],
    ['Refrigeration','At rated airflow, target 8–12°F superheat and 8–12°F subcooling for this fixture. Superheat = suction line minus evaporating saturation. Subcooling = condensing saturation minus liquid line. Low charge and liquid restrictions can both starve the evaporator. Check for temperature loss above 2°F across the drier.'],
    ['Air distribution','1,200 CFM nominal. Total external static = supply minus return. Expect ≤0.50 in. w.c. total and under 0.15 across the filter. Cooling split 16–22°F and furnace rise 35–55°F. High split can indicate low airflow.'],
    ['Electrical','L1–L2 supply and T1–T2 closed output 240 VAC. R–C controls 25.6 VAC. Y–C on cooling, W–C on heat. A1–A2 coil pickup ≥20 VAC, isolated resistance 15–20 Ω. Dual capacitor COM–FAN 5 µF and COM–HERM 45 µF ±6%.'],
    ['Heating','Heat call → inducer → draft proof → ignition → flame proof → blower. Switch closes at −0.90 in. w.c. or more negative. Isolated cold igniter 40–90 Ω. Never bypass a safety control.'],
    ['Scope & safety','Simulated values for one representative system. Steady-state cooling, accelerated heating and automated isolation. The model assumes a single fault. No live equipment instructions or professional credential. Follow OEM data and local requirements for real service.']
  ]
  show('guide','Field guide',b('studio:pt','Refrigerant P–T calculator','gauge','wide secondary')+b('studio:parts','Parts explorer','box','wide secondary')+items.map(([a,c])=>'<details><summary>'+a+'</summary><p>'+c+'</p></details>').join('')+'<h3>Practice workbenches</h3>'+links(),true)
}
function help(){
  show('help','Using ServiceTech',`<h3>1. Inspect the system</h3><p>Enable the speaker for equipment sound. Orange trails show simulated warm air leaving the outdoor fan. Inspect the fan to see estimated exhaust temperature or drag the amp clamp over an individual wire. Open Schematics and select a labeled point to see the test location, normal reading and instrument. Tap orange points to examine parts, switch locations below the equipment or open 3D to orbit and remove panels. Drag to pan a zoomed photo. Use Esc to leave focus view.</p>
  <h3>2. Log measurements</h3><p>Use the tools to test the virtual system. Each instrument uses sensors at its labeled location. Log evidence from at least two checks. For electrical resistance or capacitance, isolate power first.</p>
  <h3>3. Diagnose, repair and verify</h3><p>Submit a fault and matching repair, restore demand and capture fresh readings. A perfect score is 100. Incorrect decisions cost 12 points, unsafe test attempts cost 8 and coaching costs 3 per response. Work saves in this browser.</p>
  <p>Assessments use a running 15-minute clock, including time spent away. This training score is not a trade certification.</p>${b('guide','Browse field guide','book-open','wide secondary')}`)
}
function notes(){
  show('notes','Field notes',`<label>Technician notes<textarea id="memo" maxlength="1200" placeholder="Record your observations and reasoning…">${esc(s.memo)}</textarea></label>
  ${b('memo','Save notes','check','wide primary')}
  <h3>Measurements · ${s.notes.length}</h3>${s.notes.map(logEntry).join('')||'<p>No readings yet.</p>'}`)
}
function tutor(){
  if(s.exam||closed())return
  show('coach',icon('sparkles')+'Field coach',`<small>Offline · evidence analysis</small><p>I compare your readings against the practice systems. Ask about the next test or try a hypothesis like “Could it be the filter?” Each reply costs 3 points.</p>
  ${s.history.map(([q,a])=>'<div class="chat"><b>'+esc(q)+'</b><p>'+esc(a)+'</p></div>').join('')}
  <div class="choices">${b('ask:Next test','Next test')+b('ask:Superheat','Superheat')+b('ask:Safety','Safety')}</div>
  <form id="question"><input id="query" aria-label="Ask field coach" placeholder="Ask about a test…" maxlength="160" required><button class="primary" aria-label="Send">${icon('send')}</button></form>`)
  modal.querySelector('.body').scrollTop=99999
  $('question').onsubmit=e=>{e.preventDefault();ask($('query').value)}
}
function ask(q){
  if(!q.trim()||s.exam||closed())return
  s.hints++;s.history.push([q,coach(s,q)]);persist();tutor()
}
const recovery=(...args)=>renderRig('lab/out.webp',...args)
let practice
function practiceBench(three=false){
  practice??={rig:{three,extra:8,actions:[]}}
  recovery(practice,show,()=>{},()=>{
    show('studio','Practice complete',row('Recovered','68 oz')+row('Decay check','410 microns')+row('Charged',104+practice.rig.extra+' oz')+b('practice','Practice again','play','primary wide')+b('studio:home','Academy','arrow-left','secondary wide'))
    practice=null
  },true)
}
function diagnosis(){
  if(s.phase==='test'&&s.rig)return recovery(s,show,persist,()=>{
    s.phase='verify';render();diagnosis()
  })
  if(closed())return report(s)
  if(s.phase==='verify'){
    const todo=missing(s)
    show('verify','Verify repair',`<p>Repair simulated under isolation. Restore both feeds and confirm operation under demand.</p>
    ${['split',heatCall(s.id)?'sequence':'gauges'].map(k=>row(names[k],todo.includes(k)?'Required':'Logged')).join('')}
    ${row('Active demand',plant(s).call?'Yes':'No')}
    ${todo.length||!plant(s).call?b('close','Return to system','arrow-left','secondary wide'):b('finish','Complete call','check','primary wide')}`)
    return
  }
  const options=i=>[...new Set(ids.map(id=>cases[id][i]))].sort().map(o=>'<option>'+o+'</option>').join('')
  show('diagnose','Diagnose fault',`<p>Identify the fault and select a corrective action. The virtual station handles shutdown and isolation for the repair.</p>
  <form id="submit"><label>Diagnosis<select id="fault" required><option value="">Choose a fault</option>${options(3)}</select></label>
  <label>Corrective action<select id="fix" required><option value="">Choose a repair</option>${options(5)}</select></label>
  <label>Reasoning${s.exam?'':' (optional)'}<textarea id="reason" placeholder="Which readings support your conclusion?" maxlength="600" ${s.exam?'required minlength="15"':''}>${esc(s.reason||'')}</textarea></label>
  <div id="feedback" role="status"></div><button class="wide primary">${icon('wrench')}Submit & repair</button></form>
  <h3>Evidence · ${s.notes.length}</h3>${s.notes.map(logEntry).join('')||'<p>Log measurements before you submit.</p>'}`)
  $('submit').onsubmit=e=>{
    e.preventDefault()
    if(s.phase!=='test')return
    s.reason=$('reason').value.trim()
    const todo=missing(s)
    if(s.exam&&s.reason.length<15)$('feedback').textContent='Add your reasoning before continuing.'
    else if(todo.length)$('feedback').textContent=s.exam?'Insufficient evidence. Check the system under the appropriate conditions.':'Log these checks first · '+todo.map(k=>names[k]).join(', ')+'. Use active demand for operating checks and isolated power for resistance or capacitance.'
    else if($('fault').value!==job()[3]||$('fix').value!==job()[5]){
      s.errors++;$('feedback').textContent='The diagnosis or repair conflicts with the evidence. Review your readings. −12 points.'
    }else{
      if(s.id==='charge')s.rig={stage:0,step:0,extra:s.exam?8+Math.floor(Math.random()*5):8,actions:[]}
      else s.phase='verify'
      s.power=false;meterReset();connections=[];hidePeek();render();diagnosis()
    }
    persist()
  }
}
function finish(ok){
  if(closed()||(ok&&(s.phase!=='verify'||missing(s).length||!plant(s).call)))return
  s.phase=ok?'complete':'expired';s.end=Date.now()
  journal=[structuredClone(s),...journal].slice(0,100);write('journal',journal);hidePeek();render();report(s)
}
let selected
function report(item){
  selected=item
  const ok=item.phase==='complete'
  show('report',ok?'Service report':'Assessment expired',`<div class="result"><small>#${number(item.id)} · ${item.exam?'Assessment':'Practice'} · ${clock(item.end-item.start)}</small><strong>${ok?score(item):0}<span> / 100</span></strong><b>${ok?'Operation verified':'Time expired before verification'}</b></div>
  <h3>${cases[item.id][3]}</h3><p>${cases[item.id][6]}</p>
  ${ok?'<p>Repair · '+cases[item.id][5]+'</p>':''}
  ${row('Incorrect decisions',item.errors)+row('Blocked safety attempts',item.blocks)+row('Coach replies',item.hints)}
  ${ok?'<h3>Evidence review</h3><p>'+esc(debrief(item))+'</p><div id="ai"></div>':''}
  ${item.reason?'<p>Reasoning · '+esc(item.reason)+'</p>':''}${item.memo?'<p>'+esc(item.memo)+'</p>':''}
  ${b('export','Download report','download','wide secondary')+b('calls','Choose next call','arrow-right','primary wide')}
  ${item.rig?'<details><summary>Refrigerant service log</summary>'+item.rig.actions.map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>':''}
  ${item.notes.map(logEntry).join('')}`)
  if(ok)offerReview(item)
}
async function offerReview(item){
  if(!globalThis.LanguageModel?.availability||!item.reason)return
  const area=$('ai')
  if(!area)return
  try{
    if(await globalThis.LanguageModel.availability()!=='available')return
    area.innerHTML=b('ai','Get on-device AI feedback','sparkles','secondary wide')
  }catch{/* Unsupported browser policies leave the evidence review available. */}
}
async function aiReview(){
  const area=$('ai')
  area.textContent='Reviewing reasoning on this device…'
  try{area.textContent='On-device AI · '+await localFeedback(selected)}
  catch{area.textContent='On-device model unavailable. Use the evidence review above.'}
}
function download(){
  const a=selected
  const lines=['ServiceTech | Training work order #'+number(a.id),new Date(a.end).toLocaleString(),a.exam?'Assessment':'Practice',cases[a.id][0],a.phase,
    'Score '+(a.phase==='complete'?score(a):0)+'/100 · '+clock(a.end-a.start),'Errors '+a.errors+' · Safety blocks '+a.blocks+' · Coach replies '+a.hints,
    'Fault: '+cases[a.id][3],(a.phase==='complete'?'Repair: ':'Expected action: ')+cases[a.id][5],cases[a.id][6],a.phase==="complete"?debrief(a):"",a.reason,a.memo,
    ...(a.rig?.actions||[]),...a.notes.map(n=>clock(n.at-a.start)+' · '+n.phase+' · '+n.state+' · '+n.label+' · '+n.value)]
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain'}))
  link.download='ServiceTech-'+number(a.id)+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function progress(){
  const done=journal.filter(j=>j.phase==='complete'), unique=new Set(done.map(j=>j.id))
  show('progress','Progress',`<div class="result"><small>Practice & assessment</small><strong>${unique.size}<span> / ${ids.length}</span></strong>Distinct calls verified</div>
  ${row('Average completed score',done.length?Math.round(done.reduce((v,j)=>v+score(j),0)/done.length)+'%':'—')+row('Timed calls verified',done.filter(j=>j.exam).length)}
  <h3>Skills covered</h3>${[...new Set(ids.map(id=>cases[id][2]))].map(skill=>{
    const pool=ids.filter(id=>cases[id][2]===skill)
    return row(skill,pool.filter(id=>unique.has(id)).length+' / '+pool.length)
  }).join('')}
  <h3>Recent attempts</h3><p>Last 100 finished attempts on this browser.</p>${journal.map((j,i)=>b('report:'+i,cases[j.id][0]+' · '+(j.phase==='complete'?score(j)+'%':'Expired'),'file-text','option wide')).join('')||b('calls','Browse calls','clipboard-list','wide secondary')}`)
}
function probe(t){
  if(m.mode==='A')m.points=[t]
  else{
    if(m.points[1-m.active]===t)m.points[1-m.active]=null
    m.points[m.active]=t;m.active=1-m.active
  }
  if(s.power&&isolated(measured(m.mode,m.points))&&!closed()){s.blocks++;persist()}
  instrument('meter',true)
}
function scale(k){
  if(three)return three.scale(k)
  zoom=Math.max(1,Math.min(3,zoom*k));fit()
}
function action(cmd){
  const [a,v]=cmd.split(':')
  switch(a){
    case 'manualMeter':handsOn();break
    case 'quickMeter':instrument('meter',true);break
    case 'practice':practiceBench();break
    case 'studio':machinery(false,place,plant(s));studio(v,show,'lab/out.webp');break
    case 'sim':close();clearView();place=home();render();break
    case 'fanOn':s.fanOn=!s.fanOn;render();if(place!=='stat')part('board');break
    case 'clamp':if(panel==='manual'){hand.indoor=v==='in';handsOn();break}m.indoor=v==='in';m.mode='A';meterReset();instrument('meter',true);break
    case 'ampQuick':action('clamp:'+place);break
    case 'runAudio':case 'sound':
      sound=!sound
      machinery(sound,place,plant(s))
      header();scene()
      notify(!sound?'Sound off':!s.power?'Power isolated · restore power to run':!plant(s).call?'Standby · check thermostat and R power':place==='out'&&!plant(s).running?'Outdoor unit stopped · inspect fan and contactor':'Equipment audio enabled')
      break
    case 'drill':drill(Number(v));break
    case 'answer':drill(...v.split('-').map(Number));break
    case 'guide':guide();break
    case 'help':help();break
    case 'calls':calls();break
    case 'progress':progress();break
    case 'close':close();break
    case 'tool':instrument(v);break
    case 'place':clearView();place=v;scene();break
    case 'three':model();break
    case 'cover':three.cover();break
    case 'explode':three.explode();break
    case 'part':part(v);break
    case 'dismiss':hidePeek();break
    case 'points':hidePeek();points=!points;scene();break
    case 'full':full=!full;document.body.classList.toggle('focus',full);status();break
    case 'plus':scale(1.25);break
    case 'minus':scale(.8);break
    case 'reset':if(three)three.reset();else{dx=dy=0;zoom=1;fit()}break
    case 'map':selectMap(v);instrument('wiring');break
    case 'point':mapState.key=v;instrument('wiring');break
    case 'trace':{
      const test=route(v)
      if(test.mode){m={mode:test.mode,points:test.points,active:0};instrument('meter',true)}
      else if(test.tool==='sequence')sequence()
      else instrument(test.tool)
      break
    }
    case 'schematic':{
      const was=plant(s).call
      s.mode=v==='Off'?'Off':heatCall(s.id)?'Heat':'Cool'
      if(v==='Run')s.target=heatCall(s.id)?72:70
      if(!was&&plant(s).call)s.cycle++
      render();instrument('wiring');break
    }
    case 'set':case 'hvac':{
      const was=plant(s).call
      if(a==='set')s.target=Math.max(50,Math.min(90,s.target+Number(v)))
      else s.mode=v
      if(!was&&plant(s).call)s.cycle++
      render();break
    }
    case 'capSafety':isolation(true);break
    case 'capOff':if(s.power)action('toggle');part('cap');break
    case 'power':isolation();break
    case 'toggle':if(s.rig&&s.phase==='test')return diagnosis();s.power=!s.power;meterReset();close();render();notify(s.power?'System restored':'Isolation complete · zero energy verified');break
    case 'test':case 'mode':m.indoor=place==='in';m.mode=v;meterReset();instrument('meter',true);break
    case 'lead':m.active=Number(v);instrument('meter',true);break
    case 'pin':probe(v);break
    case 'hose':connections=connections.includes(v)?connections.filter(x=>x!==v):[...connections,v];instrument('gauges');break
    case 'currentSeq':case 'sequence':sequence();break
    case 'demoSeq':sequence(true);break
    case 'save':save(v);break
    case 'notes':notes();break
    case 'memo':s.memo=$('memo').value.trim();persist();work();close();break
    case 'coach':tutor();break
    case 'ask':ask(v);break
    case 'diagnose':diagnosis();break
    case 'finish':finish(true);break
    case 'report':report(journal[Number(v)]);break
    case 'export':download();break
    case 'ai':aiReview();break
    case 'new':
      if(!closed()&&(s.exam||s.notes.length||s.memo||s.phase==='verify'||s.hints||s.blocks||s.errors))
        show('confirm','Replace current call?',`<p>This will discard your current work order and its unsaved progress.</p>${b('begin:'+v,'Replace call','refresh-cw','primary wide')+b('close','Keep working','','secondary wide')}`)
      else begin(v)
      break
    case 'begin':begin(v);break
  }
}
document.addEventListener('click',e=>{
  const cmd=e.target.closest('[data-act]')?.dataset.act
  if(!cmd)return
  if(s.exam&&!closed()&&!timeLeft(s)){finish(false);return}
  action(cmd);tick()
  if(sound&&panel!=='studio'&&panel!=='playback')machinery(true,place,plant(s))
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open){if(peek)hidePeek();else if(full)action('full')}
})
modal.addEventListener('dragstart',e=>{
  if(e.target.dataset.lead!==undefined)e.dataTransfer.setData('text/plain',e.target.dataset.lead)
})
modal.addEventListener('dragover',e=>{if(e.target.dataset.pin)e.preventDefault()})
modal.addEventListener('drop',e=>{
  const v=e.dataTransfer.getData('text/plain')
  if(e.target.dataset.pin&&['0','1'].includes(v)){e.preventDefault();m.active=Number(v);probe(e.target.dataset.pin)}
})
let drag
$('scene').onpointerdown=e=>{
  if(three||place==='stat'||e.target.closest('button'))return
  drag=[e.clientX-dx,e.clientY-dy];$('scene').setPointerCapture(e.pointerId)
}
$('scene').onpointermove=e=>{if(drag){dx=e.clientX-drag[0];dy=e.clientY-drag[1];fit()}}
$('scene').onlostpointercapture=()=>drag=null
$('scene').addEventListener('wheel',e=>{
  if(three||place==='stat'||innerWidth<850)return
  e.preventDefault();scale(e.deltaY>0?.91:1.1)
},{passive:false})
render()
if(location.hash==='#tools3d')practiceBench(true)
if(location.hash==='#meter')handsOn()
if(location.hash==='#outdoor')action('place:out')
if(location.hash==='#recovery')action('practice')
if(location.hash==='#thermostat')action('place:stat')
if(location.hash==='#sequence')sequence(true)
if(location.hash==='#residential')calls()
if(location.hash==='#academy')action('studio:home')
document.addEventListener('visibilitychange',()=>{
  if(panel==='playback'&&document.hidden)stopPlayback()
  if(sound&&panel!=='studio'&&panel!=='playback')machinery(!document.hidden,place,plant(s))
})
if(!mobile&&'serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
}
