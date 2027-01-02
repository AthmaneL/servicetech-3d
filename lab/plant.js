import {saturationPressurePsig} from './core/refrigerant.js'
import {solveNetwork} from './core/mna.js'
// Reduced-order, steady-state training fixture. See docs/RESIDENTIAL.md.
export const cases = {
  charge:['Insufficient cooling','The AC runs all afternoon, but the house never gets down to the temperature we set.','Refrigeration','Low refrigerant charge','gauges air','Recover, correct the leak and recommission','With normal airflow, high superheat and very little subcooling indicate a starved evaporator and little liquid reserve. Leak location requires a separate test.'],
  filter:['Weak airflow','The upstairs vents barely blow anymore. We have to leave the system on all day.','Air distribution','Restricted return filter','air filter','Fit the correct clean filter','The return loss is concentrated across the filter. Low flow cools each pound of air more while delivering less cooling overall.'],
  fan:['Outdoor unit humming','It blows warm air. I heard a hum outside, then everything went quiet.','Electrical','Weak fan capacitor','cap fan','Replace the matched dual capacitor','The fan failed to start. The isolated FAN section measures below the 4.7 µF lower limit. The simulator trips the compressor on high pressure.'],
  coil:['Afternoon overheating','It works in the morning and falls behind as the day gets hotter.','Heat transfer','Blocked condenser coil','coil gauges','Restore outdoor coil airflow','A blocked coil raises condensing temperature and head pressure even with the outdoor fan running.'],
  contact:['Outdoor unit silent','The indoor fan runs, but the unit outside never seems to start.','Electrical','Open contactor winding','coilV ohm','Replace the contactor','Full control voltage reaches A1–A2. The isolated coil reads open, so it cannot close the contacts.'],
  restriction:['Uneven cooling','There is a cold spot on the copper line. The house stays warm even with the air on.','Refrigeration','Liquid line restriction','gauges lines','Replace the restricted drier and recommission','High superheat with elevated upstream subcooling means liquid is backing up. A large temperature drop across the drier localizes the restriction.'],
  drop:['Intermittent cooling','It starts some of the time. Sometimes the outside unit just clicks and stops.','Controls','Resistive Y connection','coilV demand','Restore the Y circuit connection','Full Y voltage at the board falls below pickup at the outdoor contactor under load. The connection is intermittent.'],
  igniter:['No heat','The furnace starts making noise but the air never gets warm.','Ignition','Open hot-surface igniter','sequence hsi','Replace the igniter assembly','Draft is proven. The ignition attempt fails and the isolated igniter is open.'],
  draft:['Furnace keeps retrying','I hear a small motor, then it stops and starts all over again.','Combustion air','Draft switch fails open','sequence draft','Replace the matched draft switch','Draft at the switch exceeds the closing requirement in magnitude, but proof stays open. The controller correctly inhibits ignition.'],
  heatAir:['Heat cuts out','It gets very hot at the vents for a minute and then the air turns cool.','Air distribution','Restricted return filter','air filter','Fit the correct clean filter','High filter pressure loss restricts airflow. Excessive temperature rise opens the limit. The fixture samples the end of a firing cycle.'],
  drain:['Blank thermostat','The thermostat went dark and water is standing near the indoor unit.','Controls','Clogged drain opened float switch','float pan','Clear drain, verify drainage and restore float','The transformer has power but the open float interrupts R before the board. Clear the obstruction and prove drainage without bypassing the switch.'],
  blower:['Outdoor unit runs, no air','The condenser is on but there is no air from any vent.','Air distribution','Weak blower run capacitor','vent blowerCap','Replace matched blower capacitor','Cooling demand is present with no airflow. The isolated PSC blower capacitor measures below its 9.4 µF minimum.']
}
export const ids = Object.keys(cases)
export const names = {
  fuseV:'Fuse drop F1–F2',fuseIn:'Fuse input F1–C',fuseOut:'Fuse output F2–C',feedV:'Feed drop X1–R',fuseOhm:'Removed fuse F1–F2',cableRC:'Isolated cable R–C',
  float:'Float input to output',pan:'Condensate drain',source:'Transformer X1–C',green:'G–C fan request',blowerCap:'Blower capacitor',
  gauges:'Manifold readings',air:'Airflow survey',filter:'Filter inspection',fan:'Fan inspection',coil:'Outdoor coil inspection',
  cap:'C–FAN capacitance',ohm:'A1–A2 resistance',coilV:'A1–A2 voltage',lines:'Drier temperatures',
  demand:'Y–C at furnace',hsi:'H1–H2 resistance',draft:'Draft pressure',sequence:'Ignition sequence',
  line:'L1–L2 supply',load:'T1–T2 output',control:'R–C at furnace',heat:'W–C at furnace',
  blowerA:'Blower current',inducerA:'Inducer current',amps:'Compressor current',fanA:'Fan current',herm:'C–HERM capacitance',split:'Temperature split',vent:'Supply inspection'
}
export const heatCall = id => ['igniter','draft','heatAir'].includes(id)
export function start(id='charge',exam=false,variation=0) {
  const heat=heatCall(id)
  return {id,exam,start:Date.now(),outside:(heat?34:94)+variation,inside:(heat?64:79)+variation/2,
    target:heat?72:70,mode:heat?'Heat':'Cool',power:true,phase:'test',notes:[],errors:0,blocks:0,hints:0,cycle:0,memo:'',history:[]}
}
export function pressure(t,side='dew'){
  return Number(saturationPressurePsig('R-410A',t,side).toFixed(2))
}
const round = x=>Number(x.toFixed(1))
export function plant(s) {
  const fault = s.phase==='test'?s.id:'normal'
  const match=s.mode===(heatCall(s.id)?'Heat':'Cool')
  const board=s.power && fault!=="drain"
  const call = board && match && (s.mode==='Heat'?s.target>s.inside:s.target<s.inside)
  const cool = call && s.mode==='Cool', heating=call && !cool
  const badConnection = fault==='drop' && s.cycle%2===0
  const y = cool ? 25.6 : 0
  const volts=solveNetwork('C',[
    {kind:'v',a:'Y',b:'C',volts:y},
    {kind:'r',a:'Y',b:'A1',ohms:badConnection?100:.01},
    {kind:'r',a:'A1',b:'C',ohms:fault==='contact'?1e9:150}
  ])
  const coilV=round(volts.A1)
  const closed=coilV>=20 && fault!=='contact'
  const running=closed && fault!=='fan'
  const restricted=['filter','heatAir'].includes(fault)
  const burning=heating && !['igniter','draft'].includes(fault)
  const green=board&&(cool||s.fanOn)?25.6:0
  const blower=(!!green || burning)&&fault!=='blower'
  const flow=blower?(restricted?720:1200):0
  const ret=flow?(restricted?-.64:-.18):0, sup=flow?(restricted?.12:.27):0
  const filterLoss=flow?(restricted?.58:.08):0
  // Offset saturation temperatures from return and outdoor dry bulb.
  const [evapOffset,condOffset,sh,sc,capacity]=({
    charge:[49,10,29,2,.53],restriction:[50,22,31,19,.48],
    filter:[51,13,7,11,.73],coil:[35,37,13,14,.71]
  })[fault]||[37,18,10,10,1]
  const evap=s.inside-evapOffset, cond=s.outside+condOffset
  const liquid=round(cond-sc), suction=round(evap+sh)
  const delta=!flow?0:running? -24624*capacity/(1.08*flow):burning?57024/(1.08*flow):0
  const supply=round(s.inside+delta)
  const amps=running?round(13*(1+(cond-112)*.012)*(fault==='charge'||fault==='restriction'?.73:1)):0
  const stage=!heating?'Standby':fault==='draft'?'Draft not proven':fault==='igniter'?'Ignition failed':restricted?'High limit trip':'Heating normally'
  const sequence=!heating?[]:['Heat request','Inducer on',...(fault==='draft'?[]:['Draft proven','Igniter commanded',...(fault==='igniter'?[]:['Flame proven','Blower on'])]),stage]
  return {board,fault,call,cool,heating,closed,running,burning,blower,flow,ret,sup,filterLoss,supply,coilV,sequence,stage,
    values:{
      fan:running?'Running · steady discharge':closed?'Fan stalled · compressor protection active':'Fan stopped',
      coil:fault==='coil'?'Debris mat over coil face':'Fins clear · no obstruction',
      filter:restricted?'Media heavily loaded':'Media clean and seated',
      vent:blower?flow+' CFM estimated':'No flow',
      air:flow?flow+' CFM · '+(sup-ret).toFixed(2)+' in. w.c. · '+filterLoss.toFixed(2)+' filter ΔP':'Blower off',
      split:flow?s.inside+' → '+supply+' °F · Δ '+Math.abs(delta).toFixed(1)+' °F':'No flow',
      lines:running?liquid+' → '+round(liquid-(fault==='restriction'?14:.4))+' °F':'No refrigerant flow',
      gauges:running?pressure(evap)+' / '+pressure(cond,'bubble')+' psig · SH '+sh+' °F · SC '+sc+' °F':'No running sample',
      line:s.power?240:0,load:closed?240:0,coilV,demand:y,heat:heating?25.6:0,control:board?25.6:0,green,source:s.power?25.6:0,
      float:s.power&&!board?25.6:0,pan:fault==='drain'?'Pan full · drain blocked · float raised':'Drain clear · float down',
      blowerCap:fault==='blower'?2.1:10,
      blowerA:blower?4.3:0,inducerA:heating?1.2:0,cap:fault==='fan'?1.1:5,herm:44.8,ohm:fault==='contact'?'OL':17,hsi:fault==='igniter'?'OL':54,amps,fanA:running?.8:0,
      sequence:sequence.join(' → ')||'Standby',draft:heating?'-1.25 in. w.c. · switch '+(fault==='draft'?'open':'closed'):'Inducer off'
    },
    cycle:running?{evap,cond,suction,liquid,sh,sc,low:pressure(evap),high:pressure(cond,'bubble')}:null}
}
export const pairs = {
  VAC:{fuseV:'F1 F2',fuseIn:'F1 C',fuseOut:'F2 C',float:'X1 R',source:'X1 C',green:'G C',line:'L1 L2',load:'T1 T2',coilV:'A1 A2',control:'R C',demand:'Y C',heat:'W C'},
  'Ω':{fuseOhm:'F1 F2',cableRC:'R C',ohm:'A1 A2',hsi:'H1 H2'},'µF':{blowerCap:'B1 B2',cap:'COM FAN',herm:'COM HERM'},A:{blowerA:'BLW',inducerA:'IND',amps:'COMP',fanA:'FAN'}
}
export function measured(mode,points) {
  return Object.keys(pairs[mode]).find(key=>key!=='cableRC'&&pairs[mode][key].split(' ').sort().join() === [...points].sort().join())
}
export const isolated = key => ['fuseOhm','cableRC','blowerCap','ohm','cap','herm','hsi'].includes(key)
export const needed = s => s.phase==='test'?cases[s.id][4].split(' '):['split',heatCall(s.id)?'sequence':'gauges']
export function sample(s,key) {
  const p=plant(s)
  const unit=Object.keys(pairs).find(m=>pairs[m][key])
  const value=p.values[key]
  const relevant=isolated(key)?!s.power:(["float","pan"].includes(key)?s.power:p.call) && (key!=='coilV'||p.coilV<20||s.id!=='drop')
  return {key,raw:String(value),phase:s.phase,label:names[key],value:String(value)+(unit&&value!=='OL'?' '+unit:''),relevant,
    state:!s.power?'Isolated':p.call?s.mode+' demand':'Idle',at:Date.now()}
}
export const missing=s=>needed(s).filter(key=>!s.notes.some(n=>n.phase===s.phase && n.key===key && n.relevant))
export function score(s){
  return Math.max(0,100-s.errors*12-s.blocks*8-s.hints*3)
}
export const timeLeft=s=>Math.max(0,900000-((s.end||Date.now())-s.start))
