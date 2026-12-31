import * as audio from '../lab/core/audio.js'
import {icon} from '../lab/ui.js'

const pref='stPro2-audio'
let enabled=false,autoStart=true,ctx,lastClosed=false,lastFlame=false,lastChatter=-1
try{autoStart=localStorage.getItem(pref)!=='off'}catch{}

function session(active){
 // iOS can route Web Audio as ambient audio unless playback is requested.
 try{if(navigator.audioSession)navigator.audioSession.type=active?'playback':'auto'}catch{}
}
export function showSound(){
 const button=document.getElementById('soundControl')
 if(!button)return
 const running=enabled&&ctx?.state==='running'
 const label=running?'On':enabled?'Retry':autoStart?'Sound':'Off'
 button.setAttribute('aria-pressed',String(running))
 button.setAttribute('aria-label',running?'Mute equipment sound':'Enable equipment sound')
 button.title=button.getAttribute('aria-label')
 button.innerHTML=icon(running?'volume-2':'volume-x',17)+label
}
function start(){
 session(true)
 try{
   const context=audio.unlockAudio()
   if(context!==ctx){
     ctx=context
     ctx.addEventListener('statechange',showSound)
   }
   enabled=true
   showSound()
 }catch{
   enabled=false
   session(false)
   showSound()
 }
}
export function gesture(){
 if(autoStart&&(!enabled||ctx?.state!=='running'))start()
}
export function toggle(notify){
 autoStart=!(enabled&&ctx?.state==='running')
 try{localStorage.setItem(pref,autoStart?'on':'off')}catch{}
 if(!autoStart){
   enabled=false
   silence()
   showSound()
   notify('Equipment sound off')
   return
 }
 start()
 if(!enabled)return notify('Audio unavailable. Check browser audio permissions.')
 audio.setMuted(false)
 audio.playBeep()
 notify('Sound on · equipment follows the selected view')
}
export function silence(){
 audio.setMuted(true)
 audio.syncEquipmentSound({})
 session(false)
}
export function resume(){
 if(enabled&&!document.hidden)start()
}
export function click(){if(enabled)audio.playClick()}
export function update(s,p,place,playing){
 if(!enabled)return
 const active=playing&&!document.hidden&&!s.finished
 audio.setMuted(!active)
 const outside=place==='out'
 if(active&&outside&&lastClosed!==p.closed)audio.playContactor(p.closed)
 if(active&&outside&&s.ids.includes('drop')&&p.cool&&p.coilV<20&&s.age%6===1&&lastChatter!==s.age){
   audio.playContactor(false)
   lastChatter=s.age
 }
 if(active&&!outside&&p.v.flame&&!lastFlame)audio.playWhoosh()
 lastClosed=p.closed
 lastFlame=p.v.flame
 // A stalled condenser fan can hum while the compressor is still running.
 const state=outside?{fan:p.fan,compressor:p.running,stalled:p.values.fanA>0&&!p.fan}:
   {...p.v,blower:p.blower,stalled:p.cool&&!p.blower||p.v.stage==='inducer-fail'}
 audio.syncEquipmentSound(active?state:{})
}
