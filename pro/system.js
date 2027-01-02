import {createSession,tick,furnaceVisual,measureMicroamps} from '../lab/core/engine.js'
import {pressure,cases,isolated,names,pairs} from '../lab/plant.js'

import {saturationTempF,tableRange,saturationPressurePsig} from '../lab/core/refrigerant.js'
export function ptCalculation(side,psig,line){
 const id='R-410A',range=tableRange(id)
 const min=saturationPressurePsig(id,range.minF,side),max=saturationPressurePsig(id,range.maxF,side)
 if(!Number.isFinite(line)||!Number.isFinite(psig)||psig<min||psig>max)return {min,max}
 const sat=saturationTempF(id,psig,side)
 return {sat,diff:side==='bubble'?sat-line:line-sat}
}
export function complaint(s,id=s.original[0]){
 if(s.heat&&id==='drain')return {title:'Heating controls dark',complaint:'The thermostat went dark. There’s water in the safety pan under the indoor coil.'}
 if(id==='draft')return {title:'Heat never lights',complaint:'I hear a small fan run, then it stops. The burners never light.'}
 if(s.heat&&id==='leak')return {title:'Cold bedrooms',complaint:'The furnace heats the downstairs but the upstairs bedrooms stay cold.'}
 if(s.heat&&id==='filter')return {title:'Heat cuts out',complaint:'The air gets hot for a minute, then turns cool. I barely feel air upstairs.'}
 return faults[id]
}
const costs={charge:685,fan:185,coil:145,contact:235,restriction:590,drop:165,igniter:235,draft:265,filter:45,drain:135,blower:145}
export const faults={}
for(const [key,cost] of Object.entries(costs)){
 const [title,complaint,,cause,tests,repair]=cases[key]
 faults[key]={title,complaint,cause,tests:tests.split(' '),repair,cost}
}
faults.charge.tests=['air','gauges','leakTest']
faults.restriction.tests=['air','gauges','lines']
faults.fan.tests=['fan','cap']
faults.contact.tests=['coilV','ohm']
faults.drop.tests=['demand','coilV']
Object.assign(faults,{
 sensor:{title:'Heat starts and stops',complaint:'The burners light for a second, go out and try again. Then the furnace gives up.',cause:'Contaminated flame sensor',tests:['signal','sequence'],repair:'Service flame rod and check grounding',cost:175},
 leak:{title:'Hot bedrooms',complaint:'Some rooms are hot even when cold air comes through the vents downstairs.',cause:'Leaking supply duct',tests:['delivery','air'],repair:'Seal and reinsulate supply joint',cost:275},
 over:{title:'High power bills',complaint:'Cooling costs jumped right after the last refrigerant service.',cause:'Excess refrigerant charge',tests:['air','coil','gauges','amps'],repair:'Recover and weigh in the specified charge',cost:460},
 fuse:{title:'Dead controls',complaint:'The display went black after an issue with the thermostat wiring.',cause:'Open control fuse',tests:['source','fuseV','fuseOhm','cableRC'],repair:'Correct the rubbed control wire and replace fuse',cost:160},
 motor:{title:'Noisy heat startup',complaint:'The furnace clicks and hums but never lights.',cause:'Seized draft inducer',tests:['inducerA','draft'],repair:'Replace draft inducer assembly',cost:620}
})
// Report a symptom that can actually be observed when other faults mask it.
export const priority=['drain','fuse','motor','draft','igniter','sensor','drop','contact','fan','blower','filter','leak','coil','restriction','charge','over']
export const pool=heat=>heat?['sensor','igniter','draft','motor','filter','drain','fuse','leak']:['charge','fan','blower','filter','coil','contact','restriction','drop','drain','over','leak','fuse']
const conductors=['R','G','Y','W','C']
const cablePairs={}
for(const [i,a] of conductors.entries())for(const b of conductors.slice(i+1))cablePairs['cable'+a+b]='Isolated cable '+a+'–'+b
export const labels={...names,...cablePairs,float:'Float drop X1–F1',delivery:'Duct delivery',fuse:'Board fuse',signal:'Flame signal',leakTest:'Leak survey',proof:'Return to service'}
export const unitOf=k=>k.startsWith('cable')?'Ω':k==='feedV'?'VAC':Object.keys(pairs).find(m=>pairs[m][k])||''
export const round=v=>Math.round(v*10)/10
const limit=(x,a,b)=>Math.min(b,Math.max(a,x))
const lag=(x,end,seconds)=>x+(end-x)*(1-Math.exp(-1/seconds))
const engineIds={sensor:'dirty_flame_sensor',igniter:'open_igniter',draft:'pressure_switch_open',motor:'failed_inducer'}
export function newJob({ids=['blower'],heat=false,level='Apprentice',seed=0,exam=false}={}){
 const outside=(heat?32:93)+seed%7,inside=heat?64:79
 const startTemp=(outside+inside)/2
 return {number:6100+seed,level,exam,heat,ids:[...ids],original:[...ids],fixed:[],outside,inside,mode:heat?'Heat':'Cool',target:heat?71:72,power:true,fanOn:false,
  furnace:createSession({equipmentId:'furnace-80',faultIds:[]}),age:0,elapsed:0,low:startTemp,high:startTemp,sh:0,sc:0,headTrip:false,ice:0,temp:outside,run:0,supply:inside,
  cycle:0,seen:false,stage:'Standby',history:[],notes:[],chat:[],assists:0,errors:0,blocks:0,events:[],metered:{},panels:{out:0,in:0},lastSignal:0,limit:0,
  started:Date.now(),extra:seed%2?12:8,question:'',summary:'',verified:false,finished:false}
}
export function dispatch(heat,n,seed,exam=false){
 const available=pool(heat)
 const ids=[]
 for(let i=0;i<n;i++){
   const options=available.filter(k=>!ids.includes(k)&&!(ids.some(f=>['charge','restriction','over'].includes(f))&&['charge','restriction','over'].includes(k)))
   ids.push(options[Math.floor(Math.random()*options.length)])
 }
 ids.sort((a,b)=>priority.indexOf(a)-priority.indexOf(b))
 return newJob({heat,ids,seed,level:['Apprentice','Technician','Master'][n-1],exam})
}
function controls(s){
 const has=k=>s.ids.includes(k)
 const board=s.power&&!has('drain')&&!has('fuse')
 const call=board&&(s.heat?s.mode==='Heat'&&s.inside<s.target-.4:s.mode==='Cool'&&s.inside>s.target+.4)
 const cool=call&&!s.heat
 const coilV=cool?has('drop')&&Math.floor(s.age/35)%2===0?15.4:25.6:0
 const closed=coilV>=20&&!has('contact')
 const running=closed&&!s.headTrip
 const fan=running&&!has('fan')
 const v=furnaceVisual(s.furnace)
 const blower=board&&(s.fanOn||cool||s.heat&&v.blower)&&!has('blower')
 const flow=blower?Math.round((has('filter')?706:1200)*(1-.63*s.ice)):0
 const delivery=Math.round(flow*(has('leak')?.58:.97))
 return {board,call,cool,closed,coilV,running,fan,blower,flow,delivery,v,has}
}
export function step(s,n=1){
 for(let i=0;i<n;i++){
   s.age++
   let {board,call,has}=controls(s)
   if(s.heat){
     const h=s.furnace
     h.faultIds=s.ids.map(f=>engineIds[f]).filter(Boolean)
     h.disconnectClosed=board;h.indoorF=s.inside;h.setpoint=s.target
     h.mode=call&&!s.limit?'heat':'off'
     s.furnace=tick(h,1)
     if(s.limit)s.limit--
     const energized=['igniter','gas'].includes(s.furnace.furnaceStage)
     s.ember=energized?furnaceVisual(s.furnace).igniterHeat:Math.max(0,(s.ember||0)-1/8)
     if(s.furnace.furnaceStage==='inducer')s.lastDraft=has('motor')?0:-1.25
     if(s.furnace.flame){
       s.lastSignal=measureMicroamps(s.furnace,'FS','FS-GND').value||0
     }
   }
   const {v,running,fan,flow,delivery,closed}=controls(s)
   if(!closed)s.headTrip=false
   s.run=running?s.run+1:0
   const load=flow/1200
   const charge=has('charge'),restricted=has('restriction'),over=has('over')
   const starved=charge||restricted
   // Reduced-order coil approach temperatures and line response in °F.
   const equal=(s.outside+s.inside)/2
   const evap=s.inside-37-28*(1-load)-(starved?8:0)+(over?2:0)
   const cond=s.outside+18+(!fan?58:0)+(has('coil')?19:0)+(over?13:0)-(starved?8:0)-5*(1-load)
   s.low=lag(s.low,running?evap:equal,running?8:29)
   s.high=lag(s.high,running?cond:equal,running?11:29)
   s.sh=lag(s.sh,running?(starved?28:10)*(.55+.45*load):0,8)
   s.sc=lag(s.sc,running?charge?1.6:restricted?19:over?22:10:0,9)
   s.temp=lag(s.temp,running?s.high+31+(starved?38:0)+(fan?0:36):s.outside,29)
   if(running&&s.high>=150){s.headTrip=true;s.high=150}
   s.ice=limit(s.ice+(running&&s.low<32?(32-s.low)/1400:-(flow?.012:.003)),0,1)
   const capacity=(starved?.53:over?.86:1)*(has('coil')?.74:1)*(.25+.75*load)*(1-.43*s.ice)
   // Metal stores heat before the fan comes on and during the fan off-delay.
   s.exchanger=lag(s.exchanger||0,v.flame?1:0,v.flame?8:15)
   const sensible=running? -24624*capacity:57024*s.exchanger
   s.supply=lag(s.supply,flow?s.inside+sensible/(1.08*flow):s.inside,6)
   if(s.heat&&v.stage==='run'&&s.supply-s.inside>65&&!s.limit){
     s.limit=65
     s.furnace.flame=false
     s.furnace.furnaceStage='shutdown'
     s.furnace.furnaceTimer=0
   }
   // Delivered sensible energy minus envelope load, with lumped building mass.
   const gain=(s.outside-s.inside)*360+1.08*delivery*(s.supply-s.inside)
   s.inside+=gain/(2200*3600)
   const p=read(s)
   if(s.stage!==p.stage){
     s.stage=p.stage
     s.events.unshift({t:s.age,text:s.stage})
     s.events.length=Math.min(50,s.events.length)
   }
   if(s.age%3===0){
     s.history.push([s.age,p.low,p.high,p.flow,p.amps,round(s.supply),round(s.ice*100),round(s.temp)])
     if(s.history.length>120)s.history.shift()
   }
 }
 return s
}
export function read(s){
 const {v,board,call,cool,closed,coilV,running,fan,blower,flow,delivery,has}=controls(s)
 const heat=s.heat,air=flow>0,ret=air?(has('filter')?-.64:-.18):0,sup=air?(has('leak')?.13:.27)+s.ice*.47:0
 const loss=air?has('filter')?.58:.08:0
 const low=pressure(s.low),high=pressure(s.high,'bubble')
 const suction=round(s.low+s.sh),liquid=round(s.high-s.sc)
 const sh=round(suction-round(s.low)),sc=round(round(s.high)-liquid)
 const amps=running?round(13*(1+.012*(s.high-112))*(has('charge')||has('restriction')?.73:1)*(s.run<2?3.2:1)):0
 const delta=round(s.supply-s.inside)
 const stage=!s.power?'Power isolated':!board?'Controls dark':heat?s.limit?'Limit open':v.stage.replaceAll('-',' '):!call?'Standby':s.headTrip?'High pressure trip':!closed?'Waiting for contactor':!fan?'Outdoor fan stalled':!flow?'No indoor airflow':s.ice>.1?'Frost forming':s.run<25?'Starting':'Cooling'
 const signal=v.flame?measureMicroamps(s.furnace,'FS','FS-GND').value:0
 const stable=running&&fan&&s.run>=30
 // X1 → drain float → F1 [3 A] F2 → R. With the float open the fuse has no feed.
 const feed=s.power&&!has('drain')?25.6:0
 const values={
   fuseIn:feed,fuseOut:board?feed:0,fuseV:has('fuse')?feed:0,feedV:s.power&&!board?25.6:0,
   fuseOhm:has('fuse')?'OL':.2,
   ...Object.fromEntries(Object.keys(cablePairs).map(k=>[k,k==='cableRC'&&has('fuse')?.3:'OL'])),
   line:s.power?240:0,load:closed?240:0,coilV,source:s.power?25.6:0,control:board?25.6:0,float:s.power&&has('drain')?25.6:0,green:board&&(s.fanOn||cool)?25.6:0,demand:cool?25.6:0,heat:heat&&call?25.6:0,
   ohm:has('contact')?'OL':17,hsi:has('igniter')?'OL':54,cap:has('fan')?1.1:5,herm:44.8,blowerCap:has('blower')?2.1:10,
   amps,fanA:fan?.8:closed&&has('fan')&&!s.headTrip?1.9:0,blowerA:blower?round(4.3-.7*(1-flow/1200)):cool&&has('blower')?6.9:0,inducerA:v.inducer?1.2:has('motor')&&v.stage.startsWith('inducer')?3.1:0,
   fan:fan?'Fan turning':closed&&has('fan')?'Fan stalled':'Stopped',vent:air?flow+' CFM':'No supply airflow',
   pan:has('drain')?'Standing water · float raised':'Dry pan · float down',filter:has('filter')?'Loaded pleats':'Pleats clear',coil:has('coil')?'Fin passages obstructed':'Fin passages clear',
   air:flow+' CFM · '+(sup-ret).toFixed(2)+' in. w.c. · filter '+loss.toFixed(2),
   delivery:air?delivery+' CFM at registers · '+Math.round(100*(1-delivery/flow))+'% lost':'No air to sample',
   lines:running?liquid+' → '+round(liquid-(has('restriction')?14:.4))+' °F':'No running sample',
   split:air?round(s.inside)+' → '+round(s.supply)+' °F · Δ '+Math.abs(delta)+' °F':'No airflow',
   signal:(signal||0).toFixed(1)+' µA · last flame '+s.lastSignal.toFixed(1)+' µA',
   draft:(v.inducer?'−1.25':'0.00')+' in. w.c. · switch '+(v.pressureClosed?'closed':'open')+(v.stage.endsWith('-fail')&&s.lastDraft!=null?' · trial '+s.lastDraft+' in. w.c.':''),
   sequence:stage+' · '+s.furnace.ignitionTries+' failed trials',
   leakTest:has('charge')?'Detector alarms at liquid joint':'No alarm on sample',
   gauges:low+' / '+high+' psig'+(running?' · SH '+sh+' °F · SC '+sc+' °F':' · static'),
   proof:stage+' · '+flow+' CFM · Δ '+Math.abs(delta)+' °F · '+(heat?signal+' µA':low+' / '+high+' psig · SH '+sh+' °F · SC '+sc+' °F')
 }
 return {heating:heat&&call,fault:has('drain')?'drain':'',board,call,cool,closed,coilV,running,fan,blower,flow,delivery,ret,sup,loss,stage,v,signal,stable,amps,low,high,sh,sc,suction,liquid,delta,values,
  cycle:running?{low,high,evap:round(s.low),cond:round(s.high),suction,liquid,sh,sc}:null}
}
export function log(s,k){
 const p=read(s)
 if(!(k in p.values)||(isolated(k)||k.startsWith('cable'))&&s.power)return false
 const value=String(p.values[k])+(unitOf(k)&&p.values[k]!=='OL'?' '+unitOf(k):'')
 const reason=sampleIssue(s,p,k)
 const valid=!reason
 s.notes.unshift({t:s.age,k,value,valid,reason,revision:s.fixed.length,stage:p.v.stage,coilV:p.coilV})
 return valid
}
function sampleIssue(s,p,k){
 if(['fuseV','fuseIn','fuseOut','feedV'].includes(k)&&!s.power)return 'Restore power to check the control feed.'
 if(k==='fuseV'&&!p.values.fuseIn)return 'No supply at F1. Check X1–C and the drain float first.'
 if(['air','delivery','split'].includes(k)&&!p.flow)return 'No air sample. Check blower operation or request Fan on.'
 if(['fan','vent','coilV','demand'].includes(k)&&!p.cool)return 'Make a cooling request and check control power.'
 if(k==='fan'&&!p.closed)return 'The contactor is open. Check the control circuit first.'
 if(k==='inducerA'&&(!s.heat||!p.call||!p.values.inducerA))return 'Measure the inducer branch during a heat trial.'
 if(['gauges','lines','amps'].includes(k)){
   if(!p.running)return 'No running sample. Check the cooling request and compressor.'
   if(!p.fan)return 'Outdoor airflow has stopped. Investigate the fan first.'
   if(!p.stable)return 'Allow 30 simulated seconds of continuous compressor operation.'
   if(k!=='amps'&&(p.flow<1050||s.ice>.08))return 'Resolve restricted airflow or frost before evaluating refrigerant readings.'
 }
 if(k==='signal'&&!s.lastSignal)return 'No flame trial recorded. Observe ignition first.'
 if(k==='sequence'&&(!s.heat||!p.call||p.v.stage==='idle'))return 'Observe a heating request first.'
 if(k==='draft'&&!(s.heat&&(p.v.inducer||['inducer-fail','draft-fail'].includes(p.v.stage))))return 'Connect during draft proof or inspect the recorded failed trial.'
 if(['source','float'].includes(k)&&!s.power)return 'Check the simulated control circuit with power restored.'
 return ''
}
// A measurement can be valid yet inconclusive for a particular diagnosis.
function supports(k,n){
 if(k==='fuse'){
   if(n.k==='fuseV')return parseFloat(n.value)>20
   if(n.k==='fuseOhm')return n.value==='OL'
   if(n.k==='cableRC')return parseFloat(n.value)<1
 }
 if(n.k==='coilV')return k==='drop'?n.coilV>0&&n.coilV<20:n.coilV>=20
 if(n.k==='sequence'){
   if(k==='draft')return n.stage==='draft-fail'
   if(k==='igniter')return n.stage==='igniter-fail'
   if(k==='sensor')return ['retry','lockout'].includes(n.stage)
 }
 if(n.k==='draft')return n.stage===(k==='motor'?'inducer-fail':'draft-fail')
 return true
}
export function evidence(s,k){
 return faults[k].tests.filter(test=>!s.notes.some(n=>n.k===test&&n.valid&&n.revision===s.fixed.length&&supports(k,n)))
}
export function evidenceTip(k,t){
 if(t==='fuseV')return 'Compare F1 and F2 with C, then measure across both test pads.'
 if(t==='fuseOhm')return 'Lift the fuse from the isolated board. Check the blades on Ω.'
 if(t==='cableRC')return 'Disconnect both ends of the thermostat cable. Compare R–C with the other pairs.'
 if(t==='coilV')return k==='drop'?'Capture the voltage dip during demand.':'Check for full coil voltage during demand.'
 if(t==='sequence')return k==='sensor'?'Record a failed trial during retry or lockout.':'Record the sequence after it stops at the fault.'
 if(t==='draft')return 'Capture draft and switch status after the proof trial.'
 return ''
}
export function canRepair(s,k){
 if(s.power){s.blocks++;return 'Use the safety station to isolate both feeds first.'}
 const missing=evidence(s,k)
 if(missing.length)return 'Collect supporting readings for '+missing.map(t=>labels[t]).join(' and ')+'. '+evidenceTip(k,missing[0])
 if(!s.ids.includes(k)){s.errors++;return 'The proposed repair does not address an active fault. Review your measurements.'}
 if(['over','charge','restriction'].includes(k)&&s.ids.includes('coil'))return 'Resolve condenser airflow before interpreting the charge.'
 return ''
}
export function repair(s,k){
 s.ids=s.ids.filter(id=>id!==k);s.fixed.push(k)
 if(s.ice>.01)s.events.unshift({t:s.age,text:'Coil thaw and drain check completed during service'})
 s.ice=0;s.headTrip=false;s.limit=0;s.lastSignal=0;s.lastDraft=null
 s.ember=0;s.exchanger=0;s.run=0;s.metered={}
 s.supply=s.inside
 // Service time is compressed. Restart with equalized pressures, not a saved running sample.
 s.low=s.high=(s.outside+s.inside)/2;s.sh=s.sc=0;s.temp=s.outside
 s.furnace=createSession({equipmentId:'furnace-80',faultIds:[]})
 s.events.unshift({t:s.age,text:faults[k].repair})
 delete s.rig;delete s.service;delete s.work;delete s.candidate
 step(s)
}
export function performance(s,p=read(s)){
 const range=(v,min,max)=>v>=min&&v<=max
 const split=Math.abs(p.delta)
 const checks=[
  ['Control power',p.values.control+' VAC',p.board],
  ['Operation',p.stage,s.heat?p.v.stage==='run'&&p.v.flame:p.stable],
  ['Blower · 1,100+ CFM',p.flow+' CFM',p.flow>=1100],
  ['Duct delivery · 90%+',p.flow?Math.round(100*p.delivery/p.flow)+'%':'—',p.flow>0&&p.delivery>=.9*p.flow],
  ['Static · ≤ 0.50 in. w.c.',p.flow?(p.sup-p.ret).toFixed(2):'—',p.flow>0&&p.sup-p.ret<=.5],
  [s.heat?'Rise · 35–55 °F':'Split · 16–22 °F',p.flow?split+' °F':'—',s.heat?range(p.delta,35,55):range(p.delta,-22,-16)]
 ]
 if(s.heat)checks.push(['Flame proof · ≥ 1 µA',p.signal.toFixed(1)+' µA',p.signal>=1&&p.v.pressureClosed])
 else for(const [key,v] of [['Superheat',p.sh],['Subcooling',p.sc]])checks.push([key+' · 8–12 °F',p.stable?v+' °F':'—',p.stable&&range(v,8,12)])
 return checks
}
export function verified(s){
 return !s.ids.length&&s.fixed.length>0&&performance(s).every(c=>c[2])
}
export const score=s=>Math.max(0,100-s.errors*10-s.blocks*8-s.assists*3-Math.floor(s.elapsed/300)*2)
export const total=s=>s.fixed.reduce((sum,k)=>sum+faults[k].cost,95)
