import {b,icon,row} from '../lab/ui.js'
import {faults,labels,evidence,evidenceTip,performance,verified} from './system.js'
import {isolated} from '../lab/plant.js'

// Each decision uses the specs of this training installation, not generic field ratings.
export const procedures={
 blower:['Indoor PSC blower','Check the wheel and motor for binding','The wheel turns freely. The motor calls for a 10 µF, 370 VAC continuous run capacitor.',
  ['10 µF · 440 VAC run','12.5 µF · 440 VAC run','10 µF · 250 VAC run'],
  'Match the capacitance and use an equal or higher AC voltage rating.','Secure the capacitor and check the harness','10.0 µF · wheel clear · harness secured'],
 fan:['Outdoor dual run capacitor','Inspect the shaft, terminals and wiring','The shaft turns freely. The can is rated 45/5 µF, 440 VAC. Both sections share C.',
  ['45/7.5 µF · 440 VAC','45/5 µF · 440 VAC','45/5 µF · 370 VAC'],
  'Match both sections and the voltage rating.','Confirm C, FAN and HERM against the wiring diagram','C–FAN 5.0 µF · C–HERM 45.0 µF'],
 contact:['Two-pole contactor','Inspect contacts and confirm coil rating','The existing contactor has two normally open poles, a 24 VAC coil and a 30 A motor-load rating.',
  ['2 poles · 120 VAC coil · 30 A','1 pole · 24 VAC coil · 30 A','2 poles · 24 VAC coil · 30 A'],
  'The coil must match the control circuit. Both line legs switch on this unit.','Check terminal order and mechanical travel','L1 → T1 · L2 → T2 · isolated coil 17 Ω'],
 drop:['Cooling request circuit','Trace the Y conductor from the board to the coil','The outdoor splice is corroded. The thermostat and board have a steady Y request.',
  ['Replace the thermostat','Renew the damaged splice and weather seal','Replace the coil'],
  'The drop is between the board and the outdoor coil. Repair the failed connection.','Confirm strain relief and continuity','Splice secure · retest under load after startup'],
 drain:['Condensate safety','Inspect the pan, float and drain outlet','The pan contains standing water, the float is raised and the drain is obstructed.',
  ['Replace the thermostat','Replace only the float','Clear the drain and empty the pan'],
  'The float has correctly interrupted R. Resolve the water problem.','Run the simulated drain and float test','Water drains freely · switch opens when raised and closes when lowered'],
 fuse:['Control protection','Trace the low-voltage harness','The board specifies a 3 A fuse. At the cabinet entry, exposed copper on the red R and blue C conductors touches under the clamp.',
  ['Replace damaged cable, protect the entry and fit the specified 3 A fuse','Replace only the 3 A fuse','Replace the transformer'],
  'A new fuse alone leaves the short in place. Correct the damaged wiring first.','Test for shorts and check the new fuse','R–C isolated OL · grommet fitted · 3 A fuse 0.2 Ω · circuit reconnected'],
 filter:['Return air path','Check filter dimensions and airflow direction','The fitted rack accepts a 16 × 25 × 1 in. filter. Air travels from the return toward the blower.',
  ['Fit a smaller filter with a perimeter gap','Fit the specified filter with its arrow toward the blower','Fit the specified filter with its arrow toward the return grille'],
  'The filter needs a perimeter seal and its arrow must follow airflow.','Check rack seal and close the filter door','No bypass gaps · clean media installed'],
 coil:['Outdoor heat rejection','Examine the entering-air face of the coil','Matted debris blocks the condenser fins. The fan is free to turn.',
  ['Remove refrigerant','Replace the fan motor','Clean the coil using the approved method'],
  'Clear the obstructed air path before assessing refrigerant charge.','Inspect fin clearance and reassemble the guard','Fins clear · guards secured'],
 leak:['Supply distribution','Survey the supply trunk and branch joints','The field survey locates an open branch seam downstream of the supply plenum.',
  ['Secure, seal and reinsulate the leaking joint','Increase blower speed','Replace the return filter'],
  'Recover the lost supply air at the failed joint.','Repeat the simulated duct leakage test','Joint sealed · compare blower and register flow after restart'],
 motor:['Draft inducer','Check vent, wheel and inducer assembly','The vent is clear. The wheel is seized and the pressure switch has no draft to prove.',
  ['Replace the pressure switch','Install the matched inducer assembly and seals','Replace the igniter'],
  'A pressure switch should stay open at zero draft. Restore draft first.','Check seals, wheel clearance and tubing','Wheel free · vent and pressure tubing secure'],
 draft:['Draft proving circuit','Check vent, pressure port, tubing and wiring','The simulated vent path and tubing are clear. The switch stays open during a −1.25 in. w.c. trial. The specified close point is −0.90 in. w.c.',
  ['Replace the inducer','Fit a different trip rating','Install the exact specified pressure switch'],
  'Adequate draft reached the switch. Retain the specified safety rating.','Check the replacement on the virtual test fixture','Open at rest · closes under specified draft · reopens on release'],
 igniter:['Hot-surface ignition','Inspect the disconnected element and harness','The heating blade is fractured. Its connector and harness are intact.',
  ['Fit the specified igniter and mounting bracket','Replace the flame sensor','Replace the gas valve'],
  'The isolated open element cannot heat. Use the correct igniter and mounting geometry.','Check cold resistance and burner alignment','54 Ω cold · bracket secure · element aligned'],
 sensor:['Flame rectification','Inspect the flame rod, porcelain and ground path','Deposits cover the rod. The ceramic is intact and burner ground continuity is good.',
  ['Replace the igniter','Service the rod per the equipment manual and check its position','Replace the gas valve'],
  'The burner lights. Investigate the weak flame signal and its return path.','Check the sensor lead and burner ground','Rod aligned · ground verified · recheck µA in run']
}
const instantTests=new Set(['pan','filter','coil','vent','fan','leakTest'])
export function testRoute(k){
 if(instantTests.has(k))return 'part:'+k
 if(['air','delivery','draft'].includes(k))return 'air'
 if(['sequence','signal'].includes(k))return 'heat'
 if(k==='gauges')return 'manifold'
 if(k==='lines')return 'temp'
 if(k==='inducerA')return 'clamp:in'
 return 'trace:'+k
}
export const deadTest=t=>isolated(t)
export function checklist(s,k){
 const f=faults[k]
 if(!f)return ''
 const missing=evidence(s,k)
 return row(f.repair,'$'+f.cost)+(s.exam?'':`<div class="testList"><small>Supporting tests · ${f.tests.length-missing.length}/${f.tests.length}</small>`+
 f.tests.map(t=>{
   const done=!missing.includes(t)
   const hint=done?'Recorded':(deadTest(t)?'Isolated':instantTests.has(t)?'Inspect':'Operating')
   return b('collect:'+t,icon(done?'circle-check':'circle-dashed',17)+'<span>'+labels[t]+'</span><small>'+hint+'</small>','',done?'met':'')+
    (!done&&evidenceTip(k,t)?'<p>'+evidenceTip(k,t)+'</p>':'')
 }).join('')+'</div>')
}
export function serviceSteps(s){
 const {k,step,actions}=s.work
 const [title,inspect,info,choices,explain,check]=procedures[k]
 const order=[0,1,2].map(i=>(i+s.number%3)%3)
 return `<div class="repairSteps"><small>Isolated · Task ${step+1} of 3</small><h1>${title}</h1>
 <progress value="${step}" max="3"></progress>
 ${actions.map(a=>'<div class="met">'+icon('circle-check',17)+a+'</div>').join('')}
 ${step===0?'<p>Both feeds are isolated. The simulator has verified zero voltage and released stored energy.'+(s.heat?' Fuel is secured for service.':'')+'</p>'+b('task:inspect',inspect,'scan-search','primary wide'):
 step===1?'<p>'+info+'</p><small>Choose the corrective action</small>'+order.map(i=>b('task:'+i,choices[i],'','secondary wide')).join(''):
 '<p>'+explain+'</p>'+b('task:confirm',check,'clipboard-check','primary wide')}
 <p class="quiet">Training fixture only. Virtual service is simulated.</p></div>`
}
export function advanceTask(s,cmd){
 const w=s.work
 if(!w||s.power||s.rig)return 'Return to the isolated work order.'
 const [,inspect,,choices,explain,check,result]=procedures[w.k]
 if(!w.step&&cmd==='inspect')w.actions.push(inspect)
 else if(w.step===1&&/^[012]$/.test(cmd)){
   const correct={blower:0,fan:1,contact:2,drop:1,drain:2,fuse:0,filter:1,coil:2,leak:0,motor:1,draft:2,igniter:0,sensor:1}
   if(+cmd!==correct[w.k]){s.errors++;return explain}
   w.actions.push(choices[+cmd])
 }else if(w.step===2&&cmd==='confirm')w.actions.push(check+' · '+result)
 else return 'Complete the current task first.'
 w.step++
 return ''
}
export function proofPanel(s,p){
 const ok=verified(s)
 const tip=!s.power?'Restore power to begin the run.':!p.board?'Check the 24 V control supply.':!p.call?'Check thermostat mode and setpoint.':
 ok?'Performance meets the training targets.':!s.heat&&p.running&&!p.stable?'Let the compressor run for 30 simulated seconds.':
 s.heat&&!p.v.blower&&!p.v.failedAt&&p.v.stage!=='lockout'?'Wait for ignition and the blower delay.':'Review the failed checks. More than one fault may be present.'
 return '<p>'+tip+'</p>'+performance(s,p).map(([label,value,pass])=>'<div class="proofRow '+(pass?'met':'pending')+'">'+icon(pass?'circle-check':'circle-dashed',16)+'<span>'+label+'</span><b>'+value+'</b></div>').join('')
}
