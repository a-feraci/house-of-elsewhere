import test from 'node:test'
import assert from 'node:assert/strict'
import {inspectVrm,MAX_VRM_BYTES} from '../../src/avatar/vrmFile.ts'
function glb(doc,bin){
 const str=new TextEncoder().encode(JSON.stringify(doc))
 const jsonLength=Math.ceil(str.length/4)*4
 const len=20+jsonLength+(bin?8+bin.byteLength:0)
 const bytes=new Uint8Array(len),view=new DataView(bytes.buffer)
 view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,len,true)
 view.setUint32(12,jsonLength,true);view.setUint32(16,0x4e4f534a,true)
 bytes.fill(32,20,20+jsonLength);bytes.set(str,20)
 if(bin){view.setUint32(20+jsonLength,bin.byteLength,true);view.setUint32(24+jsonLength,0x004e4942,true);bytes.set(new Uint8Array(bin),28+jsonLength)}
 return bytes.buffer
}
const v1={asset:{version:'2.0'},extensions:{VRMC_vrm:{specVersion:'1.0',meta:{name:'Test avatar'}}}}
test('VRM 1.0 and legacy metadata recognized',()=>{
 assert.equal(inspectVrm(glb(v1)).title,'Test avatar')
 assert.equal(inspectVrm(glb({asset:{version:'2.0'},extensions:{VRM:{meta:{title:'Legacy'}}}})).version,'0.x')
})
test('malformed models and ordinary GLB are rejected',()=>{
 assert.throws(()=>inspectVrm(new ArrayBuffer(4)),/binary VRM/)
 assert.throws(()=>inspectVrm(glb({asset:{version:'2.0'}})),/Export a .vrm/)
 const invalid=glb(v1);new DataView(invalid).setUint32(8,1,true)
 assert.throws(()=>inspectVrm(invalid),/header/)
 assert.throws(()=>inspectVrm(new ArrayBuffer(MAX_VRM_BYTES+1)),/32 MB/)
})
test('reject external model resources',()=>{
 assert.throws(()=>inspectVrm(glb({...v1,images:[{uri:'https://example.invalid/texture.png'}]})),/External/)
 assert.throws(()=>inspectVrm(glb({...v1,buffers:[{uri:'other.bin'}]})),/External/)
})
// A small original synthetic rig verifies the official loader and animation adapter.
// It is a test fixture, not a production avatar or third-party asset.
test('official loader accepts a synthetic VRM humanoid and poses it',async()=>{
 const nodes=[{name:'hips',translation:[0,.85,0],children:[1,6,9]}, 
 {name:'spine',translation:[0,.2,0],children:[2]},
 {name:'chest',translation:[0,.24,0],children:[3,12,15]},
 {name:'neck',translation:[0,.15,0],children:[4]},
 {name:'head',translation:[0,.15,0]},
 {name:'unused'},
 {name:'leftUpperLeg',translation:[.12,0,0],children:[7]},
 {name:'leftLowerLeg',translation:[0,-.4,0],children:[8]},
 {name:'leftFoot',translation:[0,-.4,.02]},
 {name:'rightUpperLeg',translation:[-.12,0,0],children:[10]},
 {name:'rightLowerLeg',translation:[0,-.4,0],children:[11]},
 {name:'rightFoot',translation:[0,-.4,.02]},
 {name:'leftUpperArm',translation:[.18,.08,0],children:[13]},
 {name:'leftLowerArm',translation:[.24,0,0],children:[14]},
 {name:'leftHand',translation:[.22,0,0]},
 {name:'rightUpperArm',translation:[-.18,.08,0],children:[16]},
 {name:'rightLowerArm',translation:[-.24,0,0],children:[17]},
 {name:'rightHand',translation:[-.22,0,0]},
 {name:'fixtureMesh',mesh:0}]
 const humanBones=Object.fromEntries(nodes.slice(0,18).map((n,i)=>[n.name,{node:i}]).filter(([n])=>n!=='unused'))
 const xyz=new Float32Array([-.25,0,0,.25,0,0,0,1.8,0])
 const doc={asset:{version:'2.0'},extensionsUsed:['VRMC_vrm'],extensions:{VRMC_vrm:{specVersion:'1.0',meta:{name:'Synthetic test',authors:['Elsewhere test'],licenseUrl:'https://vrm.dev/licenses/1.0/'},humanoid:{humanBones}}},scene:0,scenes:[{nodes:[0,18]}],nodes,buffers:[{byteLength:xyz.byteLength}],bufferViews:[{buffer:0,byteLength:xyz.byteLength}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[-.25,0,0],max:[.25,1.8,0]}],meshes:[{primitives:[{attributes:{POSITION:0}}]}]}
 const {loadVrm}=await import('../../src/avatar/vrmAvatar.ts')
 const avatar=await loadVrm(new Blob([glb(doc,xyz.buffer)]))
 assert.equal(avatar.group.children.length,1);assert.ok(Number.isFinite(avatar.headY))
 avatar.pose(1000,true,'happy');avatar.pose(1020,false);avatar.dispose()
})
