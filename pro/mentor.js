import {labels} from './system.js'
import {b,esc} from '../lab/ui.js'
const cues={
 vent:'Start at a register. Does the indoor blower move any air when cooling is requested?',
 blowerCap:'If the blower has a request and no flow, what would you expect across its isolated B1 and B2 capacitor terminals? Compare with 10 µF ±6%.',
 cap:'What does the FAN section read against C with the capacitor isolated? The acceptable range is 4.70–5.30 µF.',
 gauges:'Compare both saturation temperatures with the actual clamped lines after the unit stabilizes. What does the liquid reserve tell you?',
 leakTest:'Use the electronic leak detector in Service. Can you locate the leak before recommending a repair?',
 lines:'Compare the drier inlet and outlet. Can a temperature drop localize the restriction?',
 coil:'Look through the outdoor fin passages. What happens to head pressure when heat cannot escape?',
 air:'Compare return and supply static, filter loss and flow. What should you resolve before judging the charge?',
 filter:'Inspect the return filter. Does its condition agree with the pressure loss?',
 fan:'Inspect the outdoor fan under demand. Does its actual motion agree with the contactor state?',
 demand:'Measure Y to C at the furnace during cooling. Compare it with voltage at the outdoor relay over at least 35 simulated seconds.',
 coilV:'During cooling, compare A1–A2 with Y–C. Does the available voltage exceed the 20 V pickup threshold?',
 ohm:'A powered coil can still be open. What would isolated A1–A2 resistance tell you?',
 delivery:'Compare airflow at the blower with the total reaching the registers. Where could air escape?',
 float:'Check across X1 and R. Is the upstream voltage reaching the control board?',
 pan:'Inspect the condensate pan. Why might a protective switch interrupt R?',
 source:'What voltage do you have between X1 and C upstream of the board?',
 fuse:'Isolate both feeds and inspect the fuse and low-voltage wiring. What could open a fuse?',
 draft:'Compare the inducer pressure tap with −0.90 in. w.c. Does the switch agree with the draft?',
 hsi:'What is the isolated resistance between H1 and H2? Compare with 40–90 Ω.',
 sequence:'Watch the heat sequence. What was the last step that completed successfully?',
 signal:'Compare flame appearance with flame proof. The board needs at least 1 µA on this model.',
 amps:'Clamp only the compressor wire during steady operation. How does the current compare with the load?',
 inducerA:'Compare inducer branch current with measured draft during a heat request.'
}
export function advice(s,q,p){
 const seen=new Set(s.notes.filter(n=>n.valid&&n.revision===s.fixed.length).map(n=>n.k))
 const last=s.notes[0]
 const context=last?'You logged '+labels[last.k]+' at '+last.value+'. ':''
 if(/safe|power|isolate|energ|shock|gas leak/i.test(q))return 'This is a virtual fixture. Use the safety station before opening covers or testing resistance or capacitance. Real work requires qualified personnel, proper isolation and OEM procedures.'
 if(/subcool|superheat|pressure|charge/i.test(q))return 'Use dew temperature for superheat and bubble temperature for subcooling. '+(seen.has('gauges')&&p.stable?'Right now, '+p.suction+' − '+(p.suction-p.sh).toFixed(1)+' gives '+p.sh+' °F SH. '+(p.liquid+p.sc).toFixed(1)+' − '+p.liquid+' gives '+p.sc+' °F SC. What does airflow suggest?':'First check airflow, then connect both hoses, open the sensor valves and fit both line probes.')
 if(/read|explain|interpret/i.test(q)&&last)return context+(last.valid?'Which other measurement would rule out an alternative? ':'The sample was taken outside the required conditions. Check demand, airflow and stabilization.')+(cues[last.k]||'Compare with the nameplate.')
 if(!s.ids.length)return 'Run the system after the repair and compare the temperature difference, airflow and operating state with the nameplate.'
 const priority=['drain','fuse','motor','draft','igniter','sensor','contact','drop','fan','blower','filter','leak','coil','restriction','charge','over']
 const k=priority.find(f=>s.ids.includes(f))
 const path={drain:['float','pan'],fuse:['source','fuse'],motor:['draft','inducerA'],draft:['sequence','draft'],igniter:['sequence','hsi'],sensor:['sequence','signal'],contact:['coilV','ohm'],drop:['demand','coilV'],fan:['fan','cap'],blower:['vent','blowerCap'],filter:['air','filter'],leak:['air','delivery'],coil:['coil','gauges'],restriction:['gauges','lines'],charge:['air','gauges','leakTest'],over:['gauges','amps']}[k]
 const next=path.find(t=>!seen.has(t))
 return context+(next?cues[next]:'You have two relevant readings. Explain how they support your diagnosis, then check your proposed repair.')
}
export function conversation(s){
 return `<small>Field coach · ${s.assists} prompts</small>
 <p>Each prompt costs 3 training points. The coach uses your current measurements. On-device AI is optional on supported browsers.</p>
 ${s.chat.map(([q,a])=>'<div class="chatLine mine">'+esc(q)+'</div><div class="chatLine">'+esc(a)+'</div>').join('')}
 <div class="pillrow">${b('hint:next','Next check')+b('hint:read','Explain last reading')+b('hint:charge','SH and SC')}</div>
 <form id="coachForm"><label>Your question<input id="question" maxlength="300" required placeholder="What else would you check?"></label>
 ${window.LanguageModel?'<label><input type="checkbox" id="ai" style="width:auto"> Use installed browser AI</label>':''}
 <button class="primary wide">Ask coach</button></form>`
}
export async function localQuestion(s,q,fallback){
 let session
 try{
   if(await window.LanguageModel.availability()!=='available')return fallback+' On-device model unavailable.'
   session=await window.LanguageModel.create()
   const answer=await session.prompt('Teach residential HVAC in this virtual simulator. Ask one diagnostic question in at most 45 words. Never give live repair instructions, bypasses or a final diagnosis. Refer only to the simulated readings supplied. Evidence '+JSON.stringify(s.notes.slice(0,5))+' Teaching context '+fallback+' Learner question '+q)
   return 'On-device AI · '+answer
 }catch{return fallback+' On-device model unavailable.'}finally{session?.destroy()}
}
