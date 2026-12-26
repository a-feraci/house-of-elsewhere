import {defaultLook,type Look} from './places.ts'
import {normalizeStyle} from './style.ts'
// Only copy well-typed appearance fields. Carry/inventory are not synchronized.
export function appearanceOf(value:unknown):Omit<Look,'carry'|'carryClue'>{
 const raw=typeof value==='object'&&value!==null?value as Record<string,unknown>:{}
 const out={...defaultLook}
 for(const key of Object.keys(defaultLook) as (keyof Look)[]){
  if(key==='carry'||key==='carryClue')continue
  const v=raw[key],fallback=defaultLook[key]
  if(typeof v===typeof fallback&&(typeof v!=='string'||v.length<=100)){
   if(typeof fallback==='string'&&fallback.startsWith('#')&&!/^#[0-9a-f]{6}$/i.test(String(v)))continue
   Object.assign(out,{[key]:v})
  }
 }
 const {carry:_,carryClue:__,...look}={...out,...normalizeStyle(out)}
 void _;void __
 return {...look}
}
