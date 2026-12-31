import {plant} from './plant.js'
const contact={L1:[33,19],L2:[68,19],T1:[33,79],T2:[68,79],A1:[18,50],A2:[82,50]}
const board={X1:[17,19],R:[12,70],G:[31,70],Y:[50,70],W:[69,70],C:[88,70]}
export function testFace(type,s){
  const cap=type==='cap'
  const relay=type==='contact',pins=cap?{C:[50,33],FAN:[31,62],HERM:[66,64]}:relay?contact:board,p=plant(s)

  const panel=cap?'<img src="lab/cap.webp" alt="Dual capacitor, common at top, fan left, compressor right">':relay?'<img src="lab/relay.webp" alt="Two-pole contactor simulation">':`<svg viewBox="0 0 300 300">
    <rect width="300" height="300" fill="#13463b"/>
    <path d="M51 57H118 M176 57H204V112H36V210" stroke="#ff645d" stroke-width="5" fill="none"/>
    <path d="M118 57l58 ${p.fault==='drain'?-25:0}" stroke="#fff" stroke-width="4"/>
    <text x="140" y="22">FLOAT</text><text x="53" y="103">24 V XFMR</text>
    <text x="150" y="148">FURNACE · LOW VOLTAGE</text>
    <rect x="7" y="166" width="286" height="73" rx="7" fill="#24292b"/>
    ${['#f24848','#38c576','#fdd44a','#fff','#4392f9'].map((c,i)=>`<path d="M${36+i*57} 210v90" stroke="${c}" stroke-width="10"/>`).join('')}
    </svg>`
  return {panel,pins}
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
