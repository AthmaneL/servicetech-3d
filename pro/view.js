import {$,b,ib,icon} from '../lab/ui.js'
import {build} from '../lab/model.js'
import {decorate} from './room.js'
import {equipment} from '../lab/cutaway.js'
import {animate} from '../lab/live.js'

const locations={
 out:{fan:[26,14,'Outdoor fan'],coil:[15,54,'Condenser coil'],cap:[36,31,'Run capacitor'],contact:[36.5,46,'Contactor'],ports:[39,69,'Service ports'],disconnect:[91.5,17,'Disconnect']},
 in:{draft:[85,20,'Pressure switch'],sequence:[70,42,'Burner assembly'],board:[45,79,'Control board'],vent:[80,80,'Blower'],filter:[34,48,'Return filter'],pan:[64,91,'Drain safety']}
}
export function makeView(get,action,notify){
 let where='out',walk=false,model,zoom=1,x=0,y=0,drag,previous,spots=true
 const root=$('environment')
 function fit(){
   const real=$('real')
   if(!real)return
   const w=real.parentElement.clientWidth,h=real.parentElement.clientHeight,ratio=where==='out'?1.5:1
   const width=Math.min(w,h*ratio)
   const dx=Math.max(0,(width*zoom-w)/2),dy=Math.max(0,(width*zoom/ratio-h)/2)
   x=Math.min(dx,Math.max(-dx,x));y=Math.min(dy,Math.max(-dy,y))
   real.style.width=width+'px';real.style.height=width/ratio+'px'
   real.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')'
   real.style.setProperty('--inv',1/zoom)
 }
 new ResizeObserver(fit).observe(root)
 function controls(){
   const {s,playing,speed}=get()
   $('strip').innerHTML='<div class="buttons">'+[['out','Outdoor','fan'],['in','Furnace','flame'],['stat','Thermostat','thermometer']].map(([k,t,i])=>b('where:'+k,t,i,k===where?'active':'')).join('')+'</div><div class="buttons"><span id="timeText"></span>'+ib('pause',playing?'pause':'play',playing?'Pause clock':'Resume clock')+b('speed',speed+'×','','','id="speed"')+'</div>'
   const count=s.panels[where]
   const coverLabel=count?(s.power?'Inside view':'Undo bolt · '+count):'Show cover'
   const powerControl=s.power?ib('power','circle-power','Isolate power'):b('power',s.rig?'Service':'Restore','lock-open','active')
   const runControl=s.power&&!s.work&&!s.rig?b('runSwitch',s.mode==='Off'?'Run':'Off','','',`aria-label="${s.mode==='Off'?'Request '+(s.heat?'heat':'cooling'):'Turn thermostat off'}"`):''
   $('sceneTools').innerHTML=runControl+(where==='stat'?'':b('walk',walk?'Photo':'Walk in 3D',walk?'image':'move-3d')+(!walk?ib('spots',spots?'eye':'eye-off','Toggle inspection points'):'')+b('cover',coverLabel,'package-open'))+powerControl
   $('movement').innerHTML=where==='stat'?'':(walk?ib('move:left','arrow-left','Walk left')+ib('move:right','arrow-right','Walk right'):'')+ib('zoom:in','plus','Step closer')+ib('zoom:out','minus','Step back')+ib('home','rotate-ccw','Reset viewpoint')
 }
 function refresh(){
   const {s,p,playing,speed}=get()
   const inside=where==='in',on=playing&&!document.hidden
   const cover=s.panels[where]
   $('timeText').textContent=String(Math.floor(s.age/60)).padStart(2,'0')+':'+String(s.age%60).padStart(2,'0')
   $('liveStatus').innerHTML='<i style="background:'+(!s.power||!playing?'#f59660':'')+'"></i>'+(playing?s.exam?(p.call?s.mode+' request':'Standby'):p.stage:'Paused')+'<b>'+Math.round(where==='out'?s.outside:s.inside)+'°F</b>'
   if(where==='stat'){
     const key=[s.mode,s.fanOn,s.target,Math.round(s.inside),p.call,p.board,s.power].join()
     if(previous===key)return
     previous=key
     const status=!s.power?'Power isolated':!p.board?'No 24 V supply':(p.call?s.mode+' on':s.mode==='Off'?'Off':'Standby')+' · Fan '+(s.fanOn?'On':'Auto')
     const help=s.power?b('meter:board','Test R and C','zap'):b('power',s.rig?'Resume service':'Restore power','circle-power')
     root.innerHTML=`<div class="stat"><small>${p.board?'ServiceTech':'Lab readings · display off'}</small><fieldset ${p.board?'':'disabled'}>
     <div class="face"><div class="lcd ${p.board?'':'blank'}"><div>Inside<strong>${Math.round(s.inside)}°</strong></div><div>Set to<b>${s.target}°</b></div><div>${status}</div></div>
     <div>${b('set:1','▲','','','aria-label="Raise setpoint"')+b('set:-1','▼','','','aria-label="Lower setpoint"')}</div></div><div class="switches">
     ${['Off',s.heat?'Heat':'Cool'].map(t=>b('hvac:'+t,t,'',t===s.mode?'selected':'')).join('')+b('fanOn',s.fanOn?'Fan on':'Fan auto')}</div></fieldset>
     ${p.board?'<p>Single stage · °F</p>':'<div class="statHelp">'+help+'</div>'}</div>`
     return
   }
   if(model){
     model.update({running:p.fan&&on,blower:p.blower&&on,burning:p.v.flame,heating:p.v.inducer&&on,heat:p.v.igniterHeat||s.ember,heatSlope:!on?0:p.v.stage==='igniter'?speed/17:!p.v.igniter&&s.ember?-speed/8:0,ice:s.ice,cover,screws:s.screws?.[where]},on)
     return
   }
   const real=$('real')
   if(!real)return
   if(!inside){
     const key=[p.fan,on].join()
     if(previous!==key){
       real.querySelector('canvas')?.remove()
       animate(real,{running:p.fan&&on,fault:s.ids.includes('coil')?'coil':''},on)
       previous=key
     }
     real.querySelector('.frost').style.opacity=s.ice
   }else{
     const key=[JSON.stringify(p.v),speed,s.ember,p.call,p.board,s.power,p.blower,s.target,Math.round(s.inside),on].join()
     if(previous!==key){
       previous=key
       $('insidePhoto').innerHTML=equipment({...p.v,ember:s.ember,heatRate:on?speed:0,signal:p.signal,call:p.call,mode:s.mode,power:p.board,offline:s.power?'No 24 V':'Isolated',type:'furnace',blower:p.blower,room:Math.round(s.inside),target:s.target})
       if(!on)$('insidePhoto').getAnimations({subtree:true}).forEach(a=>a.pause())
     }
   }
 }
 function draw(){
   model?.destroy();model=null;previous=null;animate(null,{})
   const {s}=get()
   controls()
   root.className=where==='stat'?'stat':''
   root.replaceChildren()
   if(where==='stat'){refresh();return}
   if(walk){
     try{
       model=build(root,where,k=>action(k==='cover'||k.startsWith('bolt:')?k:'part:'+k),decorate)
       refresh();return
     }catch(e){walk=false;notify('WebGL 2 unavailable. Photo mode is active.');controls()}
   }
   const indoor=where==='in',n=s.panels[where]
   const dots=spots?Object.entries(locations[where]).map(([k,[a,b,t]])=>n&&(!s.power||['contact','cap','draft','sequence','board','vent','pan','filter'].includes(k))?'':`<button class="spot" data-act="part:${k}" style="left:${a}%;top:${b}%" aria-label="${t}"><span>${t}</span></button>`).join(''):''
   const screws=(s.screws?.[where]??[0,1,2,3].slice(0,n)).map(i=>`<button class="bolt" aria-label="Remove bolt ${i+1}" data-act="bolt:${i}" style="left:${i%2?94:6}%;top:${i>1?95:5}%"><i></i></button>`).join('')
   root.innerHTML=`<div class="coverBlur" style="--photo:url(${new URL('lab/'+(indoor?'cabinet':'out')+'.webp',document.baseURI).href})"></div><div id="photoFrame"><div id="real">${indoor?'<div id="insidePhoto"></div><button id="miniStat" data-act="where:stat" aria-label="Open thermostat"></button>':'<img draggable="false" src="lab/out.webp" alt="Outdoor condensing unit"><div class="frost"></div>'}${n?'<div class="panelCover '+(indoor?'indoor':'')+'">'+screws+'</div>':''}${dots}</div></div>`
   const real=$('real')
   real.onpointerdown=e=>{
     if(e.target.closest('button'))return
     drag=[e.clientX-x,e.clientY-y];real.setPointerCapture(e.pointerId)
   }
   real.onpointermove=e=>{if(drag){x=e.clientX-drag[0];y=e.clientY-drag[1];fit()}}
   real.onlostpointercapture=()=>drag=null
   refresh();fit()
 }
 function command(a,v){
   if(a==='start'){spots=!get().s.demo;walk=false;a='where'}
   if(a==='where'){where=v;zoom=1;x=y=0;draw()}
   if(a==='walk'){walk=!walk;draw();if(walk)notify('Drag to look around. Use the arrows to move. Tap equipment to inspect.')}
   if(a==='move'&&model)model.room.perspective(v==='left'?-.45:.45,0,0)
   if(a==='zoom'){
     const k=v==='in'?1.32:1/1.32
     if(model)model.scale(k)
     else{zoom=Math.min(3.5,Math.max(1,zoom*k));fit()}
   }
   if(a==='home'){zoom=1;x=y=0;model?.reset();refresh();fit()}
   if(a==='spots'){spots=!spots;draw()}
 }
 function panel(){if(model){controls();refresh()}else{zoom=1;x=y=0;draw()}}
 return {draw,panel,controls,refresh,command,place:()=>where}
}
