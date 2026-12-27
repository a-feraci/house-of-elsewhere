import type { VrmInfo } from './vrmFile'
export type LocalAvatar={file:Blob;name:string;info:VrmInfo;enabled:boolean}
const dbName='elsewhere.avatar-lab.v1',storeName='avatars'
function openDb():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(dbName,1)
  request.onupgradeneeded=()=>{request.result.createObjectStore(storeName)}
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error??Error('Avatar storage unavailable'))
  request.onblocked=()=>reject(Error('Avatar storage blocked'))
 })
}
async function transaction<T>(mode:IDBTransactionMode,work:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 const db=await openDb()
 try{return await new Promise<T>((resolve,reject)=>{
  const tx=db.transaction(storeName,mode),request=work(tx.objectStore(storeName))
  tx.oncomplete=()=>resolve(request.result)
  tx.onerror=()=>reject(tx.error??request.error)
  tx.onabort=()=>reject(tx.error??Error('Avatar storage aborted'))
 })}finally{db.close()}
}
export async function readAvatar(scope:string):Promise<LocalAvatar|null>{
 const value=await transaction('readonly',s=>s.get(scope)) as LocalAvatar|undefined
 return value?.file instanceof Blob&&typeof value.enabled==='boolean'?value:null
}
export async function saveAvatar(scope:string,record:LocalAvatar){await transaction('readwrite',s=>s.put(record,scope))}
export async function removeAvatar(scope:string){await transaction('readwrite',s=>s.delete(scope))}
