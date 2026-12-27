export const DEFAULT_ORBIT={elevation:.38,distance:3.5}
export const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value))
export function headingFromMovement(x:number,z:number,previous:number){
 return Math.hypot(x,z)>1e-6?Math.atan2(-x,-z):previous
}
export function frontHeading(facing:number){return facing+Math.PI}
export function orbitOffset(yaw:number,elevation:number,distance:number){
 const planar=Math.cos(elevation)*distance
 return {x:Math.sin(yaw)*planar,y:Math.sin(elevation)*distance,z:Math.cos(yaw)*planar}
}
// Clip along the orbit ray instead of independently clamping x/z, keeping the angle intact.
export function orbitRoomFraction(x:number,z:number,dx:number,dz:number){
 let fraction=1
 if(dx>0)fraction=Math.min(fraction,(13.9-x)/dx)
 else if(dx<0)fraction=Math.min(fraction,(-13.9-x)/dx)
 if(dz>0)fraction=Math.min(fraction,(15.5-z)/dz)
 else if(dz<0)fraction=Math.min(fraction,(-15.5-z)/dz)
 return clamp(fraction,0,1)
}
export function mirrorResolution(width:number,height:number,mobile:boolean,maxTextureSize:number){
 const cap=Math.min(mobile?1536:2560,maxTextureSize)
 const scale=Math.min(1.25,cap/Math.max(width,height,1))
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))}
}
