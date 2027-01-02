// Dimensions use the equipment model's 18-inch grid.
export function decorate({T,scene,renderer,camera,controls,indoor,box,cylinder,pipe,ring,plate,parts,invalidate,software,burner}){
 const metal=0xb2bdc7,dark=0x2a3139,white=0xe6e4df,copper=0xcc7347,pi=Math.PI
 const floor=indoor?-1.59:-1.2
 scene.background=new T.Color(indoor?0x554e48:0xafd6e3)
 controls.maxPolarAngle=1.55;controls.maxAzimuthAngle=1.26;controls.minAzimuthAngle=-1.26
 controls.maxDistance=11
 const concrete=document.createElement('canvas')
 concrete.width=concrete.height=512
 const ctx=concrete.getContext('2d')
 ctx.fillStyle='#918d86';ctx.fillRect(0,0,512,512)
 for(let i=0;i<23000;i++){
   ctx.fillStyle=i%2?'#fff2':'#0002'
   ctx.fillRect(Math.random()*512,Math.random()*512,2,2)
 }
 ctx.strokeStyle='#454642';ctx.lineWidth=3;ctx.strokeRect(0,0,512,512)
 const map=new T.CanvasTexture(concrete);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(8,8);map.colorSpace=T.SRGBColorSpace
 const ground=box(scene,0xedece7,0,floor-.05,0,26,.1,26)
 ground.material.map=map
 const frost=[],panelScrews=plate.children.filter(o=>o.userData.bolt!=null)
 const dust=[]
 const jets=[]
 let element,glow,heat=0,slope=0,start=0
 if(indoor){
   box(scene,0x9c9288,0,1.1,-1.25,17,6,.11)
   for(let i=-7;i<=7;i++)box(scene,0x9d7755,i*1.1,1,-1.12,.1,5.3,.21)
   box(scene,0x635548,0,3.81,0,18,.1,25)
   for(let i=-6;i<=6;i++)box(scene,0xad815c,i*1.14,3.65,0,.13,.3,14)
   for(const x of [-1.12,0]){
     const h=x?3.4:1.44
     box(scene,metal,x,3.55-h/2,-.04,x?.72:1.42,h,1.01)
     for(let i=0;i<4;i++)box(scene,0x727e8c,x,3.45-i*h/4,-.04,x?.76:1.46,.037,1.05)
   }
   cylinder(scene,white,2.44,.06,-.22,.72,3.28)
   for(const y of [-1.53,1.7])cylinder(scene,dark,2.44,y,-.22,.736,.09)
   box(scene,0x344354,2.44,.29,.504,.43,.65,.05)
   for(const x of [2.2,2.68]){
     pipe(scene,copper,.044,[x,1.7,-.19],[x,2.24,-.2],[x,2.35,-.64],[x,3.67,-.64])
     cylinder(scene,dark,x,1.8,-.19,.077,.12)
   }
   pipe(scene,white,.067,[.65,1.67,.44],[.93,1.66,.66],[1.18,1.54,.64],[1.21,-1.12,.59],[1.26,-1.4,.56],[1.34,-1.52,.49])
   pipe(scene,metal,.117,[-.27,.43,.22],[-.77,.55,.6],[-.79,2.33,.62],[-.75,2.55,-.54],[-.74,2.55,-1.18])
   for(let i=0;i<2;i++)pipe(scene,i?dark:copper,i?.075:.032,[1,1.72+.2*i,.7],[1.51,1.72+.2*i,.7],[1.58,2+.2*i,.53],[1.58,3.71,.49])
   box(scene,0x344150,-2.62,1.18,-.88,1.03,1.5,.24)
   for(let i=0;i<5;i++)cylinder(scene,metal,-3+i*.18,2.78,-.9,.03,1.75)
   for(let i=0;i<4;i++){
     box(scene,0x6f747a,-3.3,-1.43+i*.61,.08,1.84,.067,.87)
     for(const j of [-1,1])box(scene,dark,-3.3+j*.88,-.41,.44,.07,2.34,.07)
     box(scene,i%2?0x63787d:0xb08554,-3.41,-1.17+i*.61,.04,1.2,.43,.64)
   }
   // Four burner mouths, aligned with the four flames in the cabinet view.
   const spill=new T.PointLight(0x3982ff,.33,.93)
   spill.position.set(0,1.14,.6)
   burner.add(spill)
   for(let i=0;i<4;i++){
     const jet=new T.Group()
     jet.position.set(-.48+i*.32,1.12,.47)
     burner.add(jet)
     jets.push(jet)
     for(const [radius,h,color,opacity] of [[.074,.142,0x185bff,.58],[.05,.093,0x42bfff,.83],[.023,.067,0xd2f7ff,.78]]){
       const mat=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending})
       dust.push(mat)
       const cone=new T.Mesh(new T.ConeGeometry(radius,h,24),mat)
       cone.rotation.x=Math.PI*.39
       cone.position.set(0,.016,h*.45)
       jet.add(cone)
     }
   }
   const igniter=new T.Group()
   scene.add(igniter)
   igniter.position.set(-.61,1.025,.49)
   igniter.rotation.z=-.53
   box(igniter,0xeee2cc,0,-.03,0,.064,.09,.044)
   box(igniter,metal,0,-.048,0,.13,.016,.053)
   box(igniter,0x383336,0,.083,0,.035,.15,.019)
   element=Array.from({length:14},(_,i)=>box(igniter,0x262121+i,0,.037+.0086*i,.011,.03,.0088,.006))
   glow=new T.PointLight(0xff6315,0,.58);glow.position.set(-.53,1.14,.55);scene.add(glow)
   frost.push(box(scene,0xc9f0fc,0,1.85,.484,1.46,.54,.02))
 }else{
   for(let j=0;j<24;j++)box(scene,j%2?0xbdc5c9:0xbac2c6,0,floor+j*.279,-1.51,23,.284,.11,-.14)
   for(let i=0;i<24;i++)box(scene,0x9f825e,-4.85,.37,-1.25+i*.35,.11,3.16,.333)
   box(scene,0x858985,0,-1.08,-1.46,22,.37,.13)
   for(const x of [-2.85,5.83]){
     box(scene,white,x,1.97,-1.32,1.91,2.26,.14)
     box(scene,0x384e61,x,1.97,-1.23,1.72,2.06,.07)
     box(scene,white,x,1.97,-1.16,1.79,.068,.08)
     box(scene,white,x,1.97,-1.16,.066,2.08,.08)
   }
   for(let i=0;i<23;i++){
     const bush=new T.Mesh(new T.DodecahedronGeometry(.48+Math.random()*.33,1),new T.MeshStandardMaterial({color:i%2?0x516d37:0x325231,flatShading:true}))
     bush.position.set(-3.5+Math.sin(i)*.48,floor+Math.random()*.57,-.35+.43*i);scene.add(bush)
     dust.push(bush.material)
   }
   frost.push(pipe(scene,0xd6f8ff,.097,[.96,-.54,1.07],[1.29,-.54,1.07],[1.6,-.54,.93],[2.04,-.54,.22],[2.42,-.54,-1.31]))
 }
 for(const obj of frost){obj.material.transparent=true;obj.material.depthWrite=false}
 if(!software){
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
   const key=scene.children.find(l=>l.isDirectionalLight)
   key.castShadow=true;key.shadow.mapSize.set(1024,1024)
   scene.traverse(o=>{if(o.isMesh){o.castShadow=o!==ground;o.receiveShadow=true}})
 }
 const perspective=(x,y,z)=>{
   const delta=new T.Vector3(x,y,z)
   controls.target.add(delta);camera.position.add(delta);controls.update();invalidate()
 }
 return {perspective,
  update(p){
   plate.visible=p.cover>0
   for(const o of panelScrews)o.visible=p.screws?p.screws.includes(o.userData.bolt):o.userData.bolt<p.cover
   for(const obj of frost){obj.visible=p.ice>.01;obj.material.opacity=p.ice*.96}
   heat=p.heat||0;slope=p.heatSlope||0;start=performance.now()
  },
  frame(now){
   if(!element)return
   if(burner.visible)jets.forEach((jet,i)=>{
     jet.scale.z=1+Math.sin(now*.031+i*4)*.07+Math.sin(now*.051+i*2)*.055
     jet.rotation.x=.035*Math.sin(now*.019+i)
   })
   const t=Math.min(1,Math.max(0,heat+slope*(now-start)/1000))
   element.forEach((seg,i)=>{
     const f=Math.max(0,t*(.29+.71*Math.min(i/9,1))-.1)
     seg.material.emissive.setRGB(1.8*f,f**2*.89,f**4*.32)
   })
   glow.intensity=t*t*.29
  },dispose(){map.dispose();dust.forEach(m=>m.dispose());scene.traverse(l=>l.shadow?.dispose())}}
}
