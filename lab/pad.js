import * as T from './vendor/three.js'
import {OrbitControls} from './vendor/OrbitControls.js'
import {$} from './ui.js'

const brass=0xe4a43b,steel=0xb5c3cf,ink=0x18212b,blue=0x186ce6,red=0xe33732,yellow=0xffb715
const V=(...a)=>new T.Vector3(...a)
let active
export function leavePad(){
 active?.dispose()
 active=null
}
export function mountPad(r,tool,tank,display,onChange){
 if(!active||active.owner!==r||active.stage!==r.stage){
   leavePad()
   active=build(r,tool,tank)
 }
 active.attach(display,onChange)
}
function build(r,tool,tank){
 const st=r.stage,scale=st===0||st===3
 const renderer=new T.WebGLRenderer({antialias:true}),canvas=renderer.domElement
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,80)
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
 scene.background=new T.Color(0x9caeb7)
 const orbit=new OrbitControls(camera,canvas)
 orbit.minDistance=2;orbit.maxDistance=17;orbit.maxPolarAngle=1.49;orbit.enablePan=false
 const mat=new Map(),parts={},ports={},shadows={}
 const defaults={unit:[-1.38,0,-1.39],manifold:[1.3,0,-1.35],tool:[-1.43,0,1.12],tank:[.4,0,1.13],scale:[2.02,0,1.15]}
 let selection='tank',move=true,host,change,drag,initialized=false,disposed=false
 const saved=()=>r.layout??={}
 function group(id,name){
   const g=new T.Group()
   scene.add(g);parts[id]=g;g.name=name
   const [x,y,z,turn=0]=saved()[id]||defaults[id]
   g.position.set(x,y,z);g.rotation.y=turn
   return g
 }
 function shape(g,geo,c,x,y,z,rx=0,rz=0){
   if(!mat.has(c))mat.set(c,new T.MeshStandardMaterial({color:c,metalness:(c===brass||c===steel) ? .55 : .15,roughness:.46}))
   const obj=new T.Mesh(geo,mat.get(c))
   obj.position.set(x,y,z);obj.rotation.set(rx,0,rz);g.add(obj);return obj
 }
 const box=(g,c,x,y,z,w,h,d,...rot)=>shape(g,new T.BoxGeometry(w,h,d),c,x,y,z,...rot)
 const cyl=(g,c,x,y,z,r,h,...rot)=>shape(g,new T.CylinderGeometry(r,r,h,32),c,x,y,z,...rot)
 const ring=(g,c,x,y,z,R,t,rx=0)=>shape(g,new T.TorusGeometry(R,t,8,42),c,x,y,z,rx)
 const pi=Math.PI,half=pi/2
 const pipe=(g,c,d,...pts)=>shape(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),26,d,8),c,0,0,0)
 function port(g,key,x,y,z){
   cyl(g,brass,x,y,z,.085,.17,half)
   cyl(g,ink,x,y,z+.087,.045,.01,half)
   ring(g,brass,x,y,z+.09,.056,.012)
   ports[key]={g,local:V(x,y,z+.095)}
 }
 function gauge(g,x,y,z,R,c){
   cyl(g,c,x,y,z,R,.16,half)
   cyl(g,0xfaf5e4,x,y,z+.085,R*.86,.02,half)
   ring(g,steel,x,y,z+.098,R*.86,.012)
   for(let j=-6;j<=6;j++){
     const a=j*.38
     box(g,ink,x+Math.sin(a)*R*.68,y+Math.cos(a)*R*.68,z+.099,.012,R*.15,.004,0,-a)
   }
   const needle=new T.Group();needle.position.set(x,y,z+.105);g.add(needle)
   box(needle,red,0,R*.23,0,.023,R*.67,.014)
   cyl(needle,ink,0,0,.01,R*.1,.02,half)
   needles.push(needle)
 }
 const needles=[]
 const unit=group('unit','Outdoor unit')
 box(unit,0x858d94,0,.08,0,2.56,.16,2.24)
 box(unit,0x26343e,0,1.18,0,2.12,2.04,1.85)
 box(unit,0x6c7883,0,2.23,0,2.24,.15,1.96)
 for(const side of [-1,1]){
   for(let j=0;j<26;j++){
     const y=.24+j*.075
     box(unit,0x63707b,0,y,.94*side,2.13,.033,.04)
     box(unit,0x63707b,1.075*side,y,0,.035,.033,1.9)
   }
   for(let j=0;j<6;j++)box(unit,steel,-1.04+j*.416,1.17,.97*side,.05,2,.05)
 }
 cyl(unit,ink,0,2.31,0,.87,.035)
 for(let j=0;j<9;j++)ring(unit,0x54616b,0,2.34,0,.19+.08*j,.018,half)
 for(let j=0;j<4;j++)box(unit,ink,0,2.35,0,1.77,.04,.045).rotation.y=j*pi/4
 cyl(unit,steel,0,2.38,0,.21,.06)
 box(unit,0x727d85,.65,1.18,1,.73,2.02,.09)
 port(unit,'gas',.48,.94,1.12);port(unit,'liquid',.89,.4,1.12)
 for(const [x,y,c,d] of [[.48,.94,ink,.088],[.89,.4,0xb96932,.034]])pipe(unit,c,d,[x,y,1.09],[1.26,y,1.09],[1.38,y,.84],[1.38,y,-1.14])
 const manifold=group('manifold','Gauge manifold')
 cyl(manifold,ink,0,.06,0,.51,.1)
 cyl(manifold,steel,0,.62,-.07,.048,1.2)
 box(manifold,brass,0,1.22,0,1.54,.22,.22)
 for(const j of [-1,1]){
   const c=j===1?red:blue
   gauge(manifold,.41*j,1.73,0,.386,c)
   cyl(manifold,c,.83*j,1.22,0,.19,.25,0,half)
   cyl(manifold,brass,.41*j,1.4,0,.066,.23)
 }
 for(const [i,key] of ['low','service','high'].entries()){
   cyl(manifold,brass,(i-1)*.55,1.052,0,.072,.23)
   port(manifold,key,(i-1)*.55,.94,.09)
 }
 const machine=group('tool',tool),tankG=group('tank',tank)
 if(st===0){
   box(machine,0x155aba,0,.69,0,1.57,1.22,.99)
   box(machine,ink,0,.69,.5,1.43,1.19,.13)
   for(const i of [-1,1]){
     gauge(machine,i*.39,1.04,.58,.201,steel)
     box(machine,ink,i*.6,.08,0,.23,.16,.85)
   }
   cyl(machine,0x05090d,0,.37,.57,.282,.04,half)
   for(let i=1;i<5;i++)ring(machine,0x56616b,0,.37,.6,.06*i,.014)
   port(machine,'in',-.43,.66,.63);port(machine,'out',.43,.66,.63)
 }else if(st===1){
   cyl(machine,brass,0,.37,0,.16,1.19,0,half)
   for(const j of [-1,1])gauge(machine,j*.28,.72,0,.252,steel)
   cyl(machine,ink,0,.35,.15,.2,.37,half)
   port(machine,'in',.52,.37,.1);port(machine,'out',-.52,.37,.1)
 }else{
   box(machine,ink,0,.08,0,1.85,.16,.93)
   box(machine,steel,-.48,.53,0,.76,.79,.83)
   cyl(machine,0x303a46,.35,.57,0,.41,1.08,0,half)
   for(let i=0;i<12;i++)cyl(machine,ink,.09+i*.063,.57,0,.427,.027,0,half)
   cyl(machine,ink,-.5,.57,.43,.14,.05,half)
   cyl(machine,brass,-.57,1,0,.09,.16)
   port(machine,'in',-.57,1.07,.08)
 }
 if(st!==1)pipe(machine,ink,.067,[-.4,st?1:1.3,0],[-.32,st?1.22:1.53,0],[.33,st?1.22:1.53,0],[.42,st?.96:1.3,0])
 if(st===2){
   box(tankG,0xf77015,0,.48,0,.69,.88,.29)
   box(tankG,ink,0,.65,.15,.56,.32,.04)
   box(tankG,0xb4cca7,0,.65,.18,.47,.24,.02)
   port(tankG,'tank',0,.16,.2)
 }else{
   const R=st===1?.3:.51,h=st===1?1.69:1.21,body=st===1?0x128554:st===3?0xe67da0:steel
   cyl(tankG,body,0,h/2+.13,0,R,h)
   for(const y of [.13,h+.13])shape(tankG,new T.SphereGeometry(R,32,14),y>.2&&st===0?yellow:body,0,y,0).scale.y=.49
   cyl(tankG,body,0,.066,0,R*.94,.13)
   ring(tankG,body,0,h*.61,0,R,.017,half)
   cyl(tankG,brass,0,h+.41,0,.095,.32)
   cyl(tankG,red,0,h+.595,0,.158,.07)
   port(tankG,'tank',0,h+.44,.11)
   if(scale){
     for(const i of [-1,1])box(tankG,st?body:yellow,.31*i,h+.42,0,.055,.47,.39)
     box(tankG,st?body:yellow,0,h+.67,0,.68,.06,.4)
   }
 }
 if(scale){
   const tray=group('scale','Digital scale')
   box(tray,ink,0,.083,0,1.4,.166,1.39)
   box(tray,0x596671,0,.18,0,1.31,.034,1.3)
   box(tray,ink,0,.118,.79,.83,.18,.32)
   box(tray,0xbcd89d,0,.217,.79,.58,.01,.2)
 }
 const light=new T.DirectionalLight(0xfff1dc,2.6)
 light.position.set(-3,8,5)
 scene.add(light,new T.HemisphereLight(0xf6faff,0xa5a1a0,2))
 box(scene,0x909496,0,-.1,0,35,.19,35)
 for(let i=-3;i<=3;i++){
   box(scene,0x666d70,0,-.004,i*3,30,.004,.012)
   box(scene,0x666d70,i*3,-.004,0,.012,.004,30)
 }
 const mask=document.createElement('canvas')
 mask.width=mask.height=128
 const ctx=mask.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#000b');grad.addColorStop(.55,'#0007');grad.addColorStop(1,'#0000')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const texture=new T.CanvasTexture(mask)
 const shade=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false})
 for(const [key,g] of Object.entries(parts)){
   const shadow=new T.Mesh(new T.PlaneGeometry(1,1),shade)
   shadow.rotation.x=-half;shadow.scale.setScalar(key==='unit'?4.5:2.35)
   scene.add(shadow);shadows[key]=shadow
 }
 const hoses=new T.Group()
 scene.add(hoses)
 const world=k=>ports[k].g.localToWorld(ports[k].local.clone())
 const attached=()=>scale&&r.step>0
 const mounted=()=>st===1&&r.lines.some(([a])=>a==='tank')
 function update(){
   if(attached()){
     tankG.position.copy(parts.scale.position);tankG.position.y+=.2
   }
   if(mounted()){
     machine.position.copy(tankG.position).add(V(-.56,1.76,.03).applyQuaternion(tankG.quaternion))
     machine.rotation.copy(tankG.rotation)
   }
   for(const [k,g] of Object.entries(parts)){
     shadows[k].position.set(g.position.x,.001,g.position.z)
     shadows[k].visible=g.position.y<.4
   }
   for(const [key,g] of Object.entries(parts))saved()[key]=[...g.position.toArray(),g.rotation.y]
   for(const h of hoses.children)h.geometry.dispose()
   hoses.clear()
   for(const [a,b] of r.lines){
     const start=world(a),end=world(b)
     if(mounted()&&a==='tank'){pipe(hoses,brass,.049,start,end);continue}
     const mid=start.clone().lerp(end,.5)
     mid.z+=.53;mid.y=.055
     const p1=start.clone().lerp(mid,.35),p2=end.clone().lerp(mid,.35)
     p1.z+=.23;p2.z+=.23
     const tube=pipe(hoses,{gas:blue,liquid:red,out:0x228565}[a]||yellow,.037,start,p1,mid,p2,end)
     const pos=tube.geometry.attributes.position
     for(let i=0;i<pos.count;i++)pos.setY(i,Math.max(.015,pos.getY(i)))
   }
   render()
 }
 function render(){
   if(disposed||!host?.isConnected)return
   renderer.render(scene,camera)
   if(move)return
   const width=host.clientWidth,height=host.clientHeight,used=[]
   let leaders=''
   for(const k in ports){
     const el=host.querySelector('[data-port="'+k+'"]')
     if(!el)continue
     const p=world(k).project(camera)
     const x=(1+p.x)*width/2,y=(1-p.y)*height/2,w=el.offsetWidth/2+2
     let left,top
     for(let i=0;i<225;i++){
       const a=i*2.4,d=11*Math.sqrt(i)
       left=Math.min(width-w,Math.max(w,x+d*Math.cos(a)))
       top=Math.min(height-65,Math.max(20,y+d*Math.sin(a)))
       if(!used.some(([u,v,h])=>Math.abs(left-u)<w+h&&Math.abs(top-v)<37))break
     }
     used.push([left,top,w])
     el.style.left=left+'px';el.style.top=top+'px'
     leaders+=`<path d="M${x} ${y}L${left} ${top}" stroke="#17222c" stroke-width="4"/><path d="M${x} ${y}L${left} ${top}" stroke="white" stroke-width="2"/>`
   }
   $('padTethers').innerHTML=leaders
 }
 function view(){
   camera.position.set(.72,5.75,8.2);orbit.target.set(0,.78,0);orbit.update();render()
 }
 function resize(){
   if(!host?.isConnected)return
   const w=host.clientWidth,h=host.clientHeight
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render()
 }
 const watcher=new ResizeObserver(resize)
 orbit.addEventListener('change',render)
 const ray=new T.Raycaster(),plane=new T.Plane(V(0,1,0),0)
 function cast(e){
   const box=canvas.getBoundingClientRect()
   ray.setFromCamera({x:2*(e.clientX-box.left)/box.width-1,y:1-2*(e.clientY-box.top)/box.height},camera)
 }
 function select(k){
   selection=attached()&&k==='tank'?'scale':mounted()&&k==='tool'?'tank':k
   $('padSelect').value=selection
   $('elevation').value=parts[selection].position.y
   $('spinPad').value=parts[selection].rotation.y
 }
 const clamp=v=>Math.max(-3.6,Math.min(3.6,v))
 canvas.addEventListener('pointerdown',e=>{
   if(!move||!e.isPrimary)return
   cast(e)
   const collision=ray.intersectObjects(Object.values(parts),true)[0]
   const g=collision?.object
   if(!g)return
   let obj=g
   while(obj.parent!==scene)obj=obj.parent
   if(obj===unit)return
   select(Object.keys(parts).find(k=>parts[k]===obj))
   const target=parts[selection]
   plane.constant=-collision.point.y
   const hit=ray.ray.intersectPlane(plane,V())
   if(!hit)return
   drag={target,delta:target.position.clone().sub(hit),id:e.pointerId}
   orbit.enabled=false;canvas.setPointerCapture(e.pointerId)
 },true)
 canvas.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return
   cast(e)
   const pos=ray.ray.intersectPlane(plane,V())
   if(!pos)return
   pos.add(drag.delta)
   drag.target.position.set(clamp(pos.x),drag.target.position.y,clamp(pos.z))
   update()
 }
 function release(e){
   if(!drag||drag.id!==e.pointerId)return
   const dropping=drag.target===tankG
   drag=null;orbit.enabled=true
   cast(e)
   if(scale&&!attached()&&(tankG.position.distanceTo(parts.scale.position)<.66||dropping&&ray.intersectObject(parts.scale,true).length)){
     tankG.position.copy(parts.scale.position);tankG.position.y+=.2
     update();document.querySelector('#advanceRig button').click()
   }else change()
 }
 canvas.onpointerup=release
 canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;orbit.enabled=true}
 function attach(display,onChange){
   host=$('padWorld');change=onChange
   host.prepend(canvas)
   watcher.disconnect();watcher.observe(host)
   $('padSelect').innerHTML=Object.entries(parts).filter(([k])=>k!=='unit'&&!(attached()&&k==='tank')&&!(mounted()&&k==='tool')).map(([k,g])=>`<option value="${k}">${g.name}</option>`).join('')
   select(selection)
   $('padSelect').onchange=e=>select(e.target.value)
   $('spinPad').oninput=e=>{parts[selection].rotation.y=+e.target.value;update()}
   $('elevation').oninput=e=>{parts[selection].position.y=+e.target.value;update()}
   $('spinPad').onchange=$('elevation').onchange=change
   $('padView').onclick=view
   $('padReset').onclick=()=>{
     for(const [k,g] of Object.entries(parts)){g.position.set(...defaults[k]);g.rotation.y=0}
     update();select(selection);view();change()
   }
   for(const [id,factor] of [['padIn',.8],['padOut',1.25]])$(id).onclick=()=>{
     camera.position.sub(orbit.target).multiplyScalar(factor).add(orbit.target);orbit.update()
   }
   function mode(){
     host.classList.toggle('hidePorts',move)
     if(!move)render()
     $('padMode').textContent=move?'Show ports':'Move tools'
     $('padHelp').textContent=move?'Drag tools across the pad. Drag empty floor to orbit.':'Tap two fittings to connect or remove a hose. Drag the floor to orbit.'
   }
   move=!document.querySelector('#advanceRig button').disabled
   $('padMode').onclick=()=>{move=!move;mode()}
   mode()
   $('padMass').textContent=display
   for(const n of needles)n.rotation.z=(st===0&&r.step>=9&&r.step<11||st===1&&r.step===5||st===3&&r.step===10)?-.55:2.26
   if(!initialized){view();initialized=true}
   resize();update()
 }
 return {owner:r,stage:st,attach,dispose(){
   disposed=true;watcher.disconnect();orbit.dispose()
   scene.traverse(o=>o.geometry?.dispose())
   for(const m of mat.values())m.dispose()
   texture.dispose();shade.dispose();renderer.dispose();renderer.forceContextLoss()
 }}
}
