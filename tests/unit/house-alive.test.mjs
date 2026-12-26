import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,spots,defaultLook} from '../../src/house/places.ts'
import {quests,questStatus} from '../../src/house/quests.ts'
import {nearLine,simulateVip} from '../../src/games/vipMath.ts'
test('seven distinct playable cabinets on the gaming floor',()=>{
 const ids=spots.gaming.map(x=>x.id).filter(id=>['legacy','neon','quantum','echoMatch','signal','astral','dice'].includes(id))
 assert.equal(ids.length,7);assert.equal(new Set(ids).size,7)
})
test('quests require acceptance and can be claimed only once',()=>{
 const cat=quests.find(q=>q.id==='cat'),p={...fresh(),found:['key']}
 assert.equal(questStatus(cat,p),'Locked')
 p.questAccepted=['cat'];assert.equal(questStatus(cat,p),'Ready')
 p.questClaimed=['cat'];assert.equal(questStatus(cat,p),'Claimed')
})
test('default outfit is futuristic with no earrings and height and width independent',()=>{
 assert.equal(defaultLook.outfit,'Cyberline');assert.equal(defaultLook.adornment,'None')
 assert.equal(defaultLook.height,50);assert.equal(defaultLook.width,50)
})
test('near-line detection leaves all paying boards alone',()=>{
 assert.deepEqual(nearLine(Array(12).fill(0),10),[])
 assert.deepEqual(nearLine([5,5,1,0,1,2,3,4,2,3,4,0],10),[0,1])
})
test('RTP simulations are deterministic and disclose queued free spins',()=>{
 const a=simulateVip(3,10,1000,77),b=simulateVip(3,10,1000,77)
 assert.deepEqual(a,b);assert.equal(a.rounds,1000);assert.ok(a.staked>0);assert.ok(a.queued>=0)
 assert.equal(a.freeAwarded-a.freeUsed,a.queued)
})
