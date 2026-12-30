import {$,b,icon,esc,row} from './ui.js'

// This fictional bench automates the hazardous and equipment-specific operations.
const tasks=[
 ['Recovery circuit','Connect both ends of the simulated recovery train.',['Connect system to recovery machine','Connect machine to recovery cylinder']],
 ['Recover','The station has verified cylinder capacity and compatibility. Recover the remaining refrigerant before opening the virtual circuit.',['Run recovery machine']],
 ['Leak repair','The station isolated the leak at the liquid connection.',['Repair leaking connection']],
 ['Integrity check','The training station uses its approved dry nitrogen test profile and simulates release of the test gas after a successful hold.',['Run pressure hold test']],
 ['Evacuation','The exercise requires a vacuum measurement at the system and an isolated decay test.',['Connect vacuum pump','Connect micron gauge','Evacuate system','Isolate and check decay']],
 ['Charge by weight','Use the fictional nameplate and line correction. The virtual station handles transfer.',['Place supply cylinder on scale','Tare scale','Connect charging line','Charge to calculated weight']],
 ['Commission','Disconnect the virtual service equipment and perform the final operating checks under demand.',['Remove service rig and reassemble']]
]
export function recovery(s,show,persist,done){
 const r=s.rig
 const [name,help,steps]=tasks[r.stage]
 const progress=tasks.map((t,i)=>`<span class="${i<=r.stage?'lit':''}"></span>`).join('')
 const mass=104+r.extra
 const evacuated=r.stage>4||r.stage===4&&r.step>=3
 const readings=[
   row('Recovered',r.stage>=2?'68 oz':'0 oz'),
   row('Leak test',r.stage>3?'Hold passed':'Pending'),
   row('Vacuum',r.stage>4?'410 microns · hold passed':evacuated?'350 microns':'—'),
   row('Installed charge',r.stage>=6?mass+' oz':'0 oz')
 ].join('')
 const connection=r.stage===0?[[0,1],[1,2]][r.step]:r.stage===4?[[0,1],[2,1]][r.step]:null
 const charge=r.stage===5&&r.step===3
 show('rig','Refrigerant service',`<div class="rigProgress">${progress}</div><small>Station ${r.stage+1} of 7 · virtual only</small>
 <h3>${name}</h3><p>${help}</p>
 ${connection?'<p>Select the two linked components in the diagram to fit the virtual hose.</p>':''}
 <div class="rig">${(r.stage<=1?[['air-vent','System'],['cpu','Recovery'],['battery-charging','Cylinder']]:r.stage<4?[['wrench','Joint'],['gauge','Test rig']]:r.stage===4?[['cpu','Pump'],['air-vent','System'],['gauge','Microns']]:[['battery-charging','Supply'],['gauge','Scale'],['air-vent','System']]).map(([ic,label],i)=>`<button type="button" data-port="${i}" ${connection?"":"disabled"} class="${i<=r.step||r.stage===1||r.stage===6?'lit':''}">${icon(ic,30)}${label}</button>`).join('')}</div>
 <div class="data">${readings}</div>
 ${r.stage===5?row('Factory charge','6 lb 8 oz')+row('Line correction','+ '+r.extra+' oz'):''}
 ${steps.map((t,i)=>i<r.step?'<p>'+icon('circle-check',16)+' '+esc(t)+'</p>':'').join('')}
 <form id="advanceRig">${charge?'<label>Total charge · ounces<input id="weight" type="number" min="0" step="any" required></label>':''}
 <p id="rigError" role="status"></p><button class="primary wide" ${connection?"disabled":""}>${steps[r.step]} ${icon('arrow-right',16)}</button></form>
 <p>Simulated steps and fixture values only. Actual recovery, pressure testing and charging require trained personnel and equipment-specific procedures.</p>`)
 let first=null
 if(connection)for(const port of document.querySelectorAll('[data-port]'))port.onclick=()=>{
   const i=Number(port.dataset.port)
   if(first===null){first=i;port.classList.add('chosen');return}
   const matched=first!==i&&connection.includes(first)&&connection.includes(i)
   document.querySelectorAll('[data-port]').forEach(el=>el.classList.remove('chosen'))
   first=null
   $('rigError').textContent=matched?'Connection checked. Confirm to continue.':'Check the two endpoints in the step below.'
   $('advanceRig').querySelector('button').disabled=!matched
 }
 $('advanceRig').onsubmit=e=>{
   e.preventDefault()
   if(charge&&$('weight').valueAsNumber!==mass){
     $('rigError').textContent='Transfer blocked. Convert pounds to ounces, include the line correction and check the total.'
     return
   }
   r.actions.push(steps[r.step]+(charge?' · '+mass+' oz':r.stage===1?' · 68 oz':r.stage===4&&r.step===3?' · 410 microns':''))
   if(++r.step===steps.length){r.step=0;r.stage++}
   if(r.stage===tasks.length){done();return}
   persist();recovery(s,show,persist,done)
 }
}
