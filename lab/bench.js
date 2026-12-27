import {plant,measured} from './plant.js'
import {b} from './ui.js'
import {record} from './tools.js'

const contact={L1:[33,19],L2:[68,19],T1:[33,79],T2:[68,79],A1:[18,50],A2:[82,50]}
const board={X1:[17,19],R:[12,70],G:[31,70],Y:[50,70],W:[69,70],C:[88,70]}
export function bench(type,s,show){
  const cap=type==='cap',locked=cap&&s.power
  const relay=type==='contact',pins=cap?{C:[50,33],FAN:[31,62],HERM:[66,64]}:relay?contact:board,p=plant(s)
  let leads=[],active=0
  const panel=cap?'<img src="lab/cap.webp" alt="Dual capacitor, common at top, fan left, compressor right">':relay?'<img src="lab/relay.webp" alt="Two-pole contactor simulation">':`<svg viewBox="0 0 300 300">
    <rect width="300" height="300" fill="#13463b"/>
    <path d="M51 57H118 M176 57H204V112H36V210" stroke="#ff645d" stroke-width="5" fill="none"/>
    <path d="M118 57l58 ${p.fault==='drain'?-25:0}" stroke="#fff" stroke-width="4"/>
    <text x="140" y="22">FLOAT</text><text x="53" y="103">24 V XFMR</text>
    <text x="150" y="148">FURNACE · LOW VOLTAGE</text>
    <rect x="7" y="166" width="286" height="73" rx="7" fill="#24292b"/>
    ${['#f24848','#38c576','#fdd44a','#fff','#4392f9'].map((c,i)=>`<path d="M${36+i*57} 210v90" stroke="${c}" stroke-width="10"/>`).join('')}
    </svg>`
  show('bench',cap?'Dual run capacitor':relay?'Two-pole contactor':'Furnace board',`
    <div class="benchRead"></div>
    <div class="testFace">${panel}${Object.entries(pins).map(([name,[x,y]])=>`<button data-terminal="${name}" ${locked?"disabled":""} style="left:${x}%;top:${y}%">${name}</button>`).join('')}
    <svg class="cords" viewBox="0 0 300 300"></svg></div>
    <div class="probeBar" ${locked?'style="display:none"':''}><button>Red</button><button>Black</button></div>
    <div id="benchLog"></div>
    ${cap?`<p>${locked?'Inspect only. Isolate and discharge in the virtual safety station before testing.':'Isolated and discharged. Tap or drag probes. Wires shown for identification only.'}</p><p>C–FAN · 5 µF ±6%<br>C–HERM · 45 µF ±6%</p><p>Fixture wiring · C red, FAN brown, HERM blue. Real colors vary. Follow terminal markings and the equipment diagram.</p>`:`<p>Drag a probe from the bar or tap two terminals. ${relay?'L1–L2 supply · T1–T2 load · A1–A2 coil.':'X1 → float → R. Check X1–C, X1–R across the safety, or R, G, Y and W against C. G fan · Y cool · W heat.'}</p>`}
    ${cap?'':relay?b('test:A','Clamp amp draw','zap','secondary wide'):b('fanOn',s.fanOn?'Fan ON · return to Auto':'Fan Auto · request G','fan','secondary wide')}
    ${b('tool:wiring','Schematics','network','secondary wide')}`)
  const face=document.querySelector('.testFace'), buttons=[...document.querySelectorAll('.probeBar button')]
  function draw(){
    const key=cap?measured('µF',leads.map(n=>n==='C'?'COM':n)):measured('VAC',leads)
    document.querySelector('.benchRead').textContent=locked?'LOCK · Live circuit':(key?p.values[key].toFixed(1):leads.filter(Boolean).length===2?'Unsupported pair':'—')+(cap?' µF':' VAC')
    document.getElementById('benchLog').innerHTML=locked?b('capSafety','Isolate & discharge','lock','primary wide'):key?record(key):''
    buttons.forEach((button,i)=>{
      button.textContent=(i?'Black':'Red')+' · '+(leads[i]||'—')
      button.setAttribute('aria-pressed',i===active)
    })
    face.querySelector('.cords').innerHTML=leads.map((name,i)=>{
      if(!name)return ''
      const [x,y]=pins[name].map(n=>n*3)
      const start=i?245:55
      return `<path d="M${start} 308 Q${start} ${y+55} ${x} ${y+18}" fill="none" stroke="${i?'#111':'#fa4545'}" stroke-width="6"/><circle cx="${x}" cy="${y}" r="21" fill="none" stroke="${i?'#111':'#f33'}" stroke-width="5"/>`
    }).join('')
  }
  function set(name){
    if(locked)return
    if(leads[1-active]===name)leads[1-active]=null
    leads[active]=name;active=1-active;draw()
  }
  face.onclick=e=>{if(e.target.dataset.terminal)set(e.target.dataset.terminal)}
  buttons.forEach((button,i)=>{
    button.onpointerdown=e=>{active=i;draw();button.setPointerCapture(e.pointerId)}
    button.onpointermove=e=>{
      if(button.hasPointerCapture(e.pointerId)){
        const box=button.parentElement.getBoundingClientRect()
        button.style.translate=(e.clientX-box.left-box.width*(i?.75:.25))+'px '+(e.clientY-box.top-box.height/2)+'px'
      }
    }
    button.onlostpointercapture=()=>button.style.translate=''
    button.onpointerup=e=>{
      button.style.translate=''
      const pin=document.elementsFromPoint(e.clientX,e.clientY).find(n=>n.dataset.terminal)
      if(pin)set(pin.dataset.terminal)
    }
    button.onclick=e=>{if(!e.detail){active=i;draw()}}
  })
  draw()
}

export function motors(photo,p,force){
  if(!photo)return
  for(const [kind,x,y,size,spin] of [['inducer',47.8,43.8,4.6,p.heating],['blower',52,73,7,p.blower]]){
    const rotor=document.createElement('div')
    rotor.className='rotor '+kind+(spin?' running':'')+(force?' enabled':'')
    rotor.style.cssText='left:'+x+'%;top:'+y+'%;width:'+size+'%'
    rotor.title=kind+(spin?' running':' stopped')
    photo.append(rotor)
  }
}
