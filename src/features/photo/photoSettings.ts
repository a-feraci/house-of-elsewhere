export const expressions=['neutral','happy','angry','sad','surprised','relaxed','wink'] as const
export type PhotoExpression=typeof expressions[number]
export const poses=['relaxed','wave','salute','hip','heart'] as const
export type PhotoPose=typeof poses[number]
export const filters={
  Original:'none',
  Ultraviolet:'saturate(1.48) hue-rotate(12deg) contrast(1.1)',
  Dream:'brightness(1.09) saturate(.83) contrast(.91)',
  'Retro Y2K':'sepia(.23) saturate(1.22) contrast(1.15)',
  Monochrome:'grayscale(1) contrast(1.12)',
} as const
export type PhotoFilter=keyof typeof filters
export type PhotoSettings={expression:PhotoExpression;pose:PhotoPose;filter:PhotoFilter;framing:'full'|'portrait';zoom:number}
export const defaultPhoto:PhotoSettings={expression:'neutral',pose:'relaxed',filter:'Original',framing:'full',zoom:1}
export function photoFrame(framing:PhotoSettings['framing'],zoom:number,headY:number){
 const z=Math.max(.65,Math.min(1.8,Number.isFinite(zoom)?zoom:1))
 return {height:framing==='portrait'?headY:1.03,distance:(framing==='portrait'?1.25:3.1)/z}
}
