import * as T from './vendor/three.js'
import {OrbitControls} from './vendor/OrbitControls.js'

export function build(root,location,inspect,decorate){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  const canvas=renderer.domElement, scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.05,100)
  const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
  const software=debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  renderer.setPixelRatio(software ? .85 : Math.min(1.65,devicePixelRatio))
  let dirty=true
  const invalidate=()=>{dirty=true}
  root.className='model'
  root.replaceChildren(canvas)
  canvas.setAttribute('aria-label','Orbit equipment with drag. Use photo view for keyboard component inspection.')
  const controls=new OrbitControls(camera,canvas)
  controls.addEventListener("change",invalidate)
  controls.maxPolarAngle=Math.PI*.83
  controls.minDistance=1.35;controls.maxDistance=15;controls.enablePan=true
  const indoor=location==='in'
  const pi=Math.PI, metal=0xb1bcc7,black=0x171d25,frame=0x657281,brass=0xffaf39,copper=0xe28a51
  const shaft=new T.Group(),parts=[],materials=new Map()
  const part=(key,x=0,y=0,z=0)=>{
    const g=new T.Group()
    g.userData={key,offset:new T.Vector3(x,y,z)}
    parts.push(g);scene.add(g)
    return g
  }
  function shape(g,geo,color,x,y,z,rx=0,ry=0,rz=0){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.43,metalness:.33,side:T.DoubleSide}))
    const obj=new T.Mesh(geo,materials.get(color));obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz)
    g.add(obj);return obj
  }
  const box=(g,c,x,y,z,w,h,d,...r)=>shape(g,new T.BoxGeometry(w,h,d),c,x,y,z,...r)
  const cylinder=(g,c,x,y,z,r,h,...a)=>shape(g,new T.CylinderGeometry(r,r,h,36),c,x,y,z,...a)
  const ring=(g,c,x,y,z,r,t,rx=0)=>shape(g,new T.TorusGeometry(r,t,6,60),c,x,y,z,rx)
  const pipe=(g,c,r,...pts)=>shape(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),32,r,8),c,0,0,0)
  const screws=(g,x,y,z,w,h)=>{
    for(const i of [-1,1])for(const j of [-1,1]){
      const bolt=decorate&&g===plate
      if(bolt&&indoor&&j*y<0)continue
      const head=cylinder(g,bolt?0xf4b260:metal,x+w*i,y+h*j,z,bolt ? .047 : .025,.025,pi/2)
      const slot=box(g,black,x+w*i,y+h*j,z+.014,bolt ? .06 : .029,bolt ? .012 : .005,.003)
      if(bolt)head.userData.bolt=slot.userData.bolt=(j<0?2:0)+(i>0?1:0)
    }
  }
  const plate=part(null,0,0,1)
  const base=part(null,0,-.22,0)
  let siding,rotor,burner,inducer,inducing=false,forceMotion=false
  if(!indoor){
    box(base,0x777b82,0,-1.12,0,2.57,.14,2.57)
    box(base,frame,0,-.94,0,2.06,.12,2.06)
    for(const i of [-1,1])for(const j of [-1,1]){
      box(base,black,i*.85,-1.025,j*.85,.18,.06,.18)
      box(base,frame,i*.97,0,j*.97,.085,1.8,.085)
    }
    // Four individually removable fin banks, including the short service side.
    for(let k=0;k<4;k++){
      const side=part('coil',k===1?.63:k===3?-.63:0,0,k===0?.65:k===2?-.6:0)
      side.rotation.y=k*pi/2
      const w=k?1.84:1.22,x=k?0:-.31
      box(side,0x212933,x,0,.898,w,1.78,.04)
      for(let j=0;j<29;j++)box(side,0x4b5660,x,j*.059-.83,.93,w,.016,.02)
      for(let j=0;j<=w/.062;j++)box(side,frame,x-w/2+j*.062,0,.968,.021,1.77,.045)
      for(let j=0;j<2;j++)box(side,metal,x,.84*(j?1:-1),.98,w,.05,.035)
      if(!k){
        box(side,metal,x,.44,1,.31,.115,.025)
        screws(side,x,0,1,w/2-.04,.84)
      }
    }
    const top=part('fan',0,.93,0)
    const lid=new T.Shape()
    lid.moveTo(-1.04,-1.04);lid.lineTo(1.04,-1.04);lid.lineTo(1.04,1.04);lid.lineTo(-1.04,1.04);lid.closePath()
    const opening=new T.Path();opening.absarc(0,0,.875,0,pi*2,true);lid.holes.push(opening)
    shape(top,new T.ExtrudeGeometry(lid,{depth:.105,bevelSize:.018,bevelThickness:.02,bevelSegments:3}),frame,0,.88,0,-pi/2)
    for(let j=0;j<15;j++)ring(top,black,0,1.03,0,.19+j*.05,.009,pi/2)
    for(let j=0;j<5;j++)box(top,black,0,1.045,0,1.82,.017,.022,0,j*pi/5)
    cylinder(top,black,0,1.06,0,.2,.03)
    cylinder(top,0x272931,0,.87,0,.185,.35)
    top.add(shaft);shaft.position.y=.82;rotor=shaft
    for(let j=0;j<4;j++){
      const blade=new T.Shape()
      blade.moveTo(.12,-.06);blade.bezierCurveTo(.45,-.28,.86,-.31,.84,-.09)
      blade.bezierCurveTo(.82,.37,.64,.25,.12,.075)
      const paddle=new T.Group();shaft.add(paddle);paddle.rotation.y=j*pi/2
      shape(paddle,new T.ExtrudeGeometry(blade,{depth:.02,bevelEnabled:false}),0x45515b,0,0,0,1.23)
    }
    const compressor=part('ports',-.2,0,0)
    cylinder(compressor,black,-.16,-.26,.03,.37,1.18)
    for(const y of [-.8,.26,.33])cylinder(compressor,0x39404b,-.16,y,.03,.383,.05)
    box(compressor,metal,-.16,-.25,.399,.23,.31,.02)
    const service=part('ports',.42,-.25,.7)
    for(let j=0;j<2;j++){
      const y=-.78+.24*j,x=.47+.29*j
      pipe(compressor,copper,j?.044:.028,[-.16,.34,.03],[.08,.52,.05],[x,.24,.25],[x,y,.38],[x,y,.85])
      cylinder(service,brass,x,y,.97,.068,.33,pi/2)
      cylinder(service,brass,x,y+.07,1.03,.054,.15)
      cylinder(service,black,x,y,1.17,.045,.06,pi/2)
    }
    // 18 inches per world unit. The disconnect starts 40 inches beyond the lid.
    const disconnect=part('disconnect')
    siding=part(null)
    for(let i=0;i<10;i++)box(siding,0x89929b,2.99,-1.06+i*.28,-1.4,2.36,.286,.075,-.13)
    box(disconnect,frame,3.53,.94,-1.29,.39,.68,.15)
    box(disconnect,metal,3.53,.95,-1.08,.54,.8,.32)
    box(disconnect,frame,3.53,.94,-.908,.51,.76,.034)
    box(disconnect,metal,3.53,1.35,-1.05,.59,.04,.42)
    box(disconnect,black,3.83,.95,-1.06,.07,.32,.12,0,0,-.31)
    screws(disconnect,3.53,.94,-.89,.21,.31)
    // Weatherproof glands and flexible conduit to the service compartment.
    cylinder(disconnect,metal,3.53,.5,-1.04,.079,.12)
    cylinder(disconnect,metal,1.06,.49,.85,.078,.17,0,0,pi/2)
    pipe(disconnect,0x737b85,.053,[3.53,.48,-1.04],[3.5,.26,-1],[3.25,.08,-.81],[2.45,-.08,.04],[1.56,.27,.76],[1.25,.48,.85],[1.09,.49,.85])
    // A single line set. Leave the valve stubs exposed under the insulation.
    for(let j=0;j<2;j++){
      const y=-.78+.24*j,x=.47+.29*j
      pipe(service,copper,j?.045:.026,[x,y,1.07],[x+.09,y,1.07],[x+.18,y,1.07])
      pipe(service,j?0x202226:copper,j?.083:.026,[x+.18,y,1.07],[1.29,y,1.07],[1.6,y,.93],[2.04,y,.22],[2.42,y,-1.31])
      cylinder(service,frame,2.42,y,-1.31,j?.118:.065,.06,pi/2)
    }
    const tray=part('contact',.5,0,.06)
    box(tray,metal,.62,.26,.737,.65,1.21,.05)
    box(tray,frame,.62,-.34,.84,.65,.035,.25)
    const cap=part('cap',.05,.15,.84)
    cylinder(cap,metal,.463,.39,.865,.113,.54)
    for(const y of [.145,.38,.65])cylinder(cap,frame,.463,y,.865,.119,.025)
    const relay=part('contact',.86,0,.58)
    box(relay,black,.777,.09,.85,.237,.405,.17)
    box(relay,metal,.777,.09,.952,.111,.083,.04)
    for(let j=0;j<3;j++){
      const x=.697+j*.08
      cylinder(cap,brass,.39+.073*j,.68,.86,.019,.066)
      for(const y of [-.07,.25])cylinder(relay,brass,x,y,.951,.025,.036,pi/2)
      const c=[0xfab90e,0xfd362e,0x2081e7][j]
      pipe(tray,c,.013,[.39+.073*j,.69,.86],[.44+.08*j,.81-j*.04,.91],[x,.69,.873],[x,.25,.94])
      pipe(tray,c,.013,[x,-.07,.96],[x,-.195-j*.03,.96],[.42,-.184-j*.03,.93],[.36,.12,.82])
    }
    box(plate,frame,.62,.255,1.013,.651,1.245,.035)
    screws(plate,.62,.25,1.04,.27,.555)
  }else{
    box(base,frame,0,0,-.56,1.51,3.14,.07)
    for(const y of [-1.55,-.14,1.55])box(base,metal,0,y,0,1.55,.052,1.21)
    for(const i of [-1,1]){
      box(base,frame,i*.743,0,0,.044,3.1,1.18)
      box(base,metal,i*.705,0,.583,.09,3.1,.047)
    }
    for(const i of [-1,1]){
      box(plate,frame,0,.77*i,.637,1.46,1.5,.036)
      screws(plate,0,.77*i,.66,.68,.69)
      for(let j=0;j<8;j++)box(plate,black,0,.77*i+j*.05-.35,.66,1,.022,.01)
    }
    const evap=part('evap',0,.52,0)
    box(evap,metal,0,1.85,-.06,1.47,.56,1.06)
    for(let j=0;j<2;j++)pipe(evap,j?black:copper,j?.075:.032,[.25,1.72+.2*j,.4],[.29,1.72+.2*j,.68],[1.05,1.72+.2*j,.7])
    const filter=part('filter',-.6,0,0)
    box(filter,frame,-1.12,-.62,0,.72,1.8,1.02)
    box(filter,0xeee0cc,-1.12,-.44,.522,.72,.32,.019)
    for(let j=0;j<6;j++)box(filter,metal,-1.4+j*.11,-.44,.545,.019,.33,.03,0,0,.34)
    const fan=part('vent',0,-.19,.93)
    cylinder(fan,metal,0,-1.036,0,.45,1.05,0,0,pi/2)
    rotor=shaft;fan.add(shaft);shaft.position.set(.534,-1.036,0)
    cylinder(shaft,black,0,0,0,.36,.03,0,0,pi/2)
    for(let j=0;j<28;j++){
      const a=j*pi/14
      box(shaft,frame,.03,.34*Math.cos(a),.34*Math.sin(a),.073,.083,.023,a+.3)
    }
    const pcb=part('board',-.41,0,.7)
    box(pcb,0x1c6246,0,-.4,.57,.89,.38,.035)
    if(decorate){
      box(pcb,0x8738aa,.259,-.34,.622,.258,.139,.074)
      for(const x of [.183,.335])box(pcb,metal,x,-.34,.665,.04,.046,.018)
    }
    for(let j=0;j<(decorate?5:7);j++){
      box(pcb,black,-.36+j*.12,-.343,.607,.084,.12,.06)
      box(pcb,metal,-.36+j*.12,-.49,.6,.064,.061,.05)
      pipe(pcb,decorate?[0xef4234,0x2cb36b,0xfac419,0xeeeeee,0x3083f5][j]:[0xf06b3b,0x196bcc,0xfac419][j%3],.01,[-.36+j*.12,-.51,.63],[-.36+j*.13,-.63,.65],[.51,-.55-j*.023,.66],[.51,.4,.34])
    }
    const heat=part('sequence',0,.33,.6)
    box(heat,frame,0,1.13,.12,1.25,.49,.5)
    burner=new T.Group();heat.add(burner)
    const heads=decorate?4:5
    for(let j=0;j<heads;j++){
      const x=-.48+j*.96/(heads-1)
      cylinder(heat,black,x,1.12,.395,.086,.13,pi/2)
      ring(heat,metal,x,1.12,.464,.086,.015)
      if(!decorate)cylinder(burner,0x56acff,x,1.12,.47,.052,.025,pi/2)
    }
    cylinder(heat,brass,0,.8,.38,.046,1.2,0,0,pi/2)
    box(heat,metal,.285,.736,.382,.29,.265,.24)
    const draft=part('draft',.47,0,.71)
    inducer=new T.Group();inducer.position.set(-.216,.33,.437);draft.add(inducer)
    for(let k=0;k<10;k++){
      const a=k*Math.PI/5
      box(inducer,metal,.135*Math.cos(a),.135*Math.sin(a),0,.18,.032,.01,0,0,a+.35)
    }
    cylinder(draft,black,-.216,.33,.24,.344,.39,pi/2)
    for(let i=0;i<6;i++)ring(draft,frame,-.216,.33,.452,.046+i*.043,.011)
    cylinder(draft,black,.399,.264,.38,.148,.134,pi/2)
    pipe(draft,metal,.019,[-.084,.32,.462],[.156,.104,.48],[.39,.167,.513],[.394,.252,.46])
  }
  plate.visible=false
  scene.add(new T.HemisphereLight(0xf5f8ff,0x9caac0,1.65))
  for(const [x,y,z,c,i] of [[4,6,4,0xfff1d9,2.7],[-3,2,-3,0xaccfff,3],[-4,0,3,0xffffff,.86]]){
    const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)
  }
  let exploded=false,t=0,goal=0,active=false,frameId,prev=0,pointer
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  function reset(){
    controls.target.set(indoor?0:1.27,indoor?0:.03,0)
    camera.position.set(indoor?2.2:1.82,indoor?1.56:2.55,indoor?7.34:6.5)
    camera.position.multiplyScalar(1.14*Math.max(1,(indoor ? .94 : 1.26)*root.clientHeight/root.clientWidth))
    if(!indoor)camera.position.add(controls.target)
    controls.update()
  }
  function resize(){
    invalidate()
    renderer.setSize(root.clientWidth,root.clientHeight)
    camera.aspect=root.clientWidth/root.clientHeight;camera.updateProjectionMatrix()
  }
  const room=decorate?.({T,scene,renderer,camera,controls,indoor,box,cylinder,pipe,ring,plate,parts,invalidate,software,burner})
  reset();resize()
  const observer=new ResizeObserver(resize);observer.observe(root)
  function draw(now){
    frameId=requestAnimationFrame(draw)
    const spin=(active||inducing)&&(forceMotion||(!reduced&&!software))
    if((!dirty && t===goal && !spin)||now-prev<(software?190:32))return
    dirty=false
    const dt=Math.min((now-prev)/1000,.1);prev=now
    const old=t
    t=reduced||software?goal:t+(goal-t)*Math.min(1,dt*7)
    if(Math.abs(t-goal)<.001)t=goal
    if(t!==old){
      for(const g of parts)g.position.copy(g.userData.offset).multiplyScalar(t)
      camera.position.sub(controls.target).multiplyScalar((1+t*.4)/(1+old*.4)).add(controls.target)
    }
    if(spin&&inducing)inducer.rotation.z+=dt*3
    if(spin&&active)rotor.rotation[indoor?'x':'y']+=dt*4
    if(siding)siding.visible=camera.position.z>-.95
    room?.frame(now)
    renderer.render(scene,camera)
  }
  frameId=requestAnimationFrame(draw)
  canvas.onpointerdown=e=>{pointer=[e.clientX,e.clientY]}
  canvas.onpointerup=e=>{
    if(!pointer||Math.hypot(e.clientX-pointer[0],e.clientY-pointer[1])>5)return
    const bounds=canvas.getBoundingClientRect(),ray=new T.Raycaster()
    ray.setFromCamera(new T.Vector2((e.clientX-bounds.x)*2/bounds.width-1,1-(e.clientY-bounds.y)*2/bounds.height),camera)
    let hit=ray.intersectObjects(parts.filter(g=>g.visible),true).find(h=>h.object.visible)?.object
    if(room&&hit?.userData.bolt!=null){inspect('bolt:'+hit.userData.bolt);return}
    while(hit?.parent&&hit.parent!==scene)hit=hit.parent
    if(hit===plate){if(room)inspect('cover');else plate.visible=false;invalidate()}
    if(hit?.userData.key)inspect(hit.userData.key)
  }
  return {
    room,
    update(p,force){room?.update(p);invalidate();forceMotion=force;inducing=indoor&&p.heating;active=indoor?p.blower:p.running;if(burner)burner.visible=p.burning},
    scale(k){camera.position.sub(controls.target).divideScalar(k).add(controls.target);controls.update()},
    cover(){invalidate();plate.visible=!plate.visible},
    explode(){exploded=!exploded;goal=+exploded;if(exploded)plate.visible=false},
    reset(){invalidate();goal=t=0;exploded=plate.visible=false;for(const g of parts)g.position.set(0,0,0);reset()},
    destroy(){
      room?.dispose();observer.disconnect();cancelAnimationFrame(frameId);controls.dispose()
      scene.traverse(obj=>obj.geometry?.dispose())
      for(const mat of materials.values())mat.dispose()
      renderer.dispose();renderer.forceContextLoss();canvas.remove()
    }
  }
}
