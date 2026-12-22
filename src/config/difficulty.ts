import {WORLDS} from './worlds.ts'
export type Difficulty='easy'|'medium'|'hard'
export type Mode='kids'|Difficulty
// The original difficulty numbers. stay: how long an opponent is visible, warn: time to duck (ms).
export const LEVELS:Record<Difficulty,{name:string,hearts:number,stay:number,warn:number}>={
 easy:{name:'Easy',hearts:5,stay:2200,warn:850},
 medium:{name:'Medium',hearts:3,stay:1500,warn:550},
 hard:{name:'Hard',hearts:2,stay:1000,warn:380}
}
export const MODES:Mode[]=['kids','easy','medium','hard']
export const modeName=(m:Mode)=>m==='kids'?'Kids':LEVELS[m].name
export const LEVELS_PER_WORLD=12

export interface RoundConfig{
 mode:Mode
 duration:number
 hearts:number          // Infinity in Kids Mode
 stay:number
 warn:number
 missPenalty:number
 hitScale:number        // 1.4 = 40 % larger hit area
 autoDuck:boolean
 flakesPerHit:number
 presentEvery:number    // average time between presents (ms)
 weave:number           // how far opponents sway sideways (px)
 goals:[number,number,number] // score for one, two and three stars
}
/** Level 0 in the first world uses exactly the original difficulty. Later levels get gently harder. */
export function roundConfig(mode:Mode,world:number,level:number,autoDuck=true):RoundConfig{
 const step=Math.min(1,(level+world*3)/(LEVELS_PER_WORLD+WORLDS.length*3))
 const weave=level<3?0:Math.min(34,(level-2)*4)
 if(mode==='kids')return {mode,duration:60000,hearts:Infinity,stay:4000-1000*step,warn:1400,missPenalty:0,hitScale:1.4,
  autoDuck,flakesPerHit:2,presentEvery:8000,weave:weave*.5,goals:[0,8,15]}
 const d=LEVELS[mode],base={easy:[5,9,14],medium:[7,12,18],hard:[8,14,21]}[mode]
 return {mode,duration:30000,hearts:d.hearts,stay:Math.round(d.stay*(1-.3*step)),warn:Math.round(d.warn*(1-.15*step)),missPenalty:1,hitScale:1,
  autoDuck:false,flakesPerHit:1,presentEvery:9000,weave,goals:base.map(g=>g+Math.floor(level/4)) as [number,number,number]}
}
export function starsFor(cfg:RoundConfig,score:number){return cfg.goals.filter(g=>score>=g).length}
