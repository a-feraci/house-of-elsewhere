import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaultLook,nearest,otherFloors,spots} from '../../src/house/places.ts'
import {appearanceOf} from '../../src/house/appearance.ts'
test('found clues are never offered as interaction targets again',()=>{
 const key=spots.reception.find(s=>s.id==='key')
 assert.equal(nearest('reception',key.x,key.z),'key')
 assert.notEqual(nearest('reception',key.x,key.z,['key']),'key')
})
test('one elevator per floor and two destinations',()=>{
 for(const id of ['reception','gaming','prizes']){
  assert.equal(spots[id].filter(s=>s.id==='elevator').length,1)
  assert.equal(otherFloors(id).length,2)
  assert.ok(!otherFloors(id).includes(id))
 }
})
test('appearance sync excludes inventory and preserves separate accessory slots',()=>{
 const look=appearanceOf({...defaultLook,headwear:'Halo',hairAccessory:'Kitty ears',tailVolume:90,carry:'cat',carryClue:'key',height:250})
 assert.equal(look.headwear,'Halo');assert.equal(look.hairAccessory,'Kitty ears')
 assert.equal(look.tailVolume,90);assert.equal(look.height,100)
 assert.ok(!('carry' in look));assert.ok(!('carryClue' in look))
})
