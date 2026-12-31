import {b,ib,icon,row,esc,$} from '../lab/ui.js'
import {newJob,ptCalculation,complaint,dispatch,read,step,round,log,labels,verified,repair,canRepair,total,score,faults} from './system.js'
import {freshMeter,manualMeter} from '../lab/dmm.js'
import {wiring,mapState,route,selectMap} from '../lab/maps.js'
import {recovery} from '../lab/recovery.js'
import {leavePad} from '../lab/pad.js'
import * as audio from './sound.js'
import * as desk from './desk.js'
import {advice,conversation,localQuestion} from './mentor.js'
import {makeView} from './view.js'

const load=(key,base)=>{try{return JSON.parse(localStorage.getItem('stPro2-'+key))??base}catch{return base}}
let s=load('job',null),jobs=load('career',[]),speed=3,playing=true,topic='',hand=freshMeter(),live,season=false,proposed,reportJob,toastId
if(!s)s=step(newJob(),18)
// Migrate saved v9.0 inspection windows. Zero means the internals are visible.
for(const k of ['in','out'])if(s.cutaway?.[k])s.panels[k]=0
delete s.cutaway
let suspended
const modal=$('modal')
const get=()=>({s,p:read(s),playing,speed})
const view=makeView(get,action,notify)
function notify(t){
 if(modal.open&&$('alertLine')){$('alertLine').textContent=t;$('alertLine').scrollIntoView({block:'nearest'});return}
 clearTimeout(toastId);$('toast').textContent=t;$('toast').classList.add('show')
 toastId=setTimeout(()=>$('toast').classList.remove('show'),3300)
}
function persist(){
 if(s.demo)return
 try{localStorage.setItem('stPro2-job',JSON.stringify(s))}
 catch{$('toast').textContent='Storage full. Export your service report.';$('toast').classList.add('show')}
}
function show(type,title,content,large=false){
 if(topic==='rig'&&type!=='rig')leavePad()
 topic=type
 modal.className=large?'large':''
 modal.innerHTML='<div class="modal-head"><h2 id="modalTitle">'+title+'</h2>'+ib('close','x','Close')+'</div><div class="body">'+content+'<div id="alertLine" role="status"></div></div>'
 if(!modal.open)modal.showModal()
 modal.querySelector('.body').scrollTop=0
}
function close(){leavePad();live=null;topic='';modal.close();persist();rail()}
modal.oncancel=e=>{e.preventDefault();close()}
modal.onclick=e=>{if(e.target===modal){
 const a=modal.getBoundingClientRect()
 if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)close()
}}
const tools=[['meter','Meter','zap'],['manifold','Manifold','gauge'],['air','Airflow','wind'],['temp','Probes','thermometer'],['map','Schematics','network'],['trends','Trends','chart-line'],['kit','Service','wrench'],['work','Job','clipboard-list']]
function nav(){
 $('mainNav').innerHTML=b('dispatch','Dispatch','clipboard-list','','aria-label="Dispatch"')+b('career','Career','award','','aria-label="Career"')+'<a href="mobile.html?v=8.4" aria-label="Classic simulator">'+icon('layers-3')+'Classic</a><button type="button" data-act="sound" id="soundControl"></button>'+ib('help','circle-help','How to play')
 audio.showSound()
 $('kit').innerHTML=tools.map(([cmd,title,ic])=>b(cmd,title,ic)).join('')
}
function rail(){
 $('order').innerHTML=desk.order(s)
 sync()
}
function sync(){
 const p=read(s)
 view.refresh()
 $('elapsed').textContent=(s.exam?'Remaining ':'')+desk.duration(s.exam?Math.max(0,900-s.elapsed):s.elapsed)
 if($('lesson'))$('lesson').innerHTML=desk.lesson(s,p)
 $('roomRead').innerHTML=row('Room / setpoint',round(s.inside)+' / '+s.target+' °F')+row('System',s.power?s.mode:'Isolated')
 $('eventLog').innerHTML=s.events.slice(0,3).map(e=>row(desk.duration(e.t),s.exam&&!s.finished?'State changed':e.text)).join('')
 if(topic==='manual'&&live){
   Object.assign(live.sample,p)
   live.refresh?.()
 }
 if($('readings'))$('readings').innerHTML=desk.sensors(s,p,topic)
 if($('inspectValue'))$('inspectValue').textContent=p.values[$('inspectValue').dataset.key]
 if($('chart'))$('chart').innerHTML=desk.history(s,p)
 if(topic==='cycle'||topic==='map'&&mapState.page==='flow'){
   const content=document.createElement('template')
   content.innerHTML=desk.loop(p)
   const current=modal.querySelector('.circuitView')
   if(current){
     current.replaceWith(content.content.firstElementChild)
     if(topic==='cycle')$('lineTemps').textContent=p.running?p.suction+' / '+p.liquid+' °F':'—'
   }else if($('flowPanel'))$('flowPanel').replaceChildren(content.content)
 }
 if($('proofRead'))$('proofRead').innerHTML=row('Operating state',p.stage)+row('Airflow',p.flow+' CFM')+row('Temperature difference',Math.abs(p.delta)+' °F')+(s.heat?'':row('SH / SC',p.running?p.sh+' / '+p.sc+' °F':'—'))
 if(topic==='rig'&&s.rig&&$('pumpTrace'))updateRecovery()
 audio.update(s,p,view.place(),playing)
}
function boot(){
 playing=!s.finished
 if(playing)audio.resume()
 nav();view.command('start',s.heat?'in':'out');rail();persist()
}
function hide(){persist();audio.silence()}
function reveal(){audio.resume();sync()}
document.addEventListener('visibilitychange',()=>document.hidden?hide():reveal())
window.addEventListener('pagehide',hide)
window.addEventListener('pageshow',e=>{if(e.persisted)reveal()})
setInterval(()=>{
 if(document.hidden||s.finished)return
 if(playing||s.exam)s.elapsed++
 if(s.exam&&s.elapsed>=900){s.expired=true;finish();return}
 if(playing)step(s,speed)
 sync()
 if(s.elapsed%4===0)persist()
},1000)

function openMeter(type,mode){
 if(type)hand=freshMeter(type)
 if(mode)hand.mode=mode
 hand.indoor=view.place()==='in'
 live={sample:read(s)}
 manualMeter(s,hand,show,()=>{s.blocks++;persist()},live)
}
function openTool(type){
 const titles={manifold:'Digital manifold',air:'Airflow & pressure',temp:'Temperature probes',heat:'Ignition monitor'}
 show(type,titles[type],desk.tool(s,type));sync()
}
function inspect(k){
 if(k==='disconnect')return action('power')
 if(k==='ports')return action('manifold')
 if(k==='evap')return action('cycle')
 if(k==='sequence')return action('heat')
 if(k==='draft')return action('air')
 if(['board','contact','cap'].includes(k))return openMeter(k)
 if(!labels[k])return
 if(k==='fuse'&&s.power)return action('power')
 const more={vent:b('meter:blower','Blower capacitor','zap','secondary wide')+b('air','Measure airflow','wind','secondary wide'),fan:b('meter:cap','Fan capacitor','zap','secondary wide'),filter:b('air','Check filter loss','wind','secondary wide'),pan:b('meter:board','Check control voltage','zap','secondary wide')}
 show('inspect',labels[k],'<small>Field inspection</small><div class="data"><h3 id="inspectValue" data-key="'+k+'"></h3></div>'+b('save:'+k,'Log inspection','plus','primary wide')+(more[k]||''))
 sync()
}
function reference(heat){
 if(s.exam&&!s.finished)return notify('Finish the assessment before opening a reference run.')
 close()
 if(!s.demo)suspended={job:s,playing,speed,hand}
 s=newJob({ids:[],heat})
 s.demo=true
 speed=3;hand=freshMeter()
 boot();window.scrollTo(0,0)
}
function resume(){
 if(!suspended)return
 close()
 s=suspended.job;hand=suspended.hand;speed=suspended.speed
 boot();playing=suspended.playing;suspended=null
 if(['#heat','#cool'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)
 view.controls();sync()
}
function showWork(){
 if(s.demo)return show('reference','Reference run',desk.referenceTools(s))
 show('work','Work order #'+s.number,'<h1>'+complaint(s).title+'</h1><p>“'+complaint(s).complaint+'”</p>'+b('interview','Ask the customer','message-square-text','secondary wide')+b(s.finished?'report':'repair',s.finished?'Open report':'Diagnose & repair','wrench','primary wide')+b('notes','Evidence · '+s.notes.length,'notebook-pen','secondary wide')+b('mentor','Field coach','headset','secondary wide',s.exam&&!s.finished?'disabled':'')+b('spec','Equipment targets','book-open','secondary wide')+b('dispatch','New dispatch','clipboard-list','secondary wide'))
}
function power(){
 if(s.rig)return action('continue')
 show('power','Safety station','<small>Simulation only</small><p>'+(s.power?'The virtual safety procedure isolates both electrical feeds, checks the tester, proves absence of voltage and discharges stored energy before component testing.':'The virtual rig is locked out. Restore power to resume the simulation. Open views stay open. The lab simulates secured guards and active interlocks during operation.')+'</p>'+b('toggle',s.power?'Run virtual isolation':'Restore power & run',s.power?'lock':'lock-open','primary wide')+'<p>Real service requires qualified personnel and equipment-specific safety procedures.</p>')
}
function diagnose(){
 if(s.demo)return showWork()
 if(s.finished)return action('report')
 if(s.rig)return action('continue')
 show('repair','Diagnosis & verification',desk.repairPanel(s,read(s)))
 $('reason').oninput=e=>{s.question=e.target.value}
 $('cause').onchange=e=>{
   const f=faults[e.target.value]
   $('estimate').innerHTML=f?row(f.repair,'$'+f.cost):''
 }
 sync()
}
function apply(k){
 s.summary+=(s.summary?'\n':'')+faults[k].cause+' — '+s.question
 if(s.rig)s.serviceLog=[...s.rig.actions]
 s.question='';repair(s,k);persist();close()
 notify('Repair recorded. Restore power to verify performance.')
}
function doRepair(){
 const k=$('cause').value
 if(!k)return notify('Choose a diagnosis first.')
 if(s.question.trim().length<5)return notify('Add your diagnostic reasoning before proceeding.')
 const error=canRepair(s,k)
 if(error){persist();return notify(error)}
 if(['charge','restriction','over'].includes(k)){
   s.service=k;s.rig={three:true,extra:s.extra,actions:[]}
   persist();return runRig()
 }
 apply(k)
}
function runRig(){
 if(!s.rig)return
 recovery('lab/out.webp',s,show,persist,()=>apply(s.service))
 sync()
}
function updateRecovery(){
 const r=s.rig,step=r.step
 const btn=document.querySelector('#advanceRig button')
 const wait=Number(btn.dataset.until)
 const age=Math.max(0,(Date.now()-r.since)/1000)
 let text=''
 if(r.stage===1&&step===5)text=Date.now()<wait?'Pressure hold in progress…':'Hold passed · no simulated loss'
 if(r.stage===2&&step===4)text='Pump running · '+Math.round(350+18000*Math.exp(-age/.65))+' µm'
 if(r.stage===2&&step===5)text='Isolated decay · '+Math.round(410-60*Math.exp(-age/1.2))+' µm'
 if(r.stage===0&&step===10)text='Recovered · '+Math.min(r.mass-2,Math.floor(age*22))+' oz'
 if(r.stage===3&&step===10)text='Transferred · '+Math.min(104+s.extra,Math.floor(age*24))+' oz'
 $('pumpTrace').textContent=text
 if(wait){
   if(!btn.dataset.pair)btn.disabled=Date.now()<wait
   if($('padMass'))$('padMass').textContent=text
 }
}
function finish(){
 s.finished=true;playing=false;audio.silence()
 if(!s.expired){s.verified=true;log(s,'proof')}
 jobs.unshift(JSON.parse(JSON.stringify(s)));jobs=jobs.slice(0,40)
 try{localStorage.setItem('stPro2-career',JSON.stringify(jobs))}catch{}
 close();action('report')
}
function download(){
 const j=reportJob
 const text=['ServiceTech Pro · Training report','#'+j.number+' · '+desk.address(j),j.expired?'Expired':'Verified','Score '+score(j)+'/100','Time '+desk.duration(j.elapsed),'Diagnostic visit $95',...j.fixed.map(k=>faults[k].repair+' $'+faults[k].cost),'Estimate $'+total(j),j.summary,...(j.serviceLog||[]),'',...j.notes.map(n=>desk.duration(n.t)+' '+labels[n.k]+' · '+n.value+(n.valid?'':' (observation)'))].join('\n')
 const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}))
 const a=document.createElement('a');a.href=url;a.download='ServiceTech-'+j.number+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function mentor(){
 if(s.exam&&!s.finished)return
 show('mentor','Field coach',conversation(s))
 $('coachForm').onsubmit=e=>{e.preventDefault();ask($('question').value,$('ai')?.checked)}
 modal.querySelector('.body').scrollTop=1e5
}
async function ask(q,ai=false){
 if(!q.trim()||s.exam&&!s.finished)return
 const job=s
 const reply=advice(s,q,read(s))
 if(!s.finished)s.assists++
 const item=[q,ai?'Consulting the installed model…':reply]
 s.chat.push(item);mentor();persist()
 if(ai){
   item[1]=await localQuestion(job,q,reply)
   if(job===s&&topic==='mentor'){mentor();persist()}
 }
}
function showCalculation(){
 show('calculate','R-410A calculator',desk.calculator())
 function calculate(){
   const side=$('ptSide').value,line=$('ptLine').valueAsNumber
   const {sat,diff,min,max}=ptCalculation(side,$('ptPressure').valueAsNumber,line)
   const bubble=side==='bubble'
   $('ptResult').innerHTML=sat==null?'<p>Enter both values. Pressure range '+Math.ceil(min)+' to '+Math.floor(max)+' psig.</p>':
     row(bubble?'Bubble point':'Dew point',sat.toFixed(2)+' °F')+
     row(bubble?'Subcooling':'Superheat',(bubble?sat.toFixed(2)+' − '+line:line+' − '+sat.toFixed(2))+' = '+diff.toFixed(2)+' °F')
 }
 for(const id of ['ptPressure','ptLine','ptSide'])$(id).oninput=calculate
 calculate()
}
function schematic(){
 show('map','System schematics',wiring({...s,id:s.heat?'igniter':'charge'},read(s)))
}
function choose(job){
 proposed=job
 show('confirm','Accept new call?',`<p>${s.finished?'Your last report is saved in Career.':'This will replace your unfinished job and its measurements.'}</p>`+b('accept','Accept dispatch','clipboard-check','primary wide')+b('dispatch','Back to dispatch','','secondary wide'))
}
function serviceKit(){
 show('kit','Service tools',ticketList()+b('power',s.power?'Isolate power':'Restore power','circle-power','secondary wide')+b('repair','Diagnose & repair','wrench','primary wide')+b('practice','3D service practice','move-3d','secondary wide')+'<p>Practice opens the independent service pad. Work-order recovery starts after an approved refrigerant repair.</p>')
}
function ticketList(){
 return [['heat','Ignition monitor','Flame signal and safety sequence'],['part:fuse','Control fuse','Isolated test'],['part:pan','Condensate safety','Check water level'],['part:vent','Indoor blower','Inspect airflow and motor'],['part:filter','Filter','Inspect return air path'],['part:fan','Outdoor fan','Check rotation'],['part:coil','Condenser','Inspect fins'],['part:leakTest','Leak detector','Survey liquid joint']].map(a=>desk.ticket(...a)).join('')
}
function action(cmd){
 const [a,v]=cmd.split(':')
 if(s.finished&&['save','fix','verify','toggle','advance','restart','set','hvac','bolt','cover','fanOn','continue'].includes(a))return action('report')
 if(['where','walk','move','zoom','home','spots'].includes(a)){
   view.command(a,v);sync();return
 }
 switch(a){
 case 'close':return close()
 case 'work':return showWork()
 case 'kit':return serviceKit()
 case 'practice':persist();location.href='mobile.html?v=8.4#tools3d';return
 case 'help':return show('help','A service call from start to finish','<small>ServiceTech Pro 9.1</small><p>Tap Sound to hear equipment in the selected view. A paused or isolated system is quiet. If playback is interrupted, tap Retry.</p><p>Ask the customer what happened. Use white markers or tap components in 3D. Inside view lets you watch the system running. For bolt practice show the cover, isolate power and tap the hex heads. Restore power to run in the same view. Drag the view, zoom in or move sideways.</p><p>Use Meter for manual probes and Service for visual checks. Log at least two relevant measurements. For isolated tests use the safety station first.</p><p>Open Job → Diagnose & repair. After a repair, restore power, run the system and verify its performance. A second fault may still be present.</p><p>The clock runs at 3× initially. Speed changes simulated time only. Assessments use 15 minutes of visible browser time. Values, isolation steps and estimates are illustrative.</p>'+b('spec','Training targets','book-open','secondary wide'))
 case 'spec':return show('spec','Equipment reference','<small>Training fixture · 3 ton TXV</small>'+[
 ['Charge','6 lb 8 oz + '+s.extra+' oz line'],['SH / SC','8–12 °F each'],['Airflow','1,200 CFM'],['External static','≤ 0.50 in. w.c.'],['Filter loss','≤ 0.15 in. w.c.'],['Cooling split','16–22 °F'],['Heating rise','35–55 °F'],['Dual run','45/5 µF ±6%'],['Blower capacitor','10 µF ±6%'],['Coil resistance','15–20 Ω'],['Compressor RLA','16 A'],['Draft closes','≤ −0.90 in. w.c.'],['Flame proof','≥ 1 µA'],['Cold igniter','40–90 Ω']].map(a=>row(...a)).join('')+'<p>Use the actual manufacturer data for real equipment. Targets here describe this particular simulation.</p>')
 case 'reference':return reference(v==='heat')
 case 'resume':return resume()
 case 'stage':{
   if(!s.demo)return
   close();playing=false
   const initial=read(s).stage
   for(let i=0;i<90;i++){
     step(s)
     if(initial!==read(s).stage){
       if(read(s).v.stage==='igniter')step(s,10)
       break
     }
   }
   break
 }
 case 'dispatch':show('dispatch','Dispatch',desk.dispatchMenu(s));$('jobList').innerHTML=desk.jobList(season);return
 case 'season':season=v==='heat';$('jobList').innerHTML=desk.jobList(season);return
 case 'job':return choose(newJob({heat:season,ids:[v],seed:s.number-6099}))
 case 'random':return choose(dispatch(season,+v===4?2:+v,s.number-6099,+v===4))
 case 'accept':if(s.demo)resume();close();s=proposed;hand=freshMeter();speed=3;boot();return
 case 'career':return show('career','Career',desk.career(jobs))
 case 'report':reportJob=v===undefined?s:jobs[+v];return show('report','Service report',desk.report(reportJob))
 case 'download':return download()
 case 'mentor':return mentor()
 case 'hint':return ask({next:'What should I check next?',read:'Explain my last reading',charge:'Explain subcooling and superheat'}[v])
 case 'interview':return show('interview',desk.customer(s),desk.interview(s))
 case 'ask':s.asked??=[];s.asked.push(+v);persist();return action('interview')
 case 'notes':return show('notes','Evidence log',desk.recorded(s))
 case 'sound':
   audio.toggle(notify)
   break
 case 'speed':speed=speed===3?10:speed===10?1:3;break
 case 'pause':
   if(s.finished)return reference(s.heat)
   playing=!playing;break
 case 'part':return inspect(v)
 case 'meter':return openMeter(v)
 case 'quickMeter':return show('quick','Test locations',[['contact','Contactor','L1/L2 · T1/T2 · A1/A2'],['board','Furnace board','X1 · R · G · Y · W · C'],['cap','Dual capacitor','C · FAN · HERM'],['blower','Blower capacitor','B1 · B2'],['igniter','Igniter','H1 · H2']].map(([k,t,d])=>desk.ticket('meter:'+k,t,d)).join(''))
 case 'clamp':openMeter(undefined,'A');if((v==='in')!==hand.indoor){hand.indoor=v==='in';manualMeter(s,hand,show,()=>s.blocks++,live)}return
 case 'tool':return schematic()
 case 'map':if(v)selectMap(v);return schematic()
 case 'point':mapState.key=v;if(topic==='cycle')return openTool(['lines','split'].includes(v)?'temp':v==='air'?'air':'manifold');return schematic()
 case 'trace':{
   const t=route(v)
   if(t.mode==='A')return action('clamp:out')
   if(t.mode)return openMeter(['cap','herm'].includes(v)?'cap':v==='blowerCap'?'blower':v==='hsi'?'igniter':['heat','control','float','demand','green','source'].includes(v)?'board':'contact',t.mode)
   return openTool(t.tool==='sequence'?'heat':t.tool==='gauges'?'manifold':t.tool)
 }
 case 'calculate':return showCalculation()
 case 'cycle':show('cycle','Refrigerant path','<div id="flowPanel"></div>');sync();return
 case 'trends':show('trends','Operating history','<div id="chart"></div>');sync();return
 case 'air':case 'temp':case 'manifold':case 'heat':return openTool(a)
 case 'connect':case 'valve':{
   const m=s.metered
   if(a==='valve'&&!m[v==='blue'?'low':'high'])return notify('Connect the corresponding hose first.')
   if((v==='low'&&m.blue)||(v==='high'&&m.red))return notify('Close the matching sensor valve before disconnecting.')
   m[v]=!m[v];persist();return openTool(topic)
 }
 case 'save':{
   const valid=log(s,v)
   close();notify(valid?'Logged · '+labels[v]:'Observation only. Check demand, airflow or stabilization.');return
 }
 case 'power':case 'capSafety':return power()
 case 'toggle':
   if(s.rig)return runRig()
   s.power=!s.power
   hand.tips=[]
   if(s.power){
     playing=true
     // Keep a fully open inspection view. Secure any partially loosened cover.
     for(const k of ['in','out'])if(s.panels[k])s.panels[k]=4
     s.screws={}
   }
   step(s)
   close()
   view.panel()
   notify(!s.power?'Power isolated · stored energy released':!read(s).board?'Power restored · check the 24 V circuit':!read(s).call?'Power restored · check the thermostat for demand':'Running simulation · safety guards secured')
   break
 case 'cover':{
   const k=view.place()
   if(!s.power&&s.panels[k])return action('bolt')
   s.panels[k]=s.panels[k]?0:4
   if(s.screws)delete s.screws[k]
   view.panel()
   notify(s.panels[k]?'Panel visible · isolate to remove bolts':'Inside view · simulated interlocks active')
   break
 }
 case 'bolt':{
   if(s.power)return power()
   const k=view.place()
   const screws=s.screws?.[k]??[0,1,2,3].slice(0,s.panels[k])
   const index=v===undefined?screws.length-1:screws.indexOf(+v)
   if(index<0)return
   screws.splice(index,1)
   s.screws??={};s.screws[k]=screws
   s.panels[k]=screws.length
   view.panel()
   notify(s.panels[k]?s.panels[k]+' bolts remaining':'Panel removed · restore power to watch the simulation')
   break
 }
 case 'set':s.target=Math.max(50,Math.min(90,s.target+Number(v)));step(s);break
 case 'fanOn':s.fanOn=!s.fanOn;step(s);if(topic==='manual')openMeter();break
 case 'hvac':case 'schematic':s.mode=v==='Off'?'Off':s.heat?'Heat':'Cool';step(s);if(topic==='map')schematic();break
 case 'restart':if(!s.heat)return notify('Choose a heating dispatch first.');if(!s.power)return power()
   s.power=false;step(s);s.power=true;s.mode='Heat';playing=true;step(s);break
 case 'repair':return diagnose()
 case 'continue':return runRig()
 case 'fix':return doRepair()
 case 'advance':if(!s.power)return notify('Restore power first.');step(s,90);break
 case 'verify':
   if(!verified(s))return notify('Performance is outside the training targets. Check demand, allow startup time and investigate remaining faults.')
   finish();return
 }
 view.controls();sync();persist()
}
// A touch on the equipment canvas may never produce a click on mobile Safari.
document.addEventListener('pointerup',e=>{
 if(!e.target.closest('[data-act="sound"]'))audio.gesture()
})
document.addEventListener('click',e=>{
 const cmd=e.target.closest('[data-act]')?.dataset.act
 if(cmd!=='sound')audio.gesture()
 if(cmd){if(cmd!=='sound')audio.click();action(cmd)}
})
boot()
if(location.hash==='#dispatch')action('dispatch')
if(['#heat','#cool'].includes(location.hash))reference(location.hash==='#heat')
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(e=>console.warn('Offline cache unavailable',e))
