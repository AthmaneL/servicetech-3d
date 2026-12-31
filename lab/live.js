// Air-side energy balance at standard density. Illustrative total capacity and PF.
export function discharge(s,p){
  if(!p.running||!p.flow)return null
  const cfm=p.fault==='coil'?1450:2500
  const sensible=1.08*p.flow*(s.inside-p.supply)
  const watts=240*(p.values.amps*.88+p.values.fanA*.75)
  const rise=(sensible/.684+watts*3.412)/(1.08*cfm)
  return {cfm,rise:rise.toFixed(1),temp:(s.outside+rise).toFixed(1)}
}
let frame
export function animate(photo,p,force){
  cancelAnimationFrame(frame)
  if(!photo||!p.running)return
  const canvas=document.createElement('canvas')
  canvas.width=1536;canvas.height=320
  canvas.style='position:absolute;top:0;left:0;width:100%;pointer-events:none'
  photo.append(canvas)
  const ctx=canvas.getContext('2d'),pi=Math.PI
  const reduced=!force&&matchMedia('(prefers-reduced-motion:reduce)').matches
  let previous=-100
  function draw(now){
    if(!canvas.isConnected)return
    if(!reduced)frame=requestAnimationFrame(draw)
    if(now-previous<33)return
    previous=now
    ctx.clearRect(0,0,1536,320)
    ctx.save()
    ctx.translate(410,146);ctx.transform(1.07,0,-.19,.17,0,0)
    ctx.beginPath();ctx.arc(0,0,235,0,2*pi);ctx.fillStyle='#090d12';ctx.fill()
    ctx.save();ctx.rotate(now*.004)
    for(let i=0;i<4;i++){
      ctx.rotate(pi/2);ctx.beginPath();ctx.moveTo(35,0)
      ctx.bezierCurveTo(75,-90,185,-117,202,-67)
      ctx.bezierCurveTo(252,90,160,118,36,25)
      const metal=ctx.createLinearGradient(0,-90,0,88)
      metal.addColorStop(0,'#151e28');metal.addColorStop(.68,'#626e78');metal.addColorStop(1,'#13171e')
      ctx.fillStyle=metal;ctx.fill()
    }
    ctx.restore()
    for(let i=0;i<8;i++){
      ctx.rotate(pi/4);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(242,0)
      ctx.strokeStyle='#05070a';ctx.lineWidth=6;ctx.stroke()
    }
    for(let i=50;i<240;i+=12){
      ctx.beginPath();ctx.arc(0,0,i,0,2*pi)
      ctx.lineWidth=6;ctx.strokeStyle='#05070b';ctx.stroke()
      ctx.lineWidth=1.3;ctx.strokeStyle='#83919d';ctx.stroke()
    }
    ctx.beginPath();ctx.arc(0,0,57,0,2*pi);ctx.fillStyle='#262e37';ctx.fill()
    ctx.restore()
    // Warm flow tracers above discharge.
    for(let i=0;i<30;i++){
      const t=(now/(p.fault==='coil'?2400:1500)+i*.618)%1
      const x=(i*83%340)-170
      ctx.beginPath()
      for(let k=0;k<16;k++){
        const u=t+k*.009
        ctx.lineTo(410+x*(1+u*.29)+9*Math.sin(u*7+i),140-u*115+Math.sin(i)*22)
      }
      ctx.lineWidth=2.8;ctx.strokeStyle='rgba(255,170,79,'+(.72*Math.sin(pi*t))+')';ctx.stroke()
    }
  }
  draw(0)
}
let audio
export function machinery(enabled,place,p){
  try{
    if(enabled&&navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'
    if(!enabled&&audio&&navigator.audioSession?.type==='playback')navigator.audioSession.type='auto'
  }catch{}
  try{driveAudio(enabled,place,p)}catch{audio=null}
}
function driveAudio(enabled,place,p){
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!Context||(!enabled&&!audio))return
  if(!audio){
    const ac=new Context()
    ac.resume().catch(()=>{})
    function bank(notes,hz){
      const gain=ac.createGain()
      gain.gain.value=0;gain.connect(ac.destination)
      for(const [frequency,level] of notes){
        const osc=ac.createOscillator(),vol=ac.createGain()
        osc.frequency.value=frequency;vol.gain.value=level
        osc.connect(vol).connect(gain);osc.start()
      }
      const buf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
      const data=buf.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()-.5
      const src=ac.createBufferSource(),filter=ac.createBiquadFilter()
      src.buffer=buf;src.loop=true;filter.frequency.value=hz
      src.connect(filter).connect(gain);src.start()
      return gain.gain
    }
    audio={ac,motor:bank([[59.1,.21],[118.2,.14],[120,.055],[177.3,.065],[236.4,.04]],330),
      fan:bank([[71,.065],[142,.025]],1250),hum:bank([[120,.16],[240,.045]],210)}
  }
  const {ac,motor,fan,hum}=audio
  if(enabled)ac.resume().catch(()=>{})
  const outside=enabled&&place==='out'
  motor.setTargetAtTime(outside&&p.running?p.values.amps*.019:0,ac.currentTime,.12)
  fan.setTargetAtTime(enabled&&(outside?p.running:place==='in'&&p.blower)?.42:0,ac.currentTime,.28)
  hum.setTargetAtTime(outside&&p.closed&&!p.running?.19:0,ac.currentTime,.1)
}

export function clampBench(p,b,record,indoor){
  const wires=indoor?[['blowerA','BLW',94,'#f09230'],['inducerA','IND',222,'#b1b7e6']]:[['amps','COMP',94,'#db6943'],['fanA','FAN',222,'#53b5ec']]
  return `<div class="seg">${['VAC','Ω','µF','A'].map(t=>b('mode:'+t,t,'',t==='A'?'on':'')).join('')}</div>
    <div class="seg">${b("clamp:out","Outdoor","",indoor?"":"on")}${b("clamp:in","Indoor","",indoor?"on":"")}</div><p>Drag the orange jaws onto a single conductor or select a wire. Virtual test fixture only.</p>
    <svg id="clamp" viewBox="0 0 320 300" style="touch-action:none;width:100%;max-height:43vh;background:#0c1015;border-radius:12px">
    ${wires.map(([key,name,x,c])=>`<g tabindex="0" role="button" aria-label="Clamp ${name}" data-wire="${key}" style="cursor:pointer">
      <text x="${x}" y="25" fill="white" text-anchor="middle">${name}</text>
      <path d="M${x} 39V268" stroke="#293039" stroke-width="43"/>
      <path d="M${x} 40V268" stroke="${c}" stroke-width="13"/>
      <path d="M${x-3} 40V268" stroke="#ffffff60" stroke-width="2"/></g>`).join('')}
    <g id="jaws" transform="translate(158 109)" style="cursor:grab">
      <circle r="36" fill="transparent" stroke="#ff813b" stroke-width="14"/>
      <rect x="-47" y="32" width="94" height="130" rx="16" fill="#3e4650" stroke="#87929f"/>
      <rect x="-39" y="50" width="78" height="43" rx="4" fill="#ccdac4"/>
      <text id="amps" text-anchor="middle" y="80" font-size="23" font-family="monospace" fill="#14271d">—</text>
      <text y="115" text-anchor="middle" fill="white">A ~ RMS</text><circle cy="139" r="10" fill="#222831"/></g></svg>
      <p>${indoor?"BLW · blower / IND · inducer":"Compressor 16 RLA · fan 1.2 FLA"}</p>
      <div id="capture"></div>`
}
export function bindClamp(p,record){
  const svg=document.getElementById('clamp')
  if(!svg)return
  const jaws=document.getElementById('jaws')
  const [left,right]=Array.from(svg.querySelectorAll('[data-wire]'),el=>el.dataset.wire)
  let held=false,offset=0
  function position(x,y,release){
    const key=release&&y>45&&y<233?(Math.abs(x-94)<28?left:Math.abs(x-222)<28?right:null):null
    if(key)x=key===left?94:222
    jaws.setAttribute('transform','translate('+Math.max(48,Math.min(272,x))+' '+Math.max(46,Math.min(135,y))+')')
    document.getElementById('amps').textContent=key?p.values[key].toFixed(2):'—'
    document.getElementById('capture').innerHTML=key?record(key):''
  }
  function move(e,release){
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    position(pt.x,pt.y-offset,release)
  }
  svg.onpointerdown=e=>{
    offset=jaws.contains(e.target)?new DOMPoint(e.clientX,e.clientY).matrixTransform(jaws.getScreenCTM().inverse()).y:0
    svg.setPointerCapture(e.pointerId);held=true;move(e,false)
  }
  svg.onpointermove=e=>{if(held)move(e,false)}
  svg.onpointerup=e=>{held=false;move(e,true)}
  svg.onpointercancel=()=>{held=false;position(158,109,false)}
  svg.onkeydown=e=>{
    if(e.target.dataset.wire&&['Enter',' '].includes(e.key)){
      e.preventDefault();position(e.target.dataset.wire===left?94:222,109,true)
    }
  }
}
