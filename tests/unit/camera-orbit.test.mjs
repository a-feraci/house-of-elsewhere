import {test} from 'node:test'
import assert from 'node:assert/strict'
import {headingFromMovement,frontHeading,orbitOffset,orbitRoomFraction,mirrorResolution,DEFAULT_ORBIT} from '../../src/world/reception/cameraOrbit.ts'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8)
test('orbit can face avatar without altering movement heading',()=>{
 const facing=headingFromMovement(0,-1,0)
 const back=orbitOffset(facing,DEFAULT_ORBIT.elevation,3.5)
 const front=orbitOffset(frontHeading(facing),DEFAULT_ORBIT.elevation,3.5)
 near(front.z,-back.z);near(front.x,-back.x);near(front.y,back.y)
 assert.equal(headingFromMovement(0,0,facing),facing)
 near(headingFromMovement(1,0,0),-Math.PI/2)
})
test('room boundary clips along camera ray, preserving orbit angle',()=>{
 const f=orbitRoomFraction(13,0,3,2)
 near(f,.3);near(13+3*f,13.9)
 assert.equal(orbitRoomFraction(0,0,3,2),1)
 assert.ok(orbitRoomFraction(0,14.8,0,3)<.25)
})
test('mirror resolution follows physical viewport and respects GPU and mobile caps',()=>{
 assert.deepEqual(mirrorResolution(1720,1312,false,8192),{width:2150,height:1640})
 assert.equal(mirrorResolution(3000,2000,false,2048).width,2048)
 assert.equal(mirrorResolution(1170,2532,true,8192).height,1536)
 assert.deepEqual(mirrorResolution(0,0,true,8192),{width:1,height:1})
})
