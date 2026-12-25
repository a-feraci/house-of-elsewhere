import test from 'node:test'
import assert from 'node:assert/strict'
import {start, play, score, spin, evaluate, shuffle} from '../../src/games/rules.ts'

test('weighted boundaries and unique deck',()=>{
  for(const [n,v] of [[0,0],[28,1],[52,2],[74,3],[90,4],[98,5]]){
    assert.equal(spin(()=>n/100)[0],v)
  }
  assert.equal(new Set(shuffle(52)).size,52)
})
test('right triple, four without duplicate triples, diagonals',()=>{
  const board=[0,1,1,1,2,2,2,2,3,4,5,0]
  assert.deepEqual(score(board,10),{win:82,bonus:1,hits:[1,2,3,4,5,6,7]})
  assert.equal(score([5,1,2,4,0,5,4,1,0,4,5,1],10).win,110)
})
test('free spins never debit and can retrigger',()=>{
  const s=play(start(),'legacy',-1,()=>.99)
  assert.equal(s.credits,1110)
  assert.equal(s.free,21)
  assert.equal(play(s,'legacy',-1,()=>.99).credits,1730)
})
test('all poker categories including low ace',()=>{
  const examples=[[0,2,4,6,21],[9,22,0,1,2],[1,14,2,15,4],[0,13,26,1,2],[12,0,14,2,3],[0,1,2,4,5],[0,13,26,1,14],[0,13,26,39,1],[12,0,1,2,3],[8,9,10,11,12]]
  examples.forEach((hand,i)=>assert.equal(evaluate(hand),i))
})
test('hold survives serialization and switching machines, draw only charges once',()=>{
  let s=play(start(),'neon')
  s=play(s,'neon',0)
  const first=s.cards[0]
  s=play(JSON.parse(JSON.stringify(s)),'quantum')
  s=play(s,'neon')
  assert.equal(s.cards[0],first)
  assert.ok(s.credits>=480)
  assert.ok(s.active&&!s.drawing)
})
test('no repeat picks or premature banking, fracture, payout and sweep',()=>{
  const s=play(start(),'quantum',-1,()=>.999)
  assert.deepEqual(play(s,'quantum'),s)
  const safe=play(s,'quantum',3)
  assert.deepEqual(play(safe,'quantum',3),safe)
  assert.equal(play(safe,'quantum').credits,502)
  assert.equal(play(safe,'quantum',0).credits,490)
  let sweep=s
  for(let i=3;i<12;i++)sweep=play(sweep,'quantum',i)
  assert.equal(sweep.credits,2510)
  assert.equal(sweep.active,false)
})
test('insufficient credits block every new round',()=>{
  for(const g of ['legacy','neon','quantum']){
    const s={...start(),credits:9}
    assert.equal(play(s,g),s)
  }
})
