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
faults.charge.tests.push('leakTest')
Object.assign(faults,{
 sensor:{title:'Heat starts and stops',complaint:'The burners light for a second, go out and try again. Then the furnace gives up.',cause:'Contaminated flame sensor',tests:['signal','sequence'],repair:'Service flame rod and check grounding',cost:175},
 leak:{title:'Hot bedrooms',complaint:'Some rooms are hot even when cold air comes through the vents downstairs.',cause:'Leaking supply duct',tests:['delivery','air'],repair:'Seal and reinsulate supply joint',cost:275},
 over:{title:'High power bills',complaint:'Cooling costs jumped right after the last refrigerant service.',cause:'Excess refrigerant charge',tests:['gauges','amps'],repair:'Recover and weigh in the specified charge',cost:460},
 fuse:{title:'Dead controls',complaint:'The display went black after an issue with the thermostat wiring.',cause:'Open control fuse',tests:['source','fuse'],repair:'Correct the rubbed control wire and replace fuse',cost:160},
 motor:{title:'Noisy heat startup',complaint:'The furnace clicks and hums but never lights.',cause:'Seized draft inducer',tests:['inducerA','draft'],repair:'Replace draft inducer assembly',cost:620}
})
export const pool=heat=>heat?['sensor','igniter','draft','motor','filter','drain','fuse','leak']:['charge','fan','blower','filter','coil','contact','restriction','drop','drain','over','leak','fuse']
export const labels={...names,delivery:'Duct delivery',fuse:'Board fuse',signal:'Flame signal',leakTest:'Leak survey',proof:'Return to service'}
export const unitOf=k=>Object.keys(pairs).find(m=>pairs[m][k])||''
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
   const evap=s.inside-37-28*(1-load)-(starved?11:0)+(over?2:0)
   const cond=s.outside+18+(!fan?58:0)+(has('coil')?19:0)+(over?13:0)-(starved?8:0)-5*(1-load)
   s.low=lag(s.low,running?evap:equal,running?8:29)
   s.high=lag(s.high,running?cond:equal,running?11:29)
   s.sh=lag(s.sh,running?(starved?28:10)*(.55+.45*load):0,8)
   s.sc=lag(s.sc,running?charge?1.6:restricted?19:over?22:10:0,9)
   s.temp=lag(s.temp,running?s.high+31+(starved?38:0)+(fan?0:36):s.outside,29)
   if(running&&s.high>=150){s.headTrip=true;s.high=150}
   s.ice=limit(s.ice+(running&&s.low<32?(32-s.low)/1400:-(flow?.012:.003)),0,1)
   const capacity=(starved?.53:over?.86:1)*(has('coil')?.74:1)*(.25+.75*load)*(1-.43*s.ice)
   const sensible=running? -24624*capacity:v.flame?57024:0
   s.supply=lag(s.supply,flow?s.inside+sensible/(1.08*flow):s.inside,6)
   if(s.heat&&v.stage==='run'&&s.supply-s.inside>65&&!s.limit)s.limit=65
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
 const stable=running&&s.run>=30
 const values={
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
   fuse:has('fuse')?'Open · damaged control wire':'Continuous',leakTest:has('charge')?'Detector alarms at liquid joint':'No alarm on sample',
   gauges:low+' / '+high+' psig'+(running?' · SH '+sh+' °F · SC '+sc+' °F':' · static'),
   proof:stage+' · '+flow+' CFM · Δ '+Math.abs(delta)+' °F'
 }
 return {hasDrop:has('drop'),heating:heat&&call,fault:has('drain')?'drain':'',board,call,cool,closed,coilV,running,fan,blower,flow,delivery,ret,sup,loss,stage,v,signal,stable,amps,low,high,sh,sc,suction,liquid,delta,values,
  cycle:running?{low,high,evap:round(s.low),cond:round(s.high),suction,liquid,sh,sc}:null}
}
export function log(s,k){
 const p=read(s)
 if(!(k in p.values)||isolated(k)&&s.power)return false
 const value=String(p.values[k])+(unitOf(k)&&p.values[k]!=='OL'?' '+unitOf(k):'')
 const valid={inducerA:s.heat&&p.call&&p.values.inducerA>0,fuse:!s.power,air:!!p.flow,delivery:!!p.flow,vent:p.cool,fan:p.closed,coilV:p.cool&&(!p.hasDrop||p.coilV<20),demand:p.cool,amps:p.stable,lines:p.stable,gauges:p.stable,
   signal:!!s.lastSignal,sequence:s.heat&&p.call&&p.v.stage!=='idle',draft:s.heat&&(p.v.inducer||['inducer-fail','draft-fail'].includes(p.v.stage)),
   source:s.power,float:s.power,split:!!p.flow}[k]??true
 s.notes.unshift({t:s.age,k,value,valid,revision:s.fixed.length})
 return valid
}
export function evidence(s,k){
 return faults[k].tests.filter(test=>!s.notes.some(n=>n.k===test&&n.valid&&n.revision===s.fixed.length))
}
export function canRepair(s,k){
 if(s.power){s.blocks++;return 'Use the safety station to isolate both feeds first.'}
 if(!s.ids.includes(k)){s.errors++;return 'The proposed repair does not address an active fault. Review your measurements.'}
 const missing=evidence(s,k)
 if(missing.length)return 'Collect valid readings for '+missing.map(t=>labels[t]).join(' and ')+'.'
 return ''
}
export function repair(s,k){
 s.ids=s.ids.filter(id=>id!==k);s.fixed.push(k)
 s.ice=0;s.headTrip=false;s.limit=0;s.lastSignal=0;s.lastDraft=null
 s.furnace=createSession({equipmentId:'furnace-80',faultIds:[]})
 s.events.unshift({t:s.age,text:faults[k].repair})
 delete s.rig;delete s.service
 step(s)
}
export function verified(s){
 const p=read(s)
 return !s.ids.length&&s.fixed.length&&p.flow>=1100&&(s.heat?p.v.stage==='run'&&p.delta>=35&&p.delta<=55:p.stable&&p.sc>=8&&p.sc<=12&&p.sh>=8&&p.sh<=12&&p.delta<=-16&&p.delta>=-22)
}
export const score=s=>Math.max(0,100-s.errors*10-s.blocks*8-s.assists*3-Math.floor(s.elapsed/300)*2)
export const total=s=>s.fixed.reduce((sum,k)=>sum+faults[k].cost,95)
