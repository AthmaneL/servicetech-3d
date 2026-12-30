import test from 'node:test'
import assert from 'node:assert/strict'
import {ids,start,plant,cases,sample,needed,missing,isolated,score,pressure,measured,heatCall} from '../lab/plant.js'
import {coach,debrief,review} from '../lab/coach.js'

function record(s,key){
  const n=sample(s,key)
  s.notes.push(n)
  return n
}
for(const id of ids)test(id+' · evidence, explanation and restoration at every ambient',()=>{
  for(let variation=-4;variation<=4;variation++){
    const s=start(id,false,variation)
    assert.equal(needed(s).length,2)
    for(const key of needed(s)){
      s.power=!isolated(key)
      const n=record(s,key)
      assert.ok(n.relevant&&n.value&&!n.value.includes('undefined'))
      assert.ok(review(s).count>=1)
    }
    assert.equal(missing(s).length,0)
    assert.ok(debrief(s).includes('conflicts'),debrief(s))
    s.phase='verify';s.power=true
    assert.equal(missing(s).length,2)
    const p=plant(s)
    assert.equal(p.flow,1200)
    assert.equal(p.supply-s.inside,heatCall(id)?44:-19)
    if(!heatCall(id)){
      assert.equal(p.cycle.suction-p.cycle.evap,10)
      assert.equal(p.cycle.cond-p.cycle.liquid,10)
      assert.ok(p.cycle.low<p.cycle.high)
    }
    for(const key of needed(s))record(s,key)
    assert.deepEqual(missing(s),[])
    assert.equal(score(s),100)
    s.power=false
    const off=plant(s)
    assert.equal(off.flow,0);assert.equal(off.values.line,0);assert.equal(off.cycle,null)
  }
})
test('meter, pressure interpolation, lockout and intermittent demand',()=>{
  assert.equal(measured('VAC',['A2','A1']),'coilV')
  assert.equal(measured('VAC',['A2','C']),undefined)
  assert.equal(measured('Ω',['A1','A2']),'ohm')
  assert.equal(pressure(100),317.56)
  for(let t=20;t<145;t++)assert.ok(pressure(t+1)>pressure(t))
  const s=start('drop')
  assert.equal(plant(s).coilV,15.4)
  assert.ok(!plant(s).running)
  s.cycle++;assert.ok(plant(s).running)
  assert.ok(!record(s,'coilV').relevant)
  s.target=90;assert.ok(!plant(s).call)
  assert.ok(!record(s,'demand').relevant)
  assert.equal(missing(s).length,2)
  s.blocks++;s.errors++;s.hints++
  assert.equal(score(s),77)
})
test('coach tests an alternative against evidence without disclosing the root cause',()=>{
  const s=start()
  assert.match(coach(s,'Could it be a restriction?'),/Log a reading/)
  record(s,'gauges')
  const response=coach(s,'Could it be a restriction?')
  assert.match(response,/conflicts/)
  assert.match(response,/19 °F/)
  assert.doesNotMatch(response,/low refrigerant/i)
  assert.match(coach(s,'Could it be a leak?'),/fits/)
  assert.equal(review(s).count,1)
})
test('float interrupts R upstream of every thermostat request',()=>{
 const s=start('drain')
 s.fanOn=true
 const v=plant(s).values
 assert.deepEqual([v.source,v.float,v.control,v.green,v.demand,v.heat],[25.6,25.6,0,0,0,0])
 s.phase='verify'
 s.mode='Off'
 assert.equal(plant(s).values.green,25.6)
 assert.equal(plant(s).values.demand,0)
 assert.equal(plant(s).blower,true)
})
test('blower capacitor failure leaves outdoor unit running during the sample',()=>{
 const p=plant(start('blower'))
 assert.ok(p.running&&!p.blower&&p.values.amps>0)
 assert.equal(p.values.blowerA,0)
 assert.equal(p.values.green,25.6)
 assert.equal(p.values.blowerCap,2.1)
 assert.ok(Number.isFinite(p.supply))
})
