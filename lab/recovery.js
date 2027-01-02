import {mountPad,leavePad} from './pad.js'
import {$,b,row} from './ui.js'

// Each station starts with the previous station's isolated connections removed.
const stations=[
 ['Recover','Recovery machine','Recovery tank',[
 ['Place recovery tank on scale'],['Blue hose','gas','low'],['Red hose','liquid','high'],['Yellow hose','service','in'],['Outlet hose','out','tank'],
 ['Check rated fill limit, tare and available capacity'],['Evacuate service hoses'],['Open recovery tank inlet'],['Confirm closed recovery path and open valves'],['Recover into tank'],['Self-purge machine into tank'],['Verify recovery and no rebound, isolate and capture hose contents'],['Remove outlet','out','tank'],['Remove yellow','service','in'],['Remove red','liquid','high'],['Remove blue','gas','low']]],
 ['Repair & test','Regulator','Dry nitrogen',[
 ['Repair leaking liquid joint'],['Fit regulator','tank','in'],['Test hose','out','service'],['Red hose','liquid','high'],['Run regulated dry nitrogen leak test at fixture test pressure'],['Check joints and hold, then end the nitrogen test at zero gauge pressure'],['Remove red','liquid','high'],['Remove test hose','out','service'],['Remove regulator','tank','in']]],
 ['Evacuate','Vacuum pump','Micron gauge',[
 ['Blue hose','gas','low'],['Vacuum hose','service','in'],['Fit gauge','liquid','tank'],['Open vacuum path & run pump'],['Isolate system from pump and start decay test'],['Remove pump hose after decay test and tool isolation','service','in'],['Remove gauge','liquid','tank'],['Remove blue','gas','low']]],
 ['Charge','Line evacuator','Supply tank',[
 ['Place supply tank on scale'],['Red hose','liquid','high'],['Yellow hose','tank','service'],['Evacuation hose','low','in'],['Evacuate charging lines · tank closed'],['Isolate evacuator'],['Remove evacuation hose','low','in'],['Prime sealed line with R-410A liquid · unit isolated'],['Tare scale after priming'],['Weigh in charge'],['Close valves & recover hose contents'],['Remove yellow','tank','service'],['Remove red','liquid','high'],['Check service caps, seals and valve positions']]]
]
// Coordinates in the service pad viewBox. Large tap targets lead to the actual
// fittings so adjacent ports stay distinguishable on narrow phones.
const ports={gas:[93,170,'Gas'],liquid:[149,198,'Liquid'],low:[210,187,'Low'],service:[264,187,'Center'],high:[318,187,'High'],in:[33,298,'In'],out:[94,298,'Out'],tank:[258,242,'Valve']}
const colors={gas:'#48aaff',liquid:'#ff6252',low:'#48aaff',high:'#ff6252',service:'#ffcb49',in:'#ffcb49',out:'#7ddbb3',tank:'#ffcb49'}
function scene(photo,r,tool,tank,display){
 const st=r.stage, gauge=st===2, scale=st===0||st===3,onScale=scale&&r.step>0
 const tankX=scale&&!onScale?183:258
 const targets={...ports,tank:[tankX,gauge?341:st===1?233:242,gauge?'Gauge':'Valve']}
 const mounted=st===1&&r.lines.some(([from])=>from==='tank')
 if(st===1){
   targets.in=mounted?[211,287,'In']:[134,327,'In']
   targets.out=mounted?[117,255,'Out']:[34,327,'Out']
   targets.tank=[263,249,'Valve']
 }
 const keys=Object.keys(targets).filter(k=>k!=='out'||st<2)
 const fittings={gas:[140,159],liquid:[140,173],low:[242,160],service:[265,162],high:[287,160],
   in:[[44,310],mounted?[232,256]:[139,333],[83,281],[83,281]][st],
   out:st===1?mounted?[154,256]:[20,333]:[66,310],tank:targets.tank}
 const piece=(tile,x,y,w,name)=>`<div class="piece item${tile}" role="img" aria-label="${name}" style="left:${x/3.6}%;top:${y/4.2}%;width:${w/3.6}%;background-position:${tile%3*50}% ${Math.floor(tile/3)*50}%"></div>`
 const caption=(x,y,t,w=158)=>`<rect x="${x-w/2}" y="${y-15}" rx="5" width="${w}" height="22" fill="#0d151ff0"/><text x="${x}" y="${y}" font-size="12" fill="white" font-weight="600" text-anchor="middle">${t}</text>`
 const shadow=(x,y,w)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="13" fill="url(#padShadow)"/>`
 const dial=(x,y)=>`<path transform="rotate(${[r.step>=10?0:110,r.step===5?145:0,r.step>=4?-32:0,r.step>=9&&r.step<=10?115:0][st]} ${x} ${y})" stroke="#101928" stroke-width="2.5" d="M${x} ${y}l-15 13"/>`
 const hose=(a,c,i)=>{
   const [x,y]=targets[a],[u,v]=targets[c]
   if(mounted&&a==='tank')return '<path d="M232 256L258 250" stroke="#cd983f" stroke-width="9"/>'
   const d=a==='tank'?`M${x} ${y} C354 349 361 208 ${u} ${v}`:
     mounted&&a==='out'?`M${x} ${y} C26 373 352 420 ${u} ${v}`:
     a==='gas'||a==='liquid'?`M${x} ${y} C${x-14} ${260+i*32} ${u} ${244+i*28} ${u} ${v}`:
     `M${x} ${y} C${x} ${Math.max(y,v)+82} ${u+42} ${Math.max(y,v)+61} ${u} ${v}`
   const flowing=[r.step===10||r.step===11&&a==='out',r.step===5,gauge&&r.step===4&&a!=='liquid',r.step===10][st]
   const reverse=a==='liquid'&&(st===1||st===3)
   const flow=flowing?`<path class="transfer" d="${d}" fill="none" stroke="white" stroke-width="2.6" stroke-dasharray="4 19" style="animation-direction:${reverse?'reverse':'normal'}"/>`:''
   return ['#14101388','#292527',colors[a],'#fff7'].map((color,j)=>`<path d="${d}" transform="translate(0 ${[4,0,0,-1.4][j]})" fill="none" stroke="${color}" stroke-width="${[9,7,5,1][j]}"/>`).join('')+flow
 }
 return `<div class="serviceBench">
 <img class="padUnit" src="${photo}" alt="Isolated R-410A split system">
 <svg viewBox="0 0 360 420" aria-hidden="true">
 <defs><radialGradient id="padShadow"><stop stop-color="#170e06" stop-opacity=".81"/><stop offset="1" stop-color="#1b120a" stop-opacity="0"/></radialGradient>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".63" numOctaves="3" stitchTiles="stitch"/></filter></defs>
 <path d="M0 268L360 239M154 255L192 420" stroke="#41362d55" stroke-width="2"/>
 <rect y="232" width="360" height="188" filter="url(#grain)" opacity=".45"/>
 ${(mounted?'':shadow(78,378,91))+shadow(tankX,scale?363:376,60)+(scale?shadow(267,384,100):'')}
 </svg>
 ${piece(2,194,28,142,'Manifold')}
 ${scale?piece(5,192,303,164,'Refrigerant scale'):''}
 ${mounted?piece(6,149,200,88,tool):piece([0,6,3,3][st],6,239,146,tool)}
 ${piece([1,7,8,4][st],tankX-(gauge?52:72),gauge?248:st===1?231:220,gauge?104:144,tank)}
 <svg viewBox="0 0 360 420" aria-hidden="true">
 ${dial(236,94)+dial(295,94)}
 ${keys.map(k=>`<path d="M${targets[k].slice(0,2)}L${fittings[k].slice(0,2)}" fill="none" stroke="#362d24" stroke-width="6"/><path d="M${targets[k].slice(0,2)}L${fittings[k].slice(0,2)}" stroke="#e9b45e" stroke-width="4"/>`).join('')}
 ${r.lines.map(([a,c],i)=>hose(a,c,i)).join('')}
 ${caption(65,19,'R-410A · OFF',111)}
 ${gauge?`<rect x="238" y="266" width="40" height="22" fill="#a0ae85"/><text id="micronDisplay" x="258" y="281" font-size="14" text-anchor="middle" fill="#182019">${r.step>4?'410':r.step>3?'350':'—'}</text>`:''}
 ${caption(79,403,tool,150)+caption(266,403,tank,178)}
 <g id="photoMass">${caption(269,372,display,117)}</g>
 </svg>
 ${keys.map(k=>{
 const [x,y,name]=targets[k]
 return `<button data-port="${k}" style="left:${x/3.6}%;top:${y/4.2}%;--ring:${colors[k]}" class="${r.lines.some(l=>l.includes(k))?'fitted':''}">${name}</button>`
 }).join('')}</div>`
}
function padScene(r){
 const keys=Object.keys(ports).filter(k=>k!=='out'||r.stage<2)
 return `<div class="padArea">
 <div id="padWorld"><svg id="padTethers" aria-hidden="true"></svg>
 ${keys.map(k=>`<button type="button" data-port="${k}" style="--ring:${colors[k]}" class="${r.lines.some(l=>l.includes(k))?'fitted':''}">${k==='tank'&&r.stage===2?'Gauge':ports[k][2]}</button>`).join('')}
 <div id="padMass"></div>
 <div class="padZoom"><button id="padIn" aria-label="Zoom in">+</button><button id="padOut" aria-label="Zoom out">−</button></div>
 </div>
 <div class="padMenu"><button id="padMode"></button><button id="padView">Recenter</button><button id="padReset">Reset tools</button></div>
 <div class="padMenu"><select id="padSelect" aria-label="Selected tool"></select><label>Lift<input id="elevation" type="range" min="0" max="2.8" step=".01"></label><label>Turn<input id="spinPad" type="range" min="-3.15" max="3.15" step=".01"></label></div>
 <div id="padHelp"></div></div>`
}
export function recovery(photo,s,show,persist,done,practice=false){
 const r=s.rig
 if(!r.lines)Object.assign(r,{stage:0,step:0,actions:[],lines:[]})
 const {stage,step,extra}=r
 const [name,tool,tank,steps]=stations[stage]
 const [baseTask,a,c]=steps[step],mass=104+extra,charge=baseTask==='Weigh in charge'
 const pro=!!s.service
 const task=stage===1&&step===0?({restriction:'Replace restricted liquid drier under simulated nitrogen flow',charge:'Repair confirmed joint and renew drier under simulated nitrogen flow',over:'Inspect circuit before recharging'}[s.service]||baseTask):baseTask
 const closedCircuit=s.service==='over'
 const station=closedCircuit&&stage>1?stage:stage+1
 const recovered=pro&&s.service!=='charge'?mass+(s.service==='over'?16:0):68
 if(pro){r.since??=Date.now();r.mass=recovered}
 const seconds=pro?({'0-10':Math.ceil((recovered-2)/22),'0-11':3,'1-5':3,'2-4':7,'2-5':6,'3-10':5}[stage+'-'+step]||0):0
 const until=seconds?r.since+seconds*1000:0
 const display=[
 step>10?'NET '+recovered+' oz':step>9?'NET '+(recovered-2)+' oz':step?'NET 0 oz':'Scale empty',
 step>5?'Hold passed':step>4?'Holding':'Isolated',
 step>4?'410 microns':step>3?'350 microns':'— µm',
 step>9?'−'+mass+' oz':step>8?'0 oz':step?'20 lb 0 oz':'Scale empty'
 ][stage]
 const readout=seconds?'Measuring…':display
 const endpoint=k=>k==='tank'?(stage===2?'Gauge':'Valve'):ports[k][2]
 const spec=stage===3||practice&&stage===0&&!step
 show('rig','Recovery & charging',`<div class="benchWrap">
 <small>${practice?'Practice':'Work order'} · ${station}/${closedCircuit?3:4} · ${name} · Step ${step+1} of ${steps.length}</small>
 <progress style="width:100%;accent-color:#ff863e" value="${step}" max="${steps.length}"></progress>
 <div class="padMenu"><button id="photoRig" aria-pressed="${!r.three}">Photo</button><button id="spaceRig" aria-pressed="${!!r.three}">3D workspace</button></div>
 ${r.three?padScene(r):scene(photo,r,tool,tank,readout)}
 <form id="advanceRig">
 ${a?`<strong>${task} · ${endpoint(a)} ↔ ${endpoint(c)}</strong>`:''}
 ${spec?row('Nameplate · 6 lb 8 oz','Line +'+extra+' oz'):''}
 ${practice&&!stage&&!step?'<label>Training unit<select id="fixture"><option value="8">Split A · +8 oz line correction</option><option value="12" '+(extra===12?'selected':'')+'>Split B · +12 oz line correction</option></select></label>':''}
 ${charge?'<label>Total charge in ounces<input id="weight" type="number" inputmode="decimal" min="0" required></label>':''}
 ${pro?'<div id="pumpTrace"></div>':''}
 ${seconds?'<progress id="transferClock" aria-label="Accelerated service time" max="'+seconds+'" value="0"></progress>':''}
 <div id="rigError" role="status">${a?'Tap both fittings in either order.':stage===0&&step===10?'Closed transfer to the recovery cylinder. No venting.':''}</div>
 <button class="primary wide" disabled>${task}</button></form>
 <details><summary>Service log · ${r.actions.length}</summary>${r.actions.map(x=>'<p>'+x+'</p>').join('')}</details>
 <p>Virtual equipment only. Safety interlocks, isolation and transfers are simulated. Real service requires qualified personnel and manufacturer procedures.</p>
 ${practice?b('studio:home','Academy','arrow-left','link'):''}</div>`,true)
 if($('fixture'))$('fixture').onchange=e=>{r.extra=Number(e.target.value);refresh()}
 function refresh(){persist();recovery(photo,s,show,persist,done,practice)}
 const btn=$('advanceRig').querySelector('button'),msg=$('rigError')
 btn.dataset.until=until
 if(seconds&&$('micronDisplay'))$('micronDisplay').textContent='—'
 btn.dataset.pair=a?'1':''
 btn.disabled=!!a||Date.now()<until
 function waiting(){
   if(Date.now()>=until)return false
   msg.textContent='Wait for the timed measurement to finish.'
   return true
 }
 $('spaceRig').onclick=()=>{r.three=true;refresh()}
 $('photoRig').onclick=()=>{r.three=false;refresh()}
 if(r.three){
   try{
     document.querySelector('dialog').classList.add('padDialog')
     mountPad(r,tool,tank,readout,persist)
   }catch(error){
     console.warn(error)
     r.three=false;refresh()
     $('rigError').textContent='3D unavailable in this browser. Continue in the photo workspace.'
     return
   }
 }else leavePad()
 let first=null
 for(const el of document.querySelectorAll('[data-port]'))el.onclick=()=>{
   if(waiting())return
   const k=el.dataset.port
   if(!a){msg.textContent='Complete the equipment step below first.';return}
   if(![a,c].includes(k)){
     msg.textContent='Wrong fitting. Use '+endpoint(a)+' and '+endpoint(c)+'.'
     return
   }
   if(!first||first===k){
     first=first?null:k
     el.classList.toggle('chosen',!!first)
     msg.textContent=first?'Now tap '+endpoint(first===a?c:a)+'.':'Tap both fittings.'
     return
   }
   btn.disabled=false
   btn.click()
 }
 $('advanceRig').onsubmit=e=>{
   e.preventDefault()
   if(btn.disabled||waiting())return
   if(charge&&$('weight').valueAsNumber!==mass){
     msg.textContent='Transfer blocked. Multiply pounds by 16, add remaining ounces and line correction.'
     return
   }
   if(pro&&stage===2&&step===5)r.actions.push('Vacuum isolated · 350 → 410 microns · decay passed · service tools isolated')
   if(pro&&stage===0&&step===11)r.actions.push('Recovery complete · '+recovered+' oz · rebound check passed')
   if(pro&&stage===1&&step===5)r.actions.push('Nitrogen test · no simulated pressure loss or leaks at joints')
   if(a){
     if(task.startsWith('Remove'))r.lines=r.lines.filter(pair=>!pair.includes(a))
     else r.lines.push([a,c])
   }
   r.actions.push(task+(a?' · '+endpoint(a)+' ↔ '+endpoint(c):charge?' · '+mass+' oz':stage===0&&step===10&&!pro?' · '+recovered+' oz':stage===2&&step===4?' · 350 microns':''))
   if(++r.step===steps.length){r.step=0;r.stage++;if(closedCircuit&&r.stage===1)r.stage++;delete r.layout}
   if(pro)r.since=Date.now()
   if(r.stage===stations.length){done();return}
   refresh()
 }
}
