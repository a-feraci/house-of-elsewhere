export const arcadeNames={echoMatch:'Echo Match',signal:'Signal Lock',astral:'Astral Wheel',dice:'Binary Dice'}
export type ArcadeId=keyof typeof arcadeNames
export const drawIndex=(max:number)=>Math.floor(Math.random()*max)
