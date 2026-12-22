import {ITEMS,VILLAGE,findItem,MAX_UPGRADE,type Category} from '../config/items.ts'
import {MODES,LEVELS_PER_WORLD,type Difficulty,type Mode} from '../config/difficulty.ts'
import {WORLDS} from '../config/worlds.ts'
import {ACHIEVEMENTS} from '../config/achievements.ts'
export const SAVE_VERSION=2
export interface Placed{uid:number,item:string,x:number,y:number,level:number}
export interface Stats{hits:number,throws:number,rounds:number,wins:number,perfects:number,dodges:number,bestStreak:number,presents:number,rainbow:number,playedMs:number}
export interface SaveData{
 version:number,flakes:number
 owned:Record<Category,string[]>
 equipped:{characters:string,hats:string,outfits:string,snowballs:string,pets:string}
 stars:Record<string,number>     // 'world:level' -> best star rating
 bonusStars:number               // stars from achievements
 bests:Record<Mode,number>,mode:Mode,world:number
 achievements:string[],stats:Stats
 inventory:Record<string,number>,village:Placed[],nextUid:number
 audio:{master:number,music:number,sfx:number,voice:number,muted:boolean,vibration:boolean}
 parent:{maxMode:Mode,sessionMinutes:number,autoDuck:boolean,kidsOnly:boolean}
 effects:'full'|'reduced'
}
export type EquipSlot=keyof SaveData['equipped']
export function newSave():SaveData{return {
 version:SAVE_VERSION,flakes:0,
 owned:{characters:['santa'],hats:['none'],outfits:['none'],snowballs:['classic'],pets:['none'],decorations:[]},
 equipped:{characters:'santa',hats:'none',outfits:'none',snowballs:'classic',pets:'none'},
 stars:{},bonusStars:0,bests:{kids:0,easy:0,medium:0,hard:0},mode:'easy',world:0,achievements:[],
 stats:{hits:0,throws:0,rounds:0,wins:0,perfects:0,dodges:0,bestStreak:0,presents:0,rainbow:0,playedMs:0},
 inventory:{},village:[],nextUid:1,
 audio:{master:.8,music:.45,sfx:.8,voice:.8,muted:false,vibration:false},
 parent:{maxMode:'hard',sessionMinutes:0,autoDuck:true,kidsOnly:false},effects:'full'}}

type Loose=Record<string,any>
const isObject=(v:unknown):v is Loose=>typeof v==='object'&&v!==null&&!Array.isArray(v)
const int=(v:unknown,min:number,max:number,otherwise:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):otherwise
const unit=(v:unknown,otherwise:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(1,v)):otherwise
const bool=(v:unknown,otherwise:boolean)=>typeof v==='boolean'?v:otherwise
const one=<T>(v:unknown,all:readonly T[],otherwise:T)=>all.includes(v as T)?v as T:otherwise

/** Version 1 is the save from Elf Snowball Fight. Its clothes live on as items here. */
function fromV1(old:Loose):Loose{
 const hats=['none','berry','plum','crown'],coats=['none','candycoat','twilight','honey']
 const owned:string[]=Array.isArray(old.owned)?old.owned:[],pick=(prefix:string,names:string[])=>names.filter((_,i)=>i===0||owned.includes(prefix+i))
 const bests=isObject(old.bests)?old.bests:{medium:old.best}
 return {version:2,flakes:old.flakes,owned:{hats:pick('hat',hats),outfits:pick('coat',coats)},
  equipped:{hats:hats[old.hat]??'none',outfits:coats[old.coat]??'none'},bests,mode:old.level,audio:{muted:old.muted}}
}
const migrations:Record<number,(d:Loose)=>Loose>={1:fromV1}
/** Upgrades and checks anything that was loaded. Throws if it is not a save at all, repairs smaller mistakes. */
export function readSave(raw:unknown):SaveData{
 if(!isObject(raw))throw new Error('Not a save file')
 let d:Loose=raw,version=typeof d.version==='number'?d.version:('flakes' in d&&'owned' in d?1:0)
 if(!version)throw new Error('Not a save file')
 if(version>SAVE_VERSION)throw new Error('Save is from a newer version of the game')
 while(version<SAVE_VERSION){d=migrations[version](d);version++}
 const s=newSave()
 s.flakes=int(d.flakes,0,999999,0)
 if(isObject(d.owned))for(const cat of Object.keys(s.owned) as Category[]){
  const list=Array.isArray(d.owned[cat])?d.owned[cat]:[]
  s.owned[cat]=[...new Set([...s.owned[cat],...list.filter((id:unknown)=>typeof id==='string'&&ITEMS[cat].some(i=>i.id===id))])] as string[]
 }
 if(isObject(d.equipped))for(const slot of Object.keys(s.equipped) as EquipSlot[])s.equipped[slot]=one(d.equipped[slot],s.owned[slot],s.equipped[slot])
 if(isObject(d.stars))for(const [key,n] of Object.entries(d.stars)){
  const m=/^(\d+):(\d+)$/.exec(key)
  if(m&&+m[1]<WORLDS.length&&+m[2]<LEVELS_PER_WORLD)s.stars[key]=int(n,0,3,0)
 }
 if(Array.isArray(d.achievements))s.achievements=ACHIEVEMENTS.filter(a=>d.achievements.includes(a.id)).map(a=>a.id)
 // Always worked out from the achievements, so it can never be counted twice.
 s.bonusStars=ACHIEVEMENTS.reduce((n,a)=>n+(s.achievements.includes(a.id)?a.stars:0),0)
 if(isObject(d.bests))for(const m of MODES)s.bests[m]=int(d.bests[m],0,99999,0)
 s.mode=one<Mode>(d.mode,MODES,s.mode);s.world=int(d.world,0,WORLDS.length-1,0)
 if(isObject(d.stats))for(const k of Object.keys(s.stats) as (keyof Stats)[])s.stats[k]=int(d.stats[k],0,1e12,0)
 if(isObject(d.inventory))for(const i of VILLAGE){const n=int(d.inventory[i.id],0,99,0);if(n)s.inventory[i.id]=n}
 if(Array.isArray(d.village))for(const p of d.village.slice(0,80)){
  if(!isObject(p)||!findItem('decorations',p.item))continue
  s.village.push({uid:s.nextUid++,item:p.item,x:int(p.x,-2000,2000,0),y:int(p.y,-1000,1000,0),level:int(p.level,1,MAX_UPGRADE,1)})
 }
 if(isObject(d.audio)){for(const k of ['master','music','sfx','voice'] as const)s.audio[k]=unit(d.audio[k],s.audio[k])
  s.audio.muted=bool(d.audio.muted,false);s.audio.vibration=bool(d.audio.vibration,false)}
 if(isObject(d.parent)){s.parent={maxMode:one<Mode>(d.parent.maxMode,MODES,'hard'),sessionMinutes:one(d.parent.sessionMinutes,[0,15,30,45,60],0),autoDuck:bool(d.parent.autoDuck,true),kidsOnly:bool(d.parent.kidsOnly,false)}}
 s.effects=one(d.effects,['full','reduced'] as const,'full')
 return s
}
export type {Difficulty}
