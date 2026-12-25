import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rooms, spots, nearest, walkable, items, prizes, fresh } from '../../src/house/places.ts'
import { pennyPay } from '../../src/house/penny.ts'

for(const room of Object.keys(rooms)){
  test(room+' has a walkable path from spawn to every interaction',()=>{
    const allowed=walkable(room)
    const queue=[[0,10.75]],seen=new Set(),visited=new Set()
    for(const [x,z] of queue){
      const id=nearest(room,x,z)
      for(const spot of spots[room]){
        if(spot.id===id&&Math.hypot(spot.x-x,spot.z-z)<spot.radius)visited.add(spot)
      }
      for(const [u,v] of [[x+.25,z],[x-.25,z],[x,z+.25],[x,z-.25]]){
        const key=u+','+v
        if(!seen.has(key)&&allowed(u,v)){seen.add(key);queue.push([u,v])}
      }
    }
    assert.deepEqual(spots[room].filter(t=>!visited.has(t)),[])
    assert.equal(nearest(room,0,10.8),null)
  })
}
test('all six clues are distinct and all prizes are earnable',()=>{
  const ids=Object.values(spots).flat().map(s=>s.id).filter(id=>id in items)
  assert.deepEqual(ids.sort(),Object.keys(items).sort())
  assert.equal(fresh().owned.length,0)
  for(const [,,n] of Object.values(prizes))assert.ok(n<=ids.length)
})
test('every outcome of the three penny machines matches its paytable',()=>{
  const totals={moon:0,berry:0,bell:0}
  for(let n=0;n<125;n++){
    const v=[n%5,Math.floor(n/5)%5,Math.floor(n/25)]
    for(const id in totals)totals[id]+=pennyPay(id,v)
  }
  assert.deepEqual(totals,{moon:120,berry:110,bell:112})
  assert.equal(pennyPay('bell',[0,0,0]),40)
  assert.equal(pennyPay('berry',[0,4,0]),5)
  assert.equal(pennyPay('moon',[3,1,1]),1)
})
