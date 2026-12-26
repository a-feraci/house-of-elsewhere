import test from 'node:test'
import assert from 'node:assert/strict'
import {vipScore,vipSpin,newVip} from '../../src/games/vipMath.ts'

test('left and right triples, four pays once, two-paying-line cap',()=>{
  const board=[0,1,1,1,2,2,2,2,5,5,5,5]
  assert.deepEqual(vipScore(board,5),[
    {cells:[1,2,3],symbol:1,paid:11,free:0},
    {cells:[4,5,6,7],symbol:2,paid:30,free:1}
  ])
})
test('rounding per paying line and awarded collectible',()=>{
  const r=vipSpin(newVip(),5,[2,2,2,0,1,3,4,0,3,4,1,5])
  assert.equal(r.paid,13)
  assert.equal(r.next.credits,230)
  assert.deepEqual(r.next.tokens,[1,0,0])
})
test('kiss jackpot, free spin retrigger, no debit',()=>{
  const r=vipSpin({...newVip(),credits:0,free:1},10,[5,5,5,5,0,1,2,3,4,0,1,2])
  assert.equal(r.cost,0)
  assert.equal(r.paid,160)
  assert.equal(r.next.free,5)
  assert.deepEqual(r.next.tokens,[0,0,1])
})
test('VIP meter caps increment, fills and resets with bonus',()=>{
  const r=vipSpin({...newVip(),meters:[4,0,0,0]},10,[2,2,2,0,2,2,2,1,3,4,1,0])
  assert.equal(r.paid,80)
  assert.equal(r.next.meters[0],0)
  assert.equal(r.free,3)
  assert.deepEqual(r.activated,['Starlight'])
})
test('no debit if insufficient funds or invalid bet/board',()=>{
  assert.equal(vipSpin({...newVip(),credits:0},5),null)
  assert.equal(vipSpin(newVip(),50),null)
  assert.equal(vipSpin(newVip(),5,[0]),null)
})
