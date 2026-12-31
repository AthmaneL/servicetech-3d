import test from 'node:test'
import assert from 'node:assert/strict'
import {newJob,pool,read,step,faults,verified,canRepair,repair,log,evidence} from '../pro/system.js'
import {isolated} from '../lab/plant.js'
const fixture=(ids,heat=false,n=90)=>step(newJob({heat,ids}),n)

test('Cooling transients, energy balance, frost and pressure trip',()=>{
 const ok=fixture([])
 const p=read(ok)
 assert.ok(p.stable&&p.sh===10&&p.sc===10&&p.delta===-19)
 assert.ok(Math.abs(ok.high-p.liquid-p.sc)<.1)
 assert.ok(Math.abs(p.suction-ok.low-p.sh)<.1)
 const starved=read(fixture(['charge'])),blocked=read(fixture(['restriction']))
 assert.ok(starved.sc<3&&blocked.sc>15&&starved.sh>20&&blocked.sh>20)
 assert.ok(read(fixture(['over'])).amps>p.amps)
 assert.equal(read(fixture(['blower'])).flow,0)
 assert.ok(fixture(['blower']).ice>.65)
 assert.ok(fixture(['fan']).headTrip)
 assert.ok(read(fixture(['fan'],false,5)).running)
 assert.equal(read(fixture(['drain'])).board,false)
 ok.power=false
 step(ok,160)
 assert.ok(Math.abs(ok.high-ok.low)<.5)
})

test('Heat proof, ignition failure, limit, inducer and retries',()=>{
 const normal=fixture([],true)
 assert.ok(read(normal).v.flame&&read(normal).v.blower)
 assert.ok(normal.events.some(e=>e.text==='igniter'))
 assert.ok(!read(fixture(['igniter'],true)).v.flame)
 assert.ok(fixture(['filter'],true,120).limit>0)
 const fail=fixture(['sensor'],true,190)
 assert.ok(fail.lastSignal>0&&fail.lastSignal<1)
 assert.equal(read(fail).v.stage,'lockout')
 assert.equal(fail.furnace.ignitionTries,3)
 for(const [k,draft] of [['draft',-1.25],['motor',0]]){
  const s=fixture([k],true)
  assert.equal(s.lastDraft,draft)
  assert.ok(log(s,'draft'))
  assert.equal(read(s).v.gas,false)
 }
})

test('Isolation, invalid readings, revision of evidence and verification',()=>{
 const s=fixture(['blower','fan'],false,1)
 assert.ok(canRepair(s,'blower'))
 assert.equal(log(s,'blowerCap'),false)
 assert.equal(log(s,'gauges'),false)
 assert.ok(log(s,'vent'));assert.ok(log(s,'fan'))
 s.power=false;step(s)
 assert.ok(canRepair(s,'blower'))
 assert.ok(log(s,'blowerCap'))
 assert.equal(canRepair(s,'blower'),'')
 repair(s,'blower')
 assert.ok(evidence(s,'fan').includes('fan'))
 assert.ok(!verified(s))
})

function *combos(list,chosen=[]){
 if(chosen.length)yield chosen
 if(chosen.length===3)return
 for(const [i,id] of list.entries()){
  const next=[...chosen,id]
  if(next.filter(k=>['charge','restriction','over'].includes(k)).length>1)continue
  yield*combos(list.slice(i+1),next)
 }
}
test('All eligible one-, two- and three-fault cases can be tested and returned to service',()=>{
 let count=0
 for(const heat of [false,true])for(const ids of combos(pool(heat))){
   const s=newJob({ids,heat,seed:count++})
   const order=['drain','fuse','motor','draft','igniter','sensor','drop','contact','fan','blower','filter','leak','coil','restriction','over','charge']
   for(const id of order.filter(k=>ids.includes(k))){
     s.power=true
     const needs=faults[id].tests
     for(let n=0;n<180;n++){
       step(s)
       if(n<8)continue
       const needed=evidence(s,id).filter(k=>!isolated(k)&&k!=='fuse')
       if(!needed.length)break
       for(const t of needed)log(s,t)
     }
     s.power=false;step(s)
     for(const k of needs)if(isolated(k)||k==='fuse')log(s,k)
     assert.equal(canRepair(s,id),'',ids.join()+': '+id+' '+evidence(s,id))
     repair(s,id)
   }
   s.power=true;step(s,90)
   assert.ok(verified(s),ids.join())
 }
 assert.equal(count,359)
})

test('R-410A practice calculator reads bubble at 375 psig without rounding saturation to an integer',async()=>{
 const {ptCalculation}=await import('../pro/system.js')
 const {diff,sat}=ptCalculation('bubble',375,102)
 assert.equal(diff.toFixed(2),'9.68')
 assert.equal(sat.toFixed(2),'111.68')
 assert.equal(ptCalculation('bubble',1000,102).sat,undefined)
})
