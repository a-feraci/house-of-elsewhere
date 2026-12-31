import {test} from 'node:test'
import assert from 'node:assert/strict'
import {photoFrame,defaultPhoto,filters,poses,expressions} from '../../src/features/photo/photoSettings.ts'
test('photo defaults to original full-body framing and neutral pose',()=>{
 assert.equal(defaultPhoto.filter,'Original')
 assert.equal(defaultPhoto.expression,'neutral')
 assert.equal(filters.Original,'none')
 assert.ok(poses.includes(defaultPhoto.pose))
 assert.ok(expressions.includes('wink'))
})
test('portrait targets face and zoom changes distance within bounds',()=>{
 assert.equal(photoFrame('portrait',1,1.52).height,1.52)
 assert.ok(photoFrame('portrait',1,1.52).distance<photoFrame('full',1,1.52).distance)
 assert.ok(photoFrame('full',1.5,1.52).distance<photoFrame('full',1,1.52).distance)
 assert.deepEqual(photoFrame('full',100,1.52),photoFrame('full',1.8,1.52))
 assert.deepEqual(photoFrame('full',NaN,1.52),photoFrame('full',1,1.52))
})
