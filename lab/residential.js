import {icon,esc,$} from './ui.js'

const systems={split:['Split AC','snowflake'],furnace:['Gas furnace','flame'],heatpump:['Heat pump','air-vent']}
const normalize=t=>t.toLowerCase().replace(/a\/c/g,'ac').replace(/[^a-z0-9]+/g,' ').trim()

// Only search information a technician would have before the visit.
export function directory(items,extras=''){
 const buttons=[['all','All'],...Object.entries(systems).map(([id,[label]])=>[id,label])]
 return `<div id="directory">
 <div class="equipmentTabs" aria-label="Equipment" role="group">${buttons.map(([id,t])=>`<button data-system="${id}" aria-pressed="${id==='all'}">${t}</button>`).join('')}</div>
 <input type="search" id="symptoms" aria-label="Find a service call" placeholder="Search symptoms or call number">
 ${extras}
 <div class="resultLine"><small id="resultCount" role="status"></small><button id="resetSearch">Reset filters</button></div>
 <div class="grid" id="jobs">${items.map(item=>{
   const {id,system,title,action,complaint,complete,active,mode}=item
   const [name,ic]=systems[system]
   const symptom=system==='furnace'?'no heat':system==='split'?'no cooling':id==='SC-000301'?'no cooling':'no heat'
   const aliases=/blank thermostat/i.test(title)?'no power dead thermostat':/no air/i.test(title)?'no airflow vents fan':''
   return `<button class="call" data-act="${action}" data-kind="${system}" data-find="${normalize([id,name,title,complaint,mode,symptom,aliases].join(' '))}">
     ${icon(ic)}<div><small>${id} · ${mode}</small><b>${esc(title)}</b><span>${name}${active?' · Resume':complete?' · Verified':''}</span></div>
     ${icon(active?'play':complete?'circle-check':'chevron-right',17)}</button>`
 }).join('')}</div><p id="noCalls" hidden>No matching calls. Try a shorter symptom or reset the filters.</p></div>`
}
export function bindDirectory(){
 const tabs=[...$('directory').querySelectorAll('[data-system]')]
 let system='all'
 const filter=()=>{
   const terms=normalize($('symptoms').value).split(' ')
   let count=0
   for(const el of $('jobs').children){
     el.hidden=(system!=='all'&&el.dataset.kind!==system)||!terms.every(t=>el.dataset.find.includes(t))
     if(!el.hidden)count++
   }
   $('resultCount').textContent=count+(count===1?' call':' calls')
   $('noCalls').hidden=!!count
   for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.system===system))
 }
 for(const tab of tabs)tab.onclick=()=>{system=tab.dataset.system;filter()}
 $('symptoms').oninput=filter
 $('resetSearch').onclick=()=>{system='all';$('symptoms').value='';filter()}
 filter()
}

// These presets position virtual instruments only. The trainee records the result.
const clamp=['Compressor amps','A','comp-common'],fan=['Fan amps','A','fan-lead']
const line=['Line voltage','VAC','L1','L2'],load=['Load voltage','VAC','T1','T2']
const coil=['Coil voltage','VAC','A1','A2'],returnAir=['Return air','°F','return'],supply=['Supply air','°F','supply']
const manifold=['Manifold','Manifold'],draft=['Draft','Manometer','draft'],flame=['Flame signal','µA','FS','FS-GND']
const inlet=['Gas inlet','Manometer','inlet'],outlet=['Gas outlet','Manometer','outlet'],valve=['Valve voltage','VAC','GV','C']
const reversal=['O to C','VAC','O','C'],outdoor=['Outdoor air','°F','outdoor'],coilTemp=['Coil temp','°F','coil']
const checks={
 124:['Compare return and supply air. Connect both hoses and clamps to check superheat and subcooling.',returnAir,supply,manifold],
 125:['Compare voltage at the contactor load with compressor current during the start attempt.',load,clamp,fan],
 126:['Compare air temperatures and coil temperature. Check airflow before drawing conclusions about charge.',returnAir,supply,coilTemp,manifold],
 127:['Compare condensing saturation with outdoor air while the compressor runs. Check fan current.',outdoor,fan,manifold],
 128:['Check for incoming power, a call at the coil and voltage reaching the load.',line,coil,load],
 129:['Check whether power reaches the compressor. Compare its current to the fan current.',load,clamp,fan],
 130:['Compare the two motor currents with the voltage available at the contactor output.',load,fan,clamp],
 201:['Trace control power from the secondary through the fuse to the thermostat feed.', ['Secondary','VAC','SEC','C'],['Fuse output','VAC','FUSE-OUT','C'],['R to C','VAC','R','C']],
 202:['Advance to the inducer stage. Compare the motor command, current and draft.', ['Inducer volts','VAC','IND','L2'],['Inducer amps','A','inducer-lead'],draft],
 203:['Step through the draft and ignition stages. Watch when the ignition output appears.',draft,['Igniter volts','VAC','IGN','L2'],valve],
 204:['Check inlet pressure first. Use Next event to pause at the gas trial and compare the outlet with the valve command.',inlet,outlet,valve],
 205:['Compare inlet and outlet readings during the gas trial. The outlet normally falls to zero when the valve closes.',inlet,outlet,valve],
 206:['Use Next event until the burners light. Compare the flame signal with valve voltage before the flame drops out.',flame,valve,outlet],
 301:['This unit energizes O in cooling. Compare the command with the direction of the air temperature change.',reversal,returnAir,supply],
 302:['Compare outdoor air and coil temperatures over time. Check the fan and watch for a defrost command.',outdoor,coilTemp,fan,reversal],
 303:['Step forward in time. Check whether the reversing valve and fan return to heating operation.',reversal,fan,supply]
}
export function suggestedTests(id){
 const [tip,...presets]=checks[Number(id.slice(3))]||[]
 if(!tip)return ''
 return `<details id="suggested"><summary>Where should I test?</summary><p>${esc(tip)}</p>
 <div>${presets.map(([label,k,...points])=>`<button data-meter="${k}" data-points="${points.join(' ')}">${label}</button>`).join('')}</div></details>`
}
