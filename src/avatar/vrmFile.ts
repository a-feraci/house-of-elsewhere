export const MAX_VRM_BYTES=32*1024*1024
export type VrmInfo={version:'0.x'|'1.x';title:string;bytes:number}
type VrmDocument={asset?:{version?:string};extensions?:{VRM?:{meta?:{title?:string}};VRMC_vrm?:{specVersion?:string;meta?:{name?:string}}};images?:Array<{uri?:string}>;buffers?:Array<{uri?:string}>;nodes?:unknown[]}
// Accept a self-contained binary VRM only. No model can initiate external image/buffer requests.
export function inspectVrm(buffer:ArrayBuffer):VrmInfo{
 if(buffer.byteLength>MAX_VRM_BYTES)throw Error('Use a VRM file of 32 MB or less.')
 if(buffer.byteLength<20)throw Error('This is not a binary VRM file.')
 const data=new DataView(buffer)
 if(data.getUint32(0,true)!==0x46546c67||data.getUint32(4,true)!==2||data.getUint32(8,true)!==buffer.byteLength)throw Error('Invalid VRM / GLB header.')
 const jsonLength=data.getUint32(12,true)
 if(data.getUint32(16,true)!==0x4e4f534a||jsonLength>buffer.byteLength-20||jsonLength>8*1024*1024)throw Error('Invalid model manifest.')
 let doc:VrmDocument
 try{doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonLength)))}catch{throw Error('Could not read the model manifest.')}
 if(!doc||typeof doc!=='object'||doc.asset?.version!=='2.0')throw Error('Unsupported glTF model.')
 const v1=doc.extensions?.VRMC_vrm,v0=doc.extensions?.VRM
 if(!v1&&!v0)throw Error('Export a .vrm humanoid from VRoid Studio, rather than a regular .glb file.')
 if((doc.nodes?.length??0)>5000||(doc.images?.length??0)>128)throw Error('This avatar is too complex for the browser preview.')
 for(const resource of [...(doc.images??[]),...(doc.buffers??[])]){
  if(resource.uri&&!(typeof resource.uri==='string'&&resource.uri.startsWith('data:')))throw Error('External textures and buffers are not allowed. Export a self-contained VRM.')
 }
 const name=v1?.meta?.name??v0?.meta?.title
 return {version:v1?'1.x':'0.x',title:typeof name==='string'&&name.trim()?name.trim().slice(0,100):'Imported avatar',bytes:buffer.byteLength}
}
