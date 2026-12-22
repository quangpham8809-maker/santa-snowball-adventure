import {ACHIEVEMENTS,totalStars,type Achievement} from '../config/achievements.ts'
import {LEVELS_PER_WORLD,MODES,starsFor,type Mode} from '../config/difficulty.ts'
import {ITEMS,VILLAGE,MAX_UPGRADE,findItem,upgradePrice,type Category} from '../config/items.ts'
import {WORLDS} from '../config/worlds.ts'
import type {Round} from '../systems/Round.ts'
import {newSave,type EquipSlot,type Placed,type SaveData} from '../storage/schema.ts'
export type BuyResult='ok'|'owned'|'poor'|'unavailable'
export interface RoundResult{stars:number,newStars:number,flakes:number,best:boolean}
/** The only place that changes the player's progress. Every change is saved through onChange. */
export class Progress{
 data:SaveData
 private onChange:(d:SaveData)=>void
 constructor(data:SaveData=newSave(),onChange:(d:SaveData)=>void=()=>{}){this.data=data;this.onChange=onChange}
 changed(){this.onChange(this.data)}
 replace(d:SaveData){this.data=d;this.changed()}
 reset(){const {parent,audio,effects}=this.data;this.replace({...newSave(),parent,audio,effects})}
 // ---- stars and worlds
 get stars(){return totalStars(this.data)}
 get level(){return 1+Math.floor(Math.sqrt(this.data.stats.hits/8))}
 worldOpen(i:number){return this.stars>=WORLDS[i].stars}
 levelStars(world:number,level:number){return this.data.stars[world+':'+level]??0}
 levelOpen(world:number,level:number){return this.worldOpen(world)&&(level===0||this.levelStars(world,level-1)>0)}
 nextLevel(world:number){for(let l=0;l<LEVELS_PER_WORLD;l++)if(!this.levelStars(world,l))return l;return LEVELS_PER_WORLD-1}
 // ---- parent limits
 allowed(mode:Mode){const p=this.data.parent;return p.kidsOnly?mode==='kids':MODES.indexOf(mode)<=MODES.indexOf(p.maxMode)}
 bestAllowed(mode:Mode):Mode{return this.allowed(mode)?mode:[...MODES].reverse().find(m=>this.allowed(m))!}
 // ---- rounds
 private counted=new WeakSet<Round>()
 finishRound(r:Round,world:number,level:number):RoundResult|null{
  if(r.live||this.counted.has(r))return null
  this.counted.add(r)
  const d=this.data,s=d.stats,key=world+':'+level,stars=starsFor(r.cfg,r.score),before=d.stars[key]??0,best=r.score>d.bests[r.cfg.mode]
  d.flakes+=r.flakes;d.stars[key]=Math.max(before,stars);d.bests[r.cfg.mode]=Math.max(d.bests[r.cfg.mode],r.score)
  s.hits+=r.hits;s.throws+=r.hits+r.misses;s.rounds++;if(stars)s.wins++
  if(r.hits>=5&&!r.misses)s.perfects++
  s.dodges+=r.dodges;s.bestStreak=Math.max(s.bestStreak,r.bestStreak);s.presents+=r.powersUsed.length;s.rainbow+=r.powersUsed.filter(p=>p==='rainbow').length
  s.playedMs+=Math.round(r.t)
  this.changed()
  return {stars,newStars:Math.max(0,stars-before),flakes:r.flakes,best}
 }
 // ---- shop
 owns(cat:Category,id:string){return this.data.owned[cat].includes(id)}
 private pay(price:number){if(this.data.flakes<price)return false;this.data.flakes-=price;return true}
 buy(cat:Category,id:string):BuyResult{
  const item=findItem(cat,id)
  if(!item)return 'unavailable'
  if(cat==='decorations'){
   // Village things can be bought many times. Exclusive ones only come from achievements.
   if(item.exclusive||(this.data.inventory[id]??0)>=99)return 'unavailable'
   if(!this.pay(item.price))return 'poor'
   this.data.inventory[id]=(this.data.inventory[id]??0)+1;this.changed();return 'ok'
  }
  if(this.owns(cat,id))return 'owned'
  if(item.exclusive)return 'unavailable'
  if(!this.pay(item.price))return 'poor'
  this.data.owned[cat].push(id);this.changed();return 'ok'
 }
 equip(slot:EquipSlot,id:string){if(!this.owns(slot,id))return false;this.data.equipped[slot]=id;this.changed();return true}
 // ---- village
 private rect(item:string,x:number,y:number){const i=VILLAGE.find(v=>v.id===item)!;return {l:x-i.w/2,r:x+i.w/2,t:y-i.h,b:y}}
 canPlace(item:string,x:number,y:number,ignore=-1){
  if(!VILLAGE.some(v=>v.id===item))return false
  const a=this.rect(item,x,y)
  if(a.l<VILLAGE_AREA.l||a.r>VILLAGE_AREA.r||a.t<VILLAGE_AREA.t||a.b>VILLAGE_AREA.b)return false
  return this.data.village.every(p=>{if(p.uid===ignore)return true;const b=this.rect(p.item,p.x,p.y);return a.r<=b.l||a.l>=b.r||a.b<=b.t||a.t>=b.b})
 }
 place(item:string,x:number,y:number):Placed|null{
  x=Math.round(x);y=Math.round(y)
  if(!(this.data.inventory[item]>0)||this.data.village.length>=80||!this.canPlace(item,x,y))return null
  if(!--this.data.inventory[item])delete this.data.inventory[item]
  const p={uid:this.data.nextUid++,item,x,y,level:1};this.data.village.push(p);this.changed();return p
 }
 moveItem(uid:number,x:number,y:number){
  const p=this.data.village.find(v=>v.uid===uid);x=Math.round(x);y=Math.round(y)
  if(!p||!this.canPlace(p.item,x,y,uid))return false
  p.x=x;p.y=y;this.changed();return true
 }
 upgradeCost(uid:number){const p=this.data.village.find(v=>v.uid===uid),i=p&&VILLAGE.find(v=>v.id===p.item);return p&&i&&i.building&&p.level<MAX_UPGRADE?upgradePrice(i,p.level):null}
 upgrade(uid:number):BuyResult{
  const cost=this.upgradeCost(uid)
  if(cost===null)return 'unavailable'
  if(!this.pay(cost))return 'poor'
  this.data.village.find(v=>v.uid===uid)!.level++;this.changed();return 'ok'
 }
 /** Back to the inventory. Upgrades are paid back so nothing is ever lost. */
 removeItem(uid:number){
  const i=this.data.village.findIndex(v=>v.uid===uid)
  if(i<0)return false
  const [p]=this.data.village.splice(i,1),item=VILLAGE.find(v=>v.id===p.item)!
  for(let l=1;l<p.level;l++)this.data.flakes+=upgradePrice(item,l)
  this.data.inventory[p.item]=(this.data.inventory[p.item]??0)+1;this.changed();return true
 }
 // ---- achievements
 claimAchievements():Achievement[]{
  const d=this.data,won:Achievement[]=[]
  // Repeat because a reward (stars) can complete another achievement.
  for(let again=true;again;){
   again=false
   for(const a of ACHIEVEMENTS){
    if(d.achievements.includes(a.id)||a.value(d)<a.goal)continue
    d.achievements.push(a.id);d.flakes+=a.flakes;d.bonusStars+=a.stars;won.push(a);again=true
    if(a.item){
     if(a.item.cat==='decorations')d.inventory[a.item.id]=(d.inventory[a.item.id]??0)+1
     else if(!this.owns(a.item.cat,a.item.id))d.owned[a.item.cat].push(a.item.id)
    }
   }
  }
  if(won.length)this.changed()
  return won
 }
}
export const VILLAGE_AREA={l:-600,r:600,t:-70,b:255}
export const shopItems=(cat:Category)=>ITEMS[cat]
