import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMLoaderPlugin,VRMUtils,type VRM,type VRMHumanBoneName} from '@pixiv/three-vrm'
import type {PhotoPose,PhotoExpression} from '../features/photo/photoSettings'
import {inspectVrm} from './vrmFile.ts'
export type Expression='neutral'|'happy'|'angry'|'sad'|'surprised'|'relaxed'
export type ImportedAvatar={group:T.Group;pose:(ms:number,moving:boolean,expression?:PhotoExpression,photoPose?:PhotoPose)=>void;dispose:()=>void;headY:number}
export async function loadVrm(file:Blob):Promise<ImportedAvatar>{
 const bytes=await file.arrayBuffer()
 inspectVrm(bytes)
 const loader=new GLTFLoader()
 loader.register(parser=>new VRMLoaderPlugin(parser))
 const gltf=await loader.parseAsync(bytes,'')
 const vrm=gltf.userData.vrm as VRM|undefined
 if(!vrm){VRMUtils.deepDispose(gltf.scene);throw Error('The file does not contain a supported VRM humanoid.')}
 try{
  VRMUtils.rotateVRM0(vrm)
  VRMUtils.removeUnnecessaryVertices(vrm.scene)
  VRMUtils.combineSkeletons(vrm.scene)
  vrm.scene.updateMatrixWorld(true)
  const box=new T.Box3().setFromObject(vrm.scene)
  const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
  if(!Number.isFinite(size.y)||size.y<.05||size.y>1000)throw Error('The avatar has invalid body dimensions.')
  const scale=1.72/size.y
  const root=new T.Group(),body=new T.Group()
  root.add(body);body.add(vrm.scene)
  body.scale.setScalar(scale);body.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale)
  const head=vrm.humanoid.getNormalizedBoneNode('head')
  const headY=head?Math.max(1.1,Math.min(1.65,head.getWorldPosition(new T.Vector3()).y)):1.5
  let last=0
  const rotate=(name:VRMHumanBoneName,x:number,y:number,z:number)=>{
   const bone=vrm.humanoid.getNormalizedBoneNode(name)
   if(bone)bone.rotation.set(x,y,z)
  }
  const pose=(ms:number,moving:boolean,expression:PhotoExpression='neutral',photoPose:PhotoPose='relaxed')=>{
   const dt=last?Math.min(.05,Math.max(0,(ms-last)/1000)):0;last=ms
   const wave=moving?Math.sin(ms*.010):0
   rotate('leftUpperArm',-wave*.32,0,-1.25);rotate('rightUpperArm',wave*.32,0,1.25)
   rotate('leftLowerArm',-.08,0,-.08);rotate('rightLowerArm',-.08,0,.08)
   rotate('leftUpperLeg',wave*.39,0,0);rotate('rightUpperLeg',-wave*.39,0,0)
   rotate('leftLowerLeg',Math.max(0,-wave)*.24,0,0);rotate('rightLowerLeg',Math.max(0,wave)*.24,0,0)
   rotate('head',0,moving?0:Math.sin(ms*.0014)*.055,0)
   body.position.y=-box.min.y*scale+(moving?Math.abs(wave)*.025:0)
   // Base locomotion is always restored before applying a photo gesture.
   rotate('leftHand',0,0,0);rotate('rightHand',0,0,0)
   if(!moving){
    if(photoPose==='wave'){
     rotate('rightUpperArm',-.15,0,-.48);rotate('rightLowerArm',-.2,0,-1.45);rotate('rightHand',0,0,Math.sin(ms*.006)*.22)
     rotate('head',0,.09,-.08)
    }else if(photoPose==='salute'){
     rotate('rightUpperArm',-.45,0,-.35);rotate('rightLowerArm',-.4,0,-1.5);rotate('rightHand',0,.15,-.2)
     rotate('head',0,.06,-.08)
    }else if(photoPose==='hip'){
     rotate('leftUpperArm',.12,0,-.8);rotate('leftLowerArm',-.25,0,-1.25);rotate('head',0,.1,.12)
    }else if(photoPose==='heart'){
     rotate('leftUpperArm',-.64,0,-.8);rotate('rightUpperArm',-.64,0,.8)
     rotate('leftLowerArm',-.85,0,-.92);rotate('rightLowerArm',-.85,0,.92)
     rotate('leftHand',0,.3,.12);rotate('rightHand',0,-.3,-.12)
     rotate('head',0,0,.08)
    }
   }
   const em=vrm.expressionManager
   if(em){
    for(const name of ['happy','angry','sad','surprised','relaxed','blinkLeft','blinkRight','blink']){
     if(em.getExpression(name))em.setValue(name,0)
    }
    if(expression==='wink'){
     if(em.getExpression('blinkLeft'))em.setValue('blinkLeft',1)
     if(em.getExpression('happy'))em.setValue('happy',.35)
    }else{
     if(expression!=='neutral'&&em.getExpression(expression))em.setValue(expression,.8)
     if(em.getExpression('blink'))em.setValue('blink',ms%4800>4650?Math.sin((ms%4800-4650)/150*Math.PI):0)
    }
   }
   vrm.update(dt)
  }
  pose(0,false)
  return {group:root,pose,headY,dispose(){root.removeFromParent();VRMUtils.deepDispose(vrm.scene)}}
 }catch(error){VRMUtils.deepDispose(vrm.scene);throw error}
}
