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
       const needed=evidence(s,id).filter(k=>!isolated(k))
       if(!needed.length)break
       for(const t of needed)log(s,t)
     }
     s.power=false;step(s)
     for(const k of needs)if(isolated(k))log(s,k)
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

test('Cold igniter stays dark and a warm element cools after proof',()=>{
 const fault=newJob({heat:true,ids:['igniter']})
 const normal=newJob({heat:true,ids:[]})
 let warming=false,hot=false,cooling=false
 for(let i=0;i<95;i++){
   step(fault);step(normal)
   assert.equal(fault.ember,0)
   assert.equal(read(fault).v.flame,false)
   const v=read(normal).v
   if(v.stage==='igniter'&&normal.ember>0&&normal.ember<1)warming=true
   if(v.stage==='gas'&&normal.ember===1)hot=true
   if(v.stage==='heat-delay'&&normal.ember>0&&normal.ember<1)cooling=true
 }
 assert.ok(warming&&hot&&cooling)
 assert.equal(normal.ember,0)
})

test('A failed proof or trial must be captured before authorizing an ignition repair',()=>{
 for(const [id,k] of [['draft','draft'],['igniter','hsi'],['sensor','signal']]){
   const job=fixture([id],true,6)
   assert.ok(log(job,'sequence'))
   assert.ok(evidence(job,id).includes('sequence'))
   step(job,190)
   assert.ok(log(job,'sequence'))
   if(isolated(k)){job.power=false;step(job)}
   assert.ok(log(job,k))
   assert.deepEqual(evidence(job,id),[])
 }
})

test('Voltage dip and open winding cannot use the same coil sample',()=>{
 const s=fixture(['drop','contact'],false,10)
 log(s,'coilV');log(s,'demand')
 assert.deepEqual(evidence(s,'drop'),[])
 assert.ok(evidence(s,'contact').includes('coilV'))
 step(s,30)
 log(s,'coilV')
 assert.ok(!evidence(s,'contact').includes('coilV'))
})

test('Refrigeration diagnosis waits for airflow, with fresh readings after repair',()=>{
 const s=fixture(['blower','charge'])
 assert.ok(!log(s,'gauges'))
 assert.match(s.notes[0].reason,/airflow/)
 s.metered={red:true,low:true}
 s.power=false;step(s)
 repair(s,'blower')
 assert.deepEqual(s.metered,{})
 assert.equal(s.low,s.high)
 s.power=true;step(s,90)
 assert.ok(!verified(s))
 assert.ok(log(s,'gauges'))
 assert.deepEqual(evidence(s,'charge'),['air','leakTest'])
})

test('The high limit removes flame before the blower stops',()=>{
 const s=fixture(['filter'],true,90)
 for(let i=0;i<30&&!s.limit;i++)step(s)
 assert.ok(s.limit>0)
 assert.equal(read(s).v.flame,false)
 assert.equal(read(s).v.gas,false)
 assert.equal(read(s).blower,true)
})

test('All non-refrigerant repairs have one accepted choice and require isolation',async()=>{
 const {procedures,advanceTask}=await import('../pro/procedures.js')
 assert.equal(Object.keys(procedures).length,13)
 for(const k in procedures){
   const s=newJob({ids:[k]})
   s.work={k,actions:[],step:0}
   assert.ok(advanceTask(s,'inspect'))
   s.power=false
   assert.equal(advanceTask(s,'inspect'),'')
   assert.ok(advanceTask(s,'confirm'))
   const trials=['0','1','2'].map(cmd=>{
     const trial=structuredClone(s)
     const result=advanceTask(trial,cmd)
     if(!result){
       assert.equal(advanceTask(trial,'confirm'),'')
       assert.equal(trial.work.actions.length,3)
     }else{
       assert.equal(trial.work.step,1)
       assert.equal(trial.errors,1)
     }
     return result
   })
   assert.equal(trials.filter(x=>!x).length,1,k)
 }
})

test('The float, fuse and thermostat cable give distinct evidence on heat and cool calls',()=>{
 for(const heat of [true,false]){
  const s=fixture(['drain','fuse'],heat)
  const volts=()=>{const v=read(s).values;return [v.source,v.float,v.fuseIn,v.fuseV,v.fuseOut,v.control]}
  assert.deepEqual(volts(),[25.6,25.6,0,0,0,0])
  assert.equal(log(s,'fuseV'),false)
  assert.match(s.notes[0].reason,/drain float/)
  s.power=false;repair(s,'drain');s.power=true
  assert.deepEqual(volts(),[25.6,0,25.6,25.6,0,0])
  assert.ok(log(s,'source')&&log(s,'fuseV'))
  assert.equal(log(s,'fuseOhm'),false)
  assert.equal(log(s,'cableRC'),false)
  s.power=false
  assert.ok(log(s,'fuseOhm'))
  assert.equal(s.notes[0].value,'OL')
  assert.ok(log(s,'cableYC'))
  assert.equal(s.notes[0].value,'OL')
  assert.match(canRepair(s,'fuse'),/cable R–C/)
  assert.ok(log(s,'cableRC'))
  assert.equal(s.notes[0].value,'0.3 Ω')
  assert.equal(canRepair(s,'fuse'),'')
  repair(s,'fuse')
  assert.equal(read(s).values.fuseOhm,.2)
  assert.equal(read(s).values.cableRC,'OL')
  s.power=true
  assert.deepEqual(volts(),[25.6,0,25.6,0,25.6,25.6])
  assert.ok(log(s,'fuseV'))
  assert.ok(evidence(s,'fuse').includes('fuseV'))
 }
})
