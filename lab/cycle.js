import {b} from './ui.js'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function coil(x,y,warm,spin){
  return `<g transform="translate(${x} ${y})">
  <rect width="94" height="69" rx="5" fill="url(#steel)"/>
  <rect x="4" y="4" width="86" height="61" fill="#17252e"/>
  ${repeat(27,i=>`<path d="M${7+3*i} 6v57" stroke="#637885"/>`)}
  <path d="M0 12H79q11 0 11 6t-11 6H15q-10 0-10 6t10 6H79q11 0 11 6t-11 6H15q-10 0-10 5t10 5H94" stroke="${warm?'#f18e53':'#65d9fa'}" stroke-width="3" fill="none"/>
  <g transform="translate(47 34)">
    <circle r="28" fill="#0c1622e0" stroke="#9da9b4" stroke-width="2"/>
    <g class="${spin?'turnFan':''}">${repeat(5,i=>`<path transform="rotate(${i*72})" d="M0 0Q-16 -19 -5 -24Q9 -25 7 -17L3 0Z" fill="url(#steel)"/>`)}</g>
    <circle r="5" fill="#141b21" stroke="#becbd3"/>
  </g></g>`
}
export function cycle(p,key){
  const c=p.cycle
  const pipe=(path,color)=>`<path d="${path}" fill="none" stroke="#05090e" stroke-width="11"/><path d="${path}" fill="none" stroke="${color}" stroke-width="7"/>${c?`<path class="flowPulse" d="${path}" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 13" stroke-linecap="round" fill="none"/>`:''}`
  const tag=(x,y,t,col='#e3edf6')=>`<text x="${x}" y="${y}" fill="${col}" text-anchor="middle">${t}</text>`
  return `<div class="circuitView"><svg viewBox="0 0 360 323" role="img" aria-label="Refrigerant loop from compressor through condenser, filter drier, expansion valve and evaporator">
    <defs>${[['steel','#495863','#e6eff7','#485763'],['shell','#0e131b','#515f6b','#11161a'],['gold','#985214','#ffda80','#965323']].map(([id,a,b,c])=>`<linearGradient id="${id}"><stop stop-color="${a}"/><stop offset=".37" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')}</defs>
    ${pipe('M74 62V46Q74 38 82 38H199','#ed5550')}
    ${pipe('M293 84H323Q332 84 332 93V248Q332 257 323 257H270','#ffa832')}
    ${pipe('M232 257H189V228H156','#37dcd5')}
    ${pipe('M62 274H30Q21 274 21 265V99Q21 93 30 93H54','#3e97ef')}
    ${coil(199,26,true,p.fan??p.running)}${coil(62,216,false,p.blower)}
    <g transform="translate(44 53)"><rect x="0" y="63" width="64" height="7" rx="2" fill="#798894"/>
    <rect x="6" y="0" width="52" height="66" rx="17" fill="url(#shell)" stroke="#73828c"/>
    <ellipse cx="32" cy="10" rx="22" ry="8" fill="#445463"/>
    <rect x="5" y="23" width="54" height="4" fill="#12171e"/><rect x="19" y="34" width="26" height="16" fill="#adbac3"/>
    ${repeat(3,i=>`<path d="M22 ${38+i*4}h19" stroke="#3f5059" stroke-width="2"/>`)}</g>
    <rect x="320" y="142" width="24" height="55" rx="11" fill="url(#steel)"/><rect x="318" y="150" width="28" height="39" rx="3" fill="#335e86"/>
    <path d="M332 160v19m-5-6 5 6 5-6" stroke="white" fill="none"/>
    <g fill="url(#gold)"><rect x="242" y="225" width="18" height="37"/><rect x="226" y="220" width="50" height="13" rx="6" fill="url(#steel)"/><path d="M230 244l42 26v-26l-42 26Z" stroke="#ffbb69"/><rect x="244" y="263" width="14" height="13"/></g>
    ${tag(128,22,'Hot vapor →','#ff8781')}${tag(75,139,'Compressor')}${tag(246,113,'Condenser')}
    ${tag(251,142,'Liquid ↓','#ffb653')}${tag(274,174,'Drier')}${tag(246,295,'TXV')}
    ${tag(109,304,'Evaporator')}${tag(204,205,'← Mixture','#51e1db')}${tag(74,169,'Vapor ↑','#61b4ff')}
    ${tag(74,190,c?c.low+' psig':'—','#61b4ff')}${tag(249,159,c?c.high+' psig':'—','#ffb653')}
  </svg>
  <div class="cycleData">${c?`R-410A · Suction ${c.suction}°F · Liquid ${c.liquid}°F`:'No circulation · running pressures unavailable'}</div></div>
  <div class="cycleTests">${[['gauges','Gauges'],['lines','Drier ΔT'],['air','Static'],['split','Air ΔT']].map(([k,l])=>b('point:'+k,l,'',k===key?'on':'')).join('')}</div>`
}
