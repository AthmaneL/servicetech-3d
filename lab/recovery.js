import {$,b,row} from './ui.js'

// Each station starts with the previous station's isolated connections removed.
const stations=[
 ['Recover','Recovery machine','Recovery tank',[
 ['Place recovery tank on scale'],['Blue hose','gas','low'],['Red hose','liquid','high'],['Yellow hose','service','in'],['Outlet hose','out','tank'],
 ['Check tank capacity & isolate air'],['Evacuate service hoses'],['Open recovery tank inlet'],['Open manifold & machine valves'],['Recover into tank'],['Self-purge machine into tank'],['Close valves & capture residual refrigerant'],['Remove outlet','out','tank'],['Remove yellow','service','in'],['Remove red','liquid','high'],['Remove blue','gas','low']]],
 ['Repair & test','Regulator','Dry nitrogen',[
 ['Repair leaking liquid joint'],['Fit regulator','tank','in'],['Test hose','out','service'],['Red hose','liquid','high'],['Run regulated pressure test'],['Check hold & finish nitrogen test'],['Remove red','liquid','high'],['Remove test hose','out','service'],['Remove regulator','tank','in']]],
 ['Evacuate','Vacuum pump','Micron gauge',[
 ['Blue hose','gas','low'],['Vacuum hose','service','in'],['Fit gauge','liquid','tank'],['Open vacuum path & run pump'],['Isolate pump & check decay'],['Remove pump hose','service','in'],['Remove gauge','liquid','tank'],['Remove blue','gas','low']]],
 ['Charge','Line evacuator','Supply tank',[
 ['Place supply tank on scale'],['Red hose','liquid','high'],['Yellow hose','tank','service'],['Evacuation hose','low','in'],['Evacuate charging lines · tank closed'],['Isolate evacuator'],['Remove evacuation hose','low','in'],['Tare scale'],['Open supply & prime sealed line'],['Weigh in charge'],['Close valves & recover hose contents'],['Remove yellow','tank','service'],['Remove red','liquid','high'],['Reassemble & finish']]]
]
const ports={gas:[38,136,'Gas'],liquid:[108,136,'Liquid'],low:[202,136,'Low'],service:[265,136,'Center'],high:[328,136,'High'],in:[50,242,'In'],out:[129,242,'Out'],tank:[276,242,'Valve']}
const colors={gas:'#48aaff',liquid:'#ff6252',low:'#48aaff',high:'#ff6252',service:'#ffcb49',in:'#ffcb49',out:'#7ddbb3',tank:'#ffcb49'}
const material=(id,a,c)=>`<linearGradient id="${id}"><stop stop-color="${a}"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="${a}"/></linearGradient>`
function scene(photo,r,tool,tank,display){
 const st=r.stage, gauge=st===2, onScale=(st===0||st===3)&&r.step>0
 const label=(x,y,t,size=11)=>`<text x="${x}" y="${y}" font-size="${size}" fill="white" font-weight="700" text-anchor="middle">${t}</text>`
 const angle=[r.step>=10?0:r.step>=9?110:0,r.step===5?145:0,r.step>=4?-32:0,r.step===9||r.step===10?115:0][st]
 const dial=(x,c)=>`<circle cx="${x}" cy="52" r="35" fill="#15202b" stroke="${c}" stroke-width="6"/><circle cx="${x}" cy="52" r="27" fill="none" stroke="#aaa" stroke-width="5" stroke-dasharray="1 5"/><path transform="rotate(${angle} ${x} 52)" stroke="white" stroke-width="2" d="M${x} 52l-16 13"/>`
 const keys=Object.keys(ports).filter(k=>k!=='out'||st<2)
 return `<div class="serviceBench"><svg viewBox="0 0 360 380" width="100%" aria-hidden="true">
 <defs>${material('steel','#425062','#dee6ed')}${material('brass','#926321','#ffe397')}${material('bodyTank',st===3?'#823453':'#475465',st===3?'#ffaccd':'#c3d0da')}</defs>
 <image href="${photo}" width="150" height="117" preserveAspectRatio="xMidYMid slice"/>
 <rect x="9" y="8" width="83" height="19" rx="4" fill="#091018"/>${label(50,21,'R-410A • OFF')}
 <rect x="182" y="85" width="164" height="42" rx="6" fill="url(#steel)"/>
 ${dial(220, '#399feb')}${dial(308,'#eb5141')}${label(220,52,'LO')}${label(308,52,'HI')}
 <rect x="15" y="255" width="150" height="110" rx="13" fill="#233140" stroke="#657989" stroke-width="4"/>
 <rect x="23" y="265" width="134" height="25" rx="4" fill="#101923"/>${label(90,282,tool,13)}
 <circle cx="60" cy="326" r="29" fill="#090d12" stroke="#596775" stroke-width="4"/>
 ${[10,16,22].map(i=>`<circle cx="60" cy="326" r="${i}" stroke="#596775" fill="none"/>`).join('')}
 <rect x="107" y="307" width="30" height="38" rx="5" fill="#101721"/><circle cx="122" cy="324" r="8" fill="${r.step?'#58d9b0':'#667787'}"/>
 ${gauge?`<rect x="218" y="264" width="118" height="70" rx="12" fill="#d88925"/>`:`<rect x="250" y="233" width="52" height="42" rx="5" fill="none" stroke="url(#steel)" stroke-width="6"/>
 <rect x="227" y="258" width="98" height="85" rx="22" fill="url(#bodyTank)"/>
 <path d="M227 282Q227 257 252 257H300Q325 257 325 282Z" fill="${st===0?'#efbe32':'url(#bodyTank)'}"/>`}
 <rect x="231" y="288" width="90" height="23" rx="3" fill="#17202e"/>${label(276,303,tank)}
 <rect x="207" y="342" width="138" height="32" rx="5" fill="${onScale?'#56616b':'#182634'}"/>${label(276,363,display,13)}
 ${r.lines.map(([a,c],i)=>{
 const [x,y]=ports[a],[u,v]=ports[c],h=Math.max(y,v)+40+i*11
 const d=y===v?`M${x} ${y} C${x} ${h} ${u} ${h} ${u} ${v}`:
   y<v?`M${x} ${y} C${x} 219 ${u} 164 ${u} ${v}`:
   `M${x} ${y} C${x} 164 ${u} 219 ${u} ${v}`
 return ['#060a10',colors[a],'#ffffff55'].map((color,j)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${[10,6,1][j]}"/>`).join('')
 }).join('')}</svg>
 ${keys.map(k=>{
 const [x,y,name]=ports[k]
 return `<button data-port="${k}" style="left:${x/3.6}%;top:${y/3.8}%;--ring:${colors[k]}" class="${r.lines.some(l=>l.includes(k))?'fitted':''}">${k==='tank'&&gauge?'Gauge':name}</button>`
 }).join('')}</div>`
}
export function recovery(photo,s,show,persist,done,practice=false){
 const r=s.rig
 if(!r.lines)Object.assign(r,{stage:0,step:0,actions:[],lines:[]})
 const {stage,step,extra}=r
 const [name,tool,tank,steps]=stations[stage]
 const [task,a,c]=steps[step],mass=104+extra,charge=task==='Weigh in charge'
 const display=[
 step>10?'NET 68 oz':step>9?'NET 66 oz':step?'NET 0 oz':'Scale empty',
 step>5?'Hold passed':step>4?'Holding':'Isolated',
 step>4?'410 microns':step>3?'350 microns':'— µm',
 step>9?'−'+mass+' oz':step>7?'0 oz':step?'20 lb 0 oz':'Scale empty'
 ][stage]
 const endpoint=k=>k==='tank'?(stage===2?'Gauge':'Valve'):ports[k][2]
 const spec=stage===3||practice&&stage===0&&!step
 show('rig','Recovery & charging',`<div class="benchWrap">
 <small>${practice?'Practice':'Work order'} · ${stage+1}/4 · ${name} · Step ${step+1} of ${steps.length}</small>
 <progress style="width:100%;accent-color:#ff863e" value="${step}" max="${steps.length}"></progress>
 ${scene(photo,r,tool,tank,display)}
 <form id="advanceRig">
 ${a?`<strong>${task} · ${endpoint(a)} ↔ ${endpoint(c)}</strong>`:''}
 ${spec?row('Nameplate · 6 lb 8 oz','Line +'+extra+' oz'):''}
 ${practice&&!stage&&!step?'<label>Training unit<select id="fixture"><option value="8">Split A · +8 oz line correction</option><option value="12" '+(extra===12?'selected':'')+'>Split B · +12 oz line correction</option></select></label>':''}
 ${charge?'<label>Total charge in ounces<input id="weight" type="number" inputmode="decimal" min="0" required></label>':''}
 <div id="rigError" role="status">${a?'Tap both fittings in either order.':stage===0&&step===10?'Closed transfer to the recovery cylinder. No venting.':''}</div>
 <button class="primary wide" disabled>${task}</button></form>
 <details><summary>Service log · ${r.actions.length}</summary>${r.actions.map(x=>'<p>'+x+'</p>').join('')}</details>
 <p>Virtual equipment only. Safety interlocks, isolation and transfers are simulated. Real service requires qualified personnel and manufacturer procedures.</p>
 ${practice?b('studio:home','Academy','arrow-left','link'):''}</div>`,true)
 if($('fixture'))$('fixture').onchange=e=>{r.extra=Number(e.target.value);refresh()}
 function refresh(){persist();recovery(photo,s,show,persist,done,practice)}
 const btn=$('advanceRig').querySelector('button'),msg=$('rigError')
 btn.disabled=!!a
 let first=null
 for(const el of document.querySelectorAll('[data-port]'))el.onclick=()=>{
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
   if(btn.disabled)return
   if(charge&&$('weight').valueAsNumber!==mass){
     msg.textContent='Transfer blocked. Multiply pounds by 16, add remaining ounces and line correction.'
     return
   }
   if(a){
     if(task.startsWith('Remove'))r.lines=r.lines.filter(pair=>!pair.includes(a))
     else r.lines.push([a,c])
   }
   r.actions.push(task+(a?' · '+endpoint(a)+' ↔ '+endpoint(c):charge?' · '+mass+' oz':stage===0&&step===10?' · 68 oz':stage===2&&step===4?' · 410 microns':''))
   if(++r.step===steps.length){r.step=0;r.stage++}
   if(r.stage===stations.length){done();return}
   refresh()
 }
}
