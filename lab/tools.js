import {clampBench} from './live.js'
import {plant,pairs,measured,names,isolated,heatCall} from './plant.js'
import {b,icon,row} from './ui.js'

export const record=(key,extra='')=>b('save:'+key,'Log reading','plus','primary wide',extra)
export const modes=Object.keys(pairs)
export function meter(s,m){
  const {mode,points,active}=m, p=plant(s)
  if(mode==='A')return clampBench(p,b,record)
  const key=measured(mode,points), clamp=mode==='A'
  const invalid=!key && points.filter(Boolean).length===(clamp?1:2)
  const blocked=key&&isolated(key)&&s.power
  const display=blocked?'LOCK':invalid?'N/A':key?p.values[key]:'—'
  const banks=mode==='VAC'?[['Outdoor contactor','L1 L2 T1 T2 A1 A2'],['Furnace board','R C Y W']]:
    mode==='Ω'?[['Contactor coil','A1 A2'],['Cold igniter','H1 H2']]:mode==='µF'?[['Dual run capacitor','COM FAN HERM']]:[['Outdoor conductors','COMP FAN']]
  return `<div class="meter">
    <div class="lcd"><small>${key?names[key]:'DIGITAL MULTIMETER'}</small><div>${display} <span>${mode}</span></div></div>
    <div class="seg">${modes.map(t=>b('mode:'+t,t,'',t===mode?'on':'')).join('')}</div>
    ${clamp?'':`<div class="leads">${[0,1].map(i=>b('lead:'+i,(i?'COM':'V Ω')+' · '+(points[i]||'—'),'circle-dot',active===i?'on':'',`draggable="true" data-lead="${i}"`)).join('')}</div>`}
  </div>
  <p>${clamp?'Select a single conductor to clamp.':'Tap a lead, then a terminal, or drag the lead. The meter alternates probes.'}</p>
  ${banks.map(([label,list])=>`<div class="bank"><small>${label}</small><div>${list.split(' ').map(t=>b('pin:'+t,t,'','pin lead'+points.indexOf(t),'data-pin="'+t+'"')).join('')}</div></div>`).join('')}
  <p>${invalid?'Unsupported pair. Use the listed test pairs.':blocked?'Live circuit. Isolate power before this test.':mode==='VAC'?'Pairs · L1–L2, T1–T2, A1–A2, R–C, Y–C, W–C':mode==='Ω'?'A1–A2 · 15–20 Ω / H1–H2 · 40–90 Ω':mode==='µF'?'COM to FAN 5 or HERM 45 µF · ±6%':'Compressor 16 RLA · fan 1.2 FLA'}</p>
  ${blocked?b('power','Isolate system','lock','primary wide'):key?record(key):''}`
}
function dial(value,max,title,color){
  const deg=Math.max(0,Math.min(270,270*value/max))
  return `<div class="dial" style="--c:${color}"><svg viewBox="0 0 120 108">
    <g transform="rotate(135 60 60)" fill="none" stroke-width="7">
    <circle cx="60" cy="60" r="50" stroke="#343941" pathLength="360" stroke-dasharray="270 360"/>
    <circle cx="60" cy="60" r="50" stroke="${color}" pathLength="360" stroke-dasharray="${deg} 360"/>
    <circle cx="60" cy="60" r="41" stroke="#88909c" pathLength="360" stroke-dasharray="1 8" stroke-width="4"/>
    </g></svg><strong>${value||'—'}</strong><small>PSIG</small><span>${title}</span></div>`
}
export function gauges(s,connections){
  const {cycle:c}=plant(s)
  const low=connections.includes('low'),high=connections.includes('high'),clamp=connections.includes('temps')
  return `<div class="dials">${dial(low&&c?.low,250,'Low side','#55b9ff')}${dial(high&&c?.high,650,'High side','#ff6c65')}</div>
    <p>R-410A · TXV system. Connect virtual service sensors and temperature clamps.</p>
    ${[['low','Suction port'],['high','Liquid port'],['temps','Line clamps']].map(([id,label])=>b('hose:'+id,label,connections.includes(id)?'circle-check':'circle-dashed','wide option '+(connections.includes(id)?'selected':''))).join('')}
    ${!c?'<p>Running sample unavailable. Check cooling demand, contactor and outdoor fan.</p>':`
    <div class="data">${low?row('Evaporating saturation',c.evap+' °F'):''}${high?row('Condensing saturation',c.cond+' °F'):''}
    ${clamp?row('Suction / liquid',c.suction+' / '+c.liquid+' °F'):''}
    ${low&&clamp?row('Superheat',c.sh+' °F'):''}${high&&clamp?row('Subcooling',c.sc+' °F'):''}</div>
    ${high&&low&&clamp?record('gauges'):''}`}`
}
export function air(s){
  const p=plant(s)
  return `<div class="instrument">${icon('wind',32)}<strong>${p.flow} <small>CFM</small></strong>Blower delivery</div>
    <div class="data">${row('Return static',p.ret.toFixed(2))}${row('Supply static',p.sup.toFixed(2))}${row('Total external',(p.sup-p.ret).toFixed(2))}${row('Across filter',p.filterLoss.toFixed(2))}</div>
    <p>Pressure in inches of water column. Design 1,200 CFM at up to 0.50 in. w.c. Filter target below 0.15.</p>
    ${p.flow?record('air'):'<p>No flow. Check the blower and demand.</p>'}
    ${heatCall(s.id)?'<h3>Inducer draft</h3><p>Proof threshold −0.90 in. w.c.</p><p>'+p.values.draft+'</p>'+(p.heating?record('draft'):''):''}`
}
export function temp(s){
  const p=plant(s)
  return `<div class="instrument">${icon('thermometer',32)}<strong>${p.blower?Math.abs(p.supply-s.inside).toFixed(1):'—'} <small>°F</small></strong>Temperature split</div>
    <div class="data">${row('Return air',s.inside+' °F')}${row('Supply air',p.blower?p.supply+' °F':'No flow')}</div>
    <p>Fixture target · ${heatCall(s.id)?'35–55°F rise':'16–22°F drop'} at rated airflow.</p>
    ${p.blower?record('split'):'<p>Waiting for blower.</p>'}
    ${!heatCall(s.id)?'<h3>Liquid line drier</h3><p>Inlet → outlet · '+p.values.lines+'</p><p>Expected drop below 2°F.</p>'+(p.running?record('lines'):''):''}`
}
export function wiring(s){
  const p=plant(s)
  return `<div class="schematic"><svg viewBox="0 0 320 360" fill="none" stroke="currentColor" stroke-width="2">
    <g stroke="${s.power?'#ff975d':'#666'}"><path d="M32 38H102M145 38H286M32 38V172M286 38V172M32 106H106M144 106H200M240 106H286M32 172H106M144 172H200M240 172H286"/>
    <path d="M106 106l38 ${p.cool?0:-20}M106 172l38 ${p.heating?0:-20}"/>
    <circle cx="220" cy="106" r="20"/><circle cx="220" cy="172" r="20"/>
    <path d="M102 38q5 -20 11 0t11 0t11 0t10 0"/></g>
    <g stroke="${p.closed?'#ff975d':'#666'}"><path d="M32 236V248h74l38 ${p.closed?0:-20}M144 248h56M240 248h46V236M164 248v60h36M240 308h46V248"/><circle cx="220" cy="248" r="20"/><circle cx="220" cy="308" r="20"/></g>
    <rect x="13" y="206" width="296" height="12" fill="#191d22" stroke="none"/>
    <g stroke="none" fill="#fff" text-anchor="middle" font-size="13"><text x="32" y="24">R</text><text x="286" y="24">C</text><text x="126" y="19">24 VAC</text><text x="125" y="78">Y</text><text x="125" y="144">W</text><text x="220" y="110">K1</text><text x="220" y="176">IFC</text><text x="32" y="233">L1</text><text x="286" y="233">L2</text><text x="124" y="222">K1</text><text x="220" y="252">CP</text><text x="220" y="312">FM</text><text x="160" y="350">240 VAC · outdoor loads</text></g></svg></div>
    <div class="seg">${b('schematic:Off','Off','',s.mode==='Off'?'on':'')}${b('schematic:Run',heatCall(s.id)?'Request heat':'Request cooling','',p.call?'on':'')}</div>
    <p>Functional schematic · K1 contactor, IFC furnace control, CP compressor, FM fan. Contacts follow current demand and relay state. Safeties, transformer primary and start circuits omitted.</p>
    ${b('tool:meter','Open multimeter','zap','wide secondary')}`
}
