import {testFace} from './bench.js'
import {plant,measured,isolated,names} from './plant.js'
import {record} from './tools.js'
import {clampBench,bindClamp} from './live.js'
import {b,$} from './ui.js'

const choices={contact:'Two-pole contactor',board:'Furnace board',cap:'Dual run capacitor',blower:'Blower capacitor',igniter:'Hot-surface igniter'}
const ranges=[['OFF','OFF'],['VAC','V~'],['Ω','Ω'],['µF','µF'],['A','A~']]
const angle=i=>-116+58*i
const color=i=>i?'#191b20':'#dd2926'
const leads=['Red','Black'],sockets=['V Ω µF','COM']
const advice={
 contact:'L1–L2 supply · T1–T2 load · A1–A2 coil. Isolate before coil resistance tests.',
 board:'X1 feeds R through the float. Check R, G, Y and W against C.',
 cap:'C–FAN 5 µF · C–HERM 45 µF · ±6%. Shown wires identify the isolated terminals.',
 blower:'B1–B2 · 10 µF ±6%. Test with the capacitor isolated and discharged.',
 igniter:'H1–H2 · 40–90 Ω cold. An open element reads OL.'
}
export function freshMeter(type='contact',ready=false){
 return {type,mode:ready?type==='cap'?'µF':'VAC':'OFF',plug:[ready,ready],tips:[],active:0,selected:null}
}
function fixture(type,s,p){
 if(!['igniter','blower'].includes(type))return testFace(type,s,p)
 const igniter=type==='igniter'
 return {pins:igniter?{H1:[25,79],H2:[75,79]}:{B1:[30,36],B2:[70,36]},panel:`<svg viewBox="0 0 300 300">
 <defs><linearGradient id="tin"><stop stop-color="#545962"/><stop offset=".32" stop-color="#f5fafc"/><stop offset=".68" stop-color="#afb8c7"/><stop offset="1" stop-color="#424952"/></linearGradient></defs>
 <rect width="300" height="300" fill="#293039"/>
 ${igniter?`<path d="M133 131V49Q133 32 150 32H160Q178 32 178 49V101Q178 117 162 117V58" fill="none" stroke="#101316" stroke-width="13"/>
 <rect x="109" y="120" width="93" height="63" rx="7" fill="#ded9cf"/>
 <path d="M133 183Q132 225 75 237 M171 183Q171 225 225 237" fill="none" stroke="#ddd9d2" stroke-width="9"/>`:
 `<rect x="38" y="107" rx="38" width="224" height="164" fill="url(#tin)"/><ellipse cx="150" cy="107" rx="111" ry="50" fill="url(#tin)" stroke="#b8c1c9" stroke-width="5"/><rect x="84" y="172" width="133" height="67" rx="4" fill="#26303e"/><text x="150" y="200">10 µF ±6%</text><text x="150" y="222">370 VAC</text>`}
 </svg>`}
}
function dial(){
 return `<div class="rubber"><div class="dmm">
 <div class="dmmBrand">ST 87 <span>TRUE RMS</span></div>
 <div class="benchRead" role="status"></div>
 <div class="selector">${ranges.map(([v,t],i)=>`<button data-range="${v}" style="left:${50+36*Math.sin(angle(i)*Math.PI/180)}%;top:${65-49*Math.cos(angle(i)*Math.PI/180)}%" aria-label="${v==='A'?'AC clamp':v}">${t}</button>`).join('')}
 <div id="rotary" role="slider" aria-label="Rotary selector" tabindex="0" aria-valuemin="0" aria-valuemax="4"><i></i></div></div>
 <div class="sockets">${[1,0].map(i=>`<button data-jack="${i}" style="--lead:${color(i)}"><i></i>${sockets[i]}</button>`).join('')}</div>
 </div></div>`
}
function rack(){
 return `<div class="rack"><div class="probeBar">${leads.map((t,i)=>`<button data-tip="${i}" style="--lead:${color(i)}"><i></i><span>${t}</span></button>`).join('')}</div>
 <div class="plugBar">${leads.map((t,i)=>`<button data-plug="${i}" style="--lead:${color(i)}" aria-label="${t} plug"><i></i>${t}</button>`).join('')}</div></div>`
}
export function manualMeter(s,m,show,blocked,live){
 const p=live?.sample||plant(s),cap=m.type==='cap',locked=cap&&s.power
 const extra=live?.controlFixture?.(s,m)
 const {panel,pins}=extra||fixture(m.type,s,p)
 const clamp=m.mode==='A'
 show('manual','Digital multimeter',`<div class="hands">
 <div class="dmmTools"><select id="device" aria-label="Test location" ${clamp?'disabled':''}>${Object.entries(live?.controlFixture?{...choices,board:'Board & 3 A fuse',cable:'Thermostat cable'}:choices).map(([k,t])=>`<option value="${k}" ${k===m.type?'selected':''}>${t}</option>`).join('')}</select>${b('quickMeter',live?'Locations':'Quick pairs','','secondary')}</div>
 ${extra?'<div class="fixtureActions">'+extra.actions+'</div>':''}
 <div class="measure">
 <div class="workpiece">${clamp?clampBench(p,b,record,m.indoor).replace(/<div class="seg">.*?<\/div>/,''):`<div class="testFace">${panel}${Object.entries(pins).map(([name,[x,y]])=>`<button data-terminal="${name}" ${locked?'disabled':''} style="left:${x}%;top:${y}%">${name}</button>`).join('')}</div>`}</div>
 <div class="meterDeck">${dial()}${rack()}</div>
 <svg id="leadsOverlay" aria-hidden="true"></svg>
 </div>
 <div id="meterHint" role="status"></div>
 <div id="benchLog"></div>
 <div class="dmmTools"><button class="secondary" id="resetDmm">Unplug all</button><button class="secondary" id="clearTips">Park probes</button></div>
 <p>${clamp?'Use the clamp on one conductor.':extra?.advice||advice[m.type]}</p>
 ${m.type==='board'?b('fanOn',s.fanOn?'Fan on · return to Auto':'Fan Auto · request G','fan','secondary wide'):''}
 ${b('tool:wiring','System schematics','network','secondary wide')}</div>`,true)
 $('modal').classList.add('meterDialog')
 const root=document.querySelector('.measure'),find=q=>root.querySelector(q),dialKnob=$('rotary')
 const hint=$('meterHint'),log=$('benchLog'),screen=find('.benchRead')
 const again=()=>manualMeter(s,m,show,blocked,live)
 document.querySelectorAll('[data-fixture]').forEach(el=>el.onclick=()=>{
   const k=el.dataset.fixture
   if(k==='cable'){m.type='cable';m.lifted=false}
   else if(!s.power)m[k]=!m[k]
   m.active=0;m.tips=[];again()
 })
 const jack=i=>find('[data-jack="'+i+'"]'),tip=i=>find('[data-tip="'+i+'"]'),plug=i=>find('[data-plug="'+i+'"]')
 const pin=name=>find('[data-terminal="'+name+'"]')
 const point=(el,ratio=.5)=>{
   const rect=el.getBoundingClientRect(),r=root.getBoundingClientRect()
   return [rect.left+rect.width/2-r.left,rect.top+rect.height*ratio-r.top]
 }
 let drag,lastBlock
 function cords(){
   const r=root.getBoundingClientRect()
   const draw=(i)=>{
     const moving=drag?.i===i&&drag.moved
     const a=moving&&drag.kind==='plug'?drag.xy:point(m.plug[i]?jack(i).querySelector('i'):plug(i).querySelector('i'))
     const anchored=moving&&drag.kind==='tip'||m.tips[i]&&pin(m.tips[i])
     const dest=anchored?(moving&&drag.kind==='tip'?drag.xy:point(pin(m.tips[i]))):point(tip(i).querySelector('i'),.94)
     const sign=dest[0]<r.width*.37?-1:1,dx=anchored?sign*32:0,dy=anchored?63:0
     const x=dest[0]+dx,y=dest[1]+dy,c=color(i)
     const d=`M${a} C${a[0]} ${Math.min(r.height+15,a[1]+80)} ${r.width-(i?7:21)} ${r.height+3} ${r.width-(i?7:21)} ${r.height-42} Q${r.width-(i?7:21)} ${y+58} ${x} ${y}`
     return ['#9aa4af99',c,'#fff5'].map((f,j)=>`<path d="${d}" fill="none" stroke="${f}" stroke-width="${[6,4.7,1][j]}"/>`).join('')+
     (anchored?`<g transform="translate(${dest}) rotate(${-sign*27})">
       <path d="M0 0V26" stroke="#eee" stroke-width="3"/><rect x="-6" y="15" width="12" height="56" rx="4" fill="${c}" stroke="#ffffff91"/>
       <path d="M-10 31H10" stroke="${c}" stroke-width="6"/><path d="M-3 18V65" stroke="#ffffff5c" stroke-width="2"/>
       <circle r="5" fill="${c}" stroke="white"/></g>`:'')+
     (moving&&drag.kind==='plug'?`<circle cx="${a[0]}" cy="${a[1]}" r="10" fill="${c}" stroke="white"/>`:'')
   }
   $('leadsOverlay').innerHTML=draw(1)+draw(0)
 }
 function paint(message=''){
   const index=ranges.findIndex(([v])=>v===m.mode)
   dialKnob.style.transform='rotate('+angle(index)+'deg)'
   dialKnob.setAttribute('aria-valuenow',index)
   dialKnob.setAttribute('aria-valuetext',m.mode)
   root.querySelectorAll('[data-range]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.range===m.mode))
   for(let i=0;i<2;i++){
     jack(i).setAttribute('aria-pressed',m.plug[i])
     plug(i).setAttribute('aria-pressed',m.selected===i)
     plug(i).classList.toggle('inserted',m.plug[i])
     tip(i).setAttribute('aria-pressed',i===m.active)
     tip(i).querySelector('span').textContent=m.tips[i]||leads[i]
     tip(i).classList.toggle('placed',!!m.tips[i])
   }
   root.querySelectorAll('[data-terminal]').forEach(el=>el.className='lead'+m.tips.indexOf(el.dataset.terminal))
   const pair=m.tips.map(k=>cap&&k==='C'?'COM':k)
   const key=m.mode==='OFF'||clamp?null:extra?extra.measure(m.mode,pair):measured(m.mode,pair)
   const unsafe=s.power&&['Ω','µF'].includes(m.mode)
   const ready=m.plug.every(Boolean)
   const contact=pair.filter(Boolean).length===2
   const reading=key&&ready&&!unsafe&&!locked
   const value=reading?p.values[key]:null
   screen.textContent=clamp?($('amps').textContent+' A~'):locked?'LOCK · Live':m.mode==='OFF'?'OFF':!ready?'LEADS':unsafe?'LOCK':(reading?typeof value==='number'?value.toFixed(1):value:contact?'N/A':'—')+' '+m.mode
   hint.textContent=message||(clamp?'Clamp one wire to measure AC current.':locked||unsafe?'Isolate and discharge before testing resistance or capacitance.':!ready?'Drag black to COM and red to V Ω µF, or tap a plug and its jack.':m.mode==='OFF'?'Turn the dial or tap a range. A~ opens the current clamp.':reading?(extra?.labels||names)[key]:extra?.hint(m.mode)||(contact?'No reading for this pair and range. Check the dial and test points.':'Drag each probe onto a terminal, or tap a probe and a terminal.'))
   const markup=locked?b('capSafety','Isolate & discharge','lock','primary wide'):unsafe?b('power','Isolate system','lock','primary wide'):reading?record(key):''
   if(log.dataset.markup!==markup){log.dataset.markup=markup;log.innerHTML=markup}
   const violation=unsafe&&contact&&ready?pair.join():null
   if(violation&&violation!==lastBlock)blocked()
   lastBlock=violation
   cords()
 }
 function range(i){
   const mode=ranges[i][0]
   if(mode===m.mode)return
   m.mode=mode;m.selected=null
   if(clamp||mode==='A'){m.tips=[];again()}else paint()
 }
 for(const [i,[v]] of ranges.entries())find('[data-range="'+v+'"]').onclick=()=>range(i)
 dialKnob.onkeydown=e=>{
   const step={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key]
   if(step){e.preventDefault();range(Math.max(0,Math.min(4,Number(dialKnob.getAttribute('aria-valuenow'))+step)))}
 }
 const rotate=e=>{
   const r=dialKnob.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
   if(Math.hypot(x,y)<9)return
   const i=Math.max(0,Math.min(4,Math.round((Math.atan2(x,-y)*180/Math.PI+116)/58)))
   if(i===4||clamp)dialKnob.style.transform='rotate('+angle(i)+'deg)'
   else range(i)
   return i
 }
 dialKnob.onpointerdown=e=>{dialKnob.setPointerCapture(e.pointerId);rotate(e)}
 dialKnob.onpointermove=e=>{if(dialKnob.hasPointerCapture(e.pointerId))rotate(e)}
 dialKnob.onpointerup=e=>{const i=rotate(e);if(i!==undefined)range(i);else paint()}
 dialKnob.onpointercancel=()=>paint()
 function connect(i,j){
   if(i!==j){paint('Wrong jack. Black goes to COM and red to V Ω µF.');return}
   m.plug[i]=true;m.selected=null;paint()
 }
 function place(i,name){
   if(clamp||locked)return
   if(!m.plug[i]){paint('Connect the '+leads[i].toLowerCase()+' lead first.');return}
   if(name===m.tips[1-i])m.tips[1-i]=null
   m.tips[i]=name;m.active=name?1-i:i;paint()
 }
 function down(e,i,kind){
   if(e.button!==0)return
   drag={i,kind,start:[e.clientX,e.clientY],moved:false}
   e.currentTarget.setPointerCapture(e.pointerId)
 }
 root.onpointermove=e=>{
   if(!drag)return
   if(!drag.moved&&Math.hypot(e.clientX-drag.start[0],e.clientY-drag.start[1])<5)return
   const r=root.getBoundingClientRect()
   drag.xy=[e.clientX-r.left,e.clientY-r.top];drag.moved=true;cords()
 }
 root.onpointercancel=()=>{drag=null;paint()}
 root.onpointerup=e=>{
   if(!drag)return
   const {i,kind,moved}=drag;drag=null
   const hit=document.elementFromPoint(e.clientX,e.clientY)
   if(kind==='tip'){
     if(moved)place(i,hit?.closest('[data-terminal]')?.dataset.terminal||null)
     else{m.active=i;m.selected=null;paint()}
   }else if(moved){
     const socket=hit?.closest('[data-jack]')
     if(socket)connect(i,+socket.dataset.jack)
     else{m.plug[i]=false;m.tips[i]=null;paint()}
   }else if(e.target.closest('[data-jack]')){
     if(m.selected!==null)connect(m.selected,i)
     else if(m.plug[i]){m.plug[i]=false;m.tips[i]=null;paint()}
     else paint('Select a plug first, then tap the matching jack.')
   }else{m.selected=i;paint('Tap '+sockets[i]+' to connect '+leads[i].toLowerCase()+'.')}
 }
 for(let i=0;i<2;i++){
   for(const [el,kind] of [[tip(i),'tip'],[plug(i),'plug'],[jack(i),'plug']]){
     el.onpointerdown=e=>down(e,i,kind)
     el.onclick=e=>{if(!e.detail){if(kind==='tip')m.active=i;else if(el===jack(i))return connect(m.selected??i,i);else m.selected=i;paint()}}
   }
 }
 root.querySelectorAll('[data-terminal]').forEach(el=>{
   el.onpointerdown=e=>{
     const i=m.tips.indexOf(el.dataset.terminal)
     if(i!==-1)down(e,i,'tip')
   }
   el.onclick=e=>{
     const name=el.dataset.terminal
     if(!m.tips.includes(name))place(m.active,name)
   }
 })
 $('device').onchange=e=>{m.type=e.target.value;m.lifted=m.boardFree=m.statFree=false;m.tips=[];m.active=0;again()}
 $('clearTips').onclick=()=>{m.tips=[];m.active=0;paint()}
 $('resetDmm').onclick=()=>{Object.assign(m,freshMeter(m.type));again()}
 if(clamp){
   bindClamp(p,record)
   const amps=$('amps')
   new MutationObserver(()=>{screen.textContent=amps.textContent+' A~'}).observe(amps,{childList:true})
 }
 paint()
 const observer=new ResizeObserver(()=>{if(root.isConnected)cords();else observer.disconnect()})
 observer.observe(root)
 if(live)live.refresh=()=>{
   if(!root.isConnected)return
   if(clamp){
     const key=$('capture').querySelector('button')?.dataset.act.split(':')[1]
     if(key)$('amps').textContent=p.values[key].toFixed(2)
   }else paint()
 }
}
