import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,slotsFor,addSlot,assignSlot,walkable,nearest} from '../../src/house/places.ts'
import {tourStops,advanceTour,guideRoute} from '../../src/house/tour.ts'
import {vipBoard,vipScore,vipSpin,newVip} from '../../src/games/vipMath.ts'
test('five inventory slots migrate old saves, reject missing items and duplicates',()=>{
  assert.deepEqual(slotsFor(['key','note'],['cat']),['key','note','cat',null,null])
  assert.deepEqual(slotsFor(['key'],['cat'],['cat','cat','star','key']),['cat',null,null,'key',null])
  const slots=addSlot(fresh().slots,'key')
  assert.deepEqual(addSlot(slots,'key'),slots)
  assert.deepEqual(assignSlot(slots,3,'key'),[null,null,null,'key',null])
})
test('orientation advances only on the matching room and interaction',()=>{
  let step=0
  for(const stop of tourStops){
    assert.equal(advanceTour(step,'counter',stop.room),step)
    assert.equal(advanceTour(step,stop.id,stop.room==='gaming'?'reception':'gaming'),step)
    step=advanceTour(step,stop.id,stop.room)
  }
  assert.equal(step,tourStops.length)
})
test('the guide has a walkable route between every orientation stop',()=>{
  let from={x:0,z:-.45},room='reception'
  for(const stop of tourStops){
    if(room!==stop.room){room=stop.room;from={x:-.9,z:8.7}}
    const path=guideRoute(room,from,stop)
    const last=path.at(-1)??from
    assert.ok(Math.hypot(last.x-stop.x,last.z-stop.z)<.5,stop.id)
    assert.ok(path.every(p=>walkable(room)(p.x,p.z)),stop.id)
    assert.equal(nearest(room,stop.x,stop.z),stop.id)
    from=last
  }
})
test('expanded layout draws 16 symbols and recognizes fourth row and diagonal',()=>{
  assert.equal(vipBoard(4,()=>.99).length,16)
  const hits=vipScore([3,1,2,4,0,3,4,5,1,2,3,0,3,3,3,3],10)
  assert.equal(hits[0].cells.join(','),'12,13,14,15')
  assert.equal(hits[1].cells.join(','),'0,5,10,15')
})
test('four-corner resonance is an expanded collectible, no additional credit payout',()=>{
  const b=[1,2,3,1,3,4,0,2,0,5,2,3,1,0,4,1]
  const round=vipSpin(newVip(),10,b)
  assert.equal(round.anomaly,true);assert.equal(round.next.anomalies,1);assert.equal(round.paid,0)
  assert.equal(vipSpin(newVip(),10,b.slice(0,12)).anomaly,false)
})
