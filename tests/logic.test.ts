import test from 'node:test'
import assert from 'node:assert/strict'
import {LEVELS,LEVELS_PER_WORLD,roundConfig,starsFor,type Mode} from '../src/config/difficulty.ts'
import {POWERS,powerPool} from '../src/config/powerups.ts'
import {ITEMS,VILLAGE,type Category} from '../src/config/items.ts'
import {WORLDS} from '../src/config/worlds.ts'
import {ACHIEVEMENTS} from '../src/config/achievements.ts'
import {BANKS,Round,type RoundEvent} from '../src/systems/Round.ts'
import {Progress} from '../src/managers/Progress.ts'
import {newSave,readSave} from '../src/storage/schema.ts'
import {BACKUP,LEGACY,MAIN,MemoryStorage,SaveStore,exportSave,importSave} from '../src/storage/SaveStore.ts'
const seeded=(s=1)=>()=>(s=s*16807%2147483647)/2147483647
const round=(mode:Mode='medium',world=0,level=0,auto=false)=>{const r=new Round({...roundConfig(mode,world,level,auto)},seeded());r.start();return r}
const aim=(r:Round)=>{const [x,y]=BANKS[r.bank];return [x+r.sway(),y-68] as const}
const run=(r:Round,ms:number,x=9999)=>{const e:RoundEvent[]=[];for(let i=0;i<ms;i+=16)e.push(...r.update(Math.min(16,ms-i),x));return e}
const count=(e:RoundEvent[],t:string)=>e.filter(v=>v.type===t).length
const finished=(mode:Mode,hits:number)=>{const r=round(mode);r.score=hits;r.hits=hits;r.flakes=hits;r.cfg.duration=r.t;r.update(16);assert(!r.live);return r}

test('scoring: hits give points, misses cost one but never go below zero',()=>{
 const r=round();r.update(160);let b=r.bank
 assert.equal(r.shoot(...aim(r))?.kind,'hit');assert.notEqual(r.bank,b);assert.equal(r.score,1);assert.equal(r.flakes,1)
 r.update(300);assert.equal(r.shoot(0,-350)?.points,-1);r.update(300);assert.equal(r.shoot(0,-350)?.points,0);assert.equal(r.score,0);assert.equal(r.lives,3)
})
test('one opponent gives at most one hit, and throws have a cooldown',()=>{
 const r=round();r.update(160);r.shoot(...aim(r));assert.equal(r.shoot(...aim(r)),null);assert.equal(r.score,1)
})
test('timer ends the round after 30 seconds',()=>{
 const r=round();let e:RoundEvent[]=[]
 while(r.live){if(r.warning)r.duck();e.push(...r.update(16))}
 assert.equal(count(e,'time'),1);assert(Math.abs(r.t-30000)<20);assert.equal(r.shoot(0,0),null);assert.equal(r.lives,3)
})
test('restart and several rounds in a row start clean',()=>{
 const r=new Round(roundConfig('hard',0,0),seeded())
 for(let i=0;i<4;i++){r.start();assert.deepEqual([r.score,r.lives,r.flakes,r.t],[0,2,0,0]);r.start();r.activate('double');r.update(160);r.shoot(...aim(r));while(r.live)r.update(100);assert.deepEqual(r.effects,{});r.start();assert.equal(r.present,null);while(r.live)r.update(100)}
})
test('difficulty: the original numbers are unchanged on the first level',()=>{
 for(const m of ['easy','medium','hard'] as const){
  const c=roundConfig(m,0,0);assert.deepEqual([c.hearts,c.stay,c.warn],[LEVELS[m].hearts,LEVELS[m].stay,LEVELS[m].warn])
  const r=round(m);const e=run(r,LEVELS[m].stay*LEVELS[m].hearts+200);assert.equal(count(e,'hurt'),LEVELS[m].hearts);assert.equal(count(e,'knockout'),1);assert(!r.live)
 }
})
test('later levels are harder but always playable',()=>{
 for(const m of ['easy','medium','hard'] as const)for(let w=0;w<WORLDS.length;w++)for(let l=1;l<LEVELS_PER_WORLD;l++){
  const a=roundConfig(m,w,l-1),b=roundConfig(m,w,l);assert(b.stay<=a.stay&&b.stay>=650&&b.warn>=300&&b.warn<b.stay)}
})
test('ducking works only in the warning window',()=>{
 const r=round();r.update(100);r.duck();assert(!r.ducked);run(r,900);assert(r.warning);r.duck();assert(r.ducked)
 const e=run(r,600);assert.equal(count(e,'safe'),1);assert.equal(r.lives,3);assert.equal(r.dodges,1)
})
test('Kids Mode follows its rules',()=>{
 for(let w=0;w<8;w++)for(let l=0;l<12;l++){const c=roundConfig('kids',w,l);assert(c.stay>=3000&&c.stay<=4000);assert.equal(c.duration,60000);assert.equal(c.hitScale,1.4);assert.equal(c.flakesPerHit,2);assert.equal(starsFor(c,0),1)}
 const r=round('kids');let e:RoundEvent[]=[];while(r.live){r.shoot(0,-350);e.push(...r.update(16,9999))}
 assert.equal(count(e,'knockout'),0);assert(count(e,'hurt')>5);assert.equal(r.score,0);assert.equal(r.lives,Infinity)
 const a=round('kids',0,0,true);e=[];while(a.live)e.push(...a.update(16,9999));assert.equal(count(e,'hurt'),0);assert(count(e,'autoduck')>5)
 const wide=round('kids');wide.update(160);const [x,y]=aim(wide);assert.equal(wide.shoot(x+115,y)?.kind,'hit')
 const narrow=round('easy');narrow.update(160);const [p,q]=aim(narrow);assert.equal(narrow.shoot(p+115,q)?.kind,'miss')
 assert(!powerPool(true).includes('life'))
})
test('pausing freezes every timer',()=>{
 const r=round();r.activate('shield');run(r,500);const left=r.left,shield=r.remaining('shield');r.update(0);assert.equal(r.left,left);assert.equal(r.remaining('shield'),shield)
})
test('each power-up does its job',()=>{
 let r=round();r.activate('shield');let e=run(r,1520);assert.equal(count(e,'blocked'),1);assert.equal(r.lives,3);assert(r.remaining('shield')<=3500);run(r,3500);assert(!r.has('shield'))
 r=round();run(r,1520);assert.equal(r.lives,2);r.activate('life');r.activate('life');assert.equal(r.lives,3)
 r=round();r.update(160);r.activate('freeze');const bank=r.bank;run(r,2900);assert.equal(r.bank,bank);assert.equal(r.lives,3)
 r=round();r.activate('double');r.activate('rainbow');r.update(160);assert.equal(r.shoot(...aim(r))?.points,4)
 r=round();r.activate('giant');r.update(160);let [x,y]=aim(r);assert.equal(r.shoot(x+130,y)?.kind,'hit')
 r=round();r.activate('triple');r.update(160);[x,y]=aim(r);assert.equal(r.shoot(x+120,y)?.kind,'hit')
 r=round();assert.equal(r.activate('golden'),5);assert.equal(r.flakes,5)
 r=round();r.activate('rapid');r.update(160);r.shoot(0,-350);r.update(80);assert(r.shoot(0,-350))
 r=round('kids');r.activate('magnet');r.pickups=[{id:9,x:-300,y:-200,until:9e9}];e=run(r,1500,300);assert.equal(count(e,'collect'),1);assert.equal(r.flakes,2);assert.equal(r.pickups.length,0)
 for(const p of Object.values(POWERS))assert(p.time<=10000)
})
test('a present appears, is opened once, and never covers an opponent',()=>{
 const r=round('kids',0,0,true);while(!r.present)r.update(16,9999)
 const {x,y,power}=r.present;for(const [bx] of BANKS)assert(Math.abs(bx-x)>=180)
 const s=r.shoot(x,y);assert.equal(s?.kind,'present');assert.equal(s?.power,power);assert.equal(r.present,null);assert.deepEqual(r.powersUsed,[power])
})
test('walking into a falling snowflake collects it once',()=>{
 const r=round('kids',0,0,true);r.pickups=[{id:5,x:100,y:150,until:9e9}];const e=run(r,800,100);assert.equal(count(e,'collect'),1);assert.equal(r.flakes,2)
})
test('a finished round is only rewarded once',()=>{
 const p=new Progress(),r=finished('medium',12);assert.equal(p.finishRound(r,0,0)?.stars,2);assert.equal(p.finishRound(r,0,0),null)
 assert.equal(p.data.flakes,12);assert.equal(p.stars,2);assert.equal(p.finishRound(round(),0,0),null)
 assert.equal(p.finishRound(finished('medium',7),0,0)?.newStars,0);assert.equal(p.stars,2)
})
test('shop: characters, pets and items cannot be bought twice or on credit',()=>{
 const p=new Progress();assert.equal(p.buy('characters','snowman'),'poor');assert.equal(p.data.flakes,0)
 p.data.flakes=26;assert.equal(p.buy('characters','snowman'),'ok');assert.equal(p.buy('characters','snowman'),'owned');assert.equal(p.data.flakes,16)
 assert.equal(p.buy('pets','babypenguin'),'ok');assert.equal(p.buy('pets','babypenguin'),'owned');assert.equal(p.buy('pets','puppy'),'poor');assert.equal(p.data.flakes,1)
 assert(p.equip('characters','snowman'));assert(!p.equip('characters','dragon'));assert(p.equip('characters','santa'));assert.equal(p.buy('hats','partyhat'),'unavailable');assert.equal(p.buy('hats','nope'),'unavailable')
})
test('prices: requested character prices, unique ids, first items cheap',()=>{
 assert.deepEqual(ITEMS.characters.map(i=>i.price),[0,10,20,30,40,50,60,100])
 for(const c of Object.keys(ITEMS) as Category[]){assert.equal(new Set(ITEMS[c].map(i=>i.id)).size,ITEMS[c].length);assert(ITEMS[c].filter(i=>i.price&&i.price<=20).length>=2)}
 assert.deepEqual(WORLDS.map(w=>w.stars),[0,20,40,60,80,100,150,200])
})
test('every world can be reached, and spending never removes stars',()=>{
 const bonus=ACHIEVEMENTS.reduce((n,a)=>n+a.stars,0)
 WORLDS.forEach((w,i)=>assert(w.stars<=i*LEVELS_PER_WORLD*3*.85,w.name));assert(bonus>20)
 const p=new Progress();p.data.stars={'0:0':3};p.data.flakes=50;p.buy('characters','reindeer');assert.equal(p.stars,3)
})
test('parent limits',()=>{
 const p=new Progress();p.data.parent.maxMode='easy';assert(p.allowed('kids')&&p.allowed('easy')&&!p.allowed('hard'));assert.equal(p.bestAllowed('hard'),'easy');p.data.parent.kidsOnly=true;assert.equal(p.bestAllowed('easy'),'kids')
})
test('achievements reward once, also through a save and load',()=>{
 const p=new Progress();p.data.stats.hits=60;p.data.stats.throws=60;const won=p.claimAchievements();assert.deepEqual(won.map(a=>a.id),['firstball','hit10','hit50']);const f=p.data.flakes,s=p.stars
 assert.equal(p.claimAchievements().length,0);const q=new Progress(readSave(JSON.parse(exportSave(p.data))));assert.equal(q.claimAchievements().length,0);assert.equal(q.data.flakes,f);assert.equal(q.stars,s)
 p.data.stats.hits=500;p.claimAchievements();assert.equal(p.data.inventory.goldstar,1)
})
test('village: no overlap, free moving, upgrades, removal returns the item',()=>{
 const p=new Progress();p.data.flakes=200;assert.equal(p.place('santahouse',0,100),null)
 p.buy('decorations','santahouse');p.buy('decorations','xmastree');p.buy('decorations','xmastree');assert.equal(p.data.inventory.xmastree,2)
 const h=p.place('santahouse',0,100)!;assert(h);assert.equal(p.place('xmastree',20,90),null);assert.equal(p.place('xmastree',5000,100),null);const t=p.place('xmastree',200,100)!
 const flakes=p.data.flakes;assert(p.moveItem(t.uid,250,120));assert(!p.moveItem(t.uid,0,100));assert.equal(p.data.flakes,flakes)
 assert.equal(p.upgradeCost(t.uid),null);assert.equal(p.upgrade(h.uid),'ok');assert.equal(p.upgrade(h.uid),'ok');assert.equal(p.upgrade(h.uid),'unavailable')
 assert(p.removeItem(h.uid));assert.equal(p.data.flakes,flakes);assert.equal(p.data.inventory.santahouse,1);assert(!p.removeItem(h.uid))
 assert.equal(VILLAGE.filter(v=>v.building).length,9)
})
test('save and restore, with the previous save kept',async()=>{
 const kv=new MemoryStorage(),s=new SaveStore(kv);await s.load();const p=new Progress(newSave(),d=>void s.save(d))
 p.data.flakes=40;p.buy('characters','penguin');await s.save(p.data);p.equip('characters','penguin');await s.save(p.data)
 const l=await new SaveStore(kv).load();assert.equal(l.source,'main');assert.equal(l.data.equipped.characters,'penguin');assert.equal(l.data.flakes,20);assert(kv.data.has(BACKUP))
})
test('a damaged save falls back to the previous one, then to a new game',async()=>{
 const kv=new MemoryStorage(),s=new SaveStore(kv);await s.load();const d=newSave();d.flakes=7;await s.save(d);d.flakes=9;await s.save(d)
 kv.data.set(MAIN,'{"version":2,"fla');let l=await new SaveStore(kv).load();assert.equal(l.source,'previous');assert.equal(l.data.flakes,7)
 kv.data.set(BACKUP,'null');l=await new SaveStore(kv).load();assert.equal(l.source,'new')
 const bad=new SaveStore({get:async()=>{throw 1},set:async()=>{throw 1}});await bad.load();await bad.save(d);assert(!bad.working)
})
test('the old Elf Snowball Fight save is migrated',async()=>{
 const kv=new MemoryStorage();kv.data.set(LEGACY,JSON.stringify({flakes:33,bests:{easy:4,medium:9,hard:2},owned:['hat0','coat0','hat3','coat1'],hat:3,coat:1,level:'hard',muted:true}))
 const {data,source}=await new SaveStore(kv).load();assert.equal(source,'legacy');assert.equal(data.flakes,33);assert.deepEqual(data.bests,{kids:0,easy:4,medium:9,hard:2})
 assert.equal(data.equipped.hats,'crown');assert.equal(data.equipped.outfits,'candycoat');assert(!data.owned.hats.includes('plum'));assert.equal(data.mode,'hard');assert(data.audio.muted)
 assert.equal(readSave({flakes:3,best:8,owned:[]}).bests.medium,8);assert(kv.data.has(LEGACY))
})
test('save validation repairs bad values and rejects other files',()=>{
 const d=readSave({version:2,flakes:-50,owned:{characters:['santa','hacker',4]},equipped:{characters:'dragon'},stars:{'0:0':99,'9:9':3,x:1},bonusStars:500,audio:{master:7,music:'x'},village:[{item:'xmastree',x:1,y:2},{item:'bad'},null],inventory:{xmastree:-3}})
 assert.equal(d.flakes,0);assert.deepEqual(d.owned.characters,['santa']);assert.equal(d.equipped.characters,'santa');assert.deepEqual(d.stars,{'0:0':3});assert.equal(d.bonusStars,0);assert.equal(d.audio.master,1);assert.equal(d.audio.music,.45);assert.equal(d.village.length,1);assert.deepEqual(d.inventory,{})
 for(const t of ['','{}','[]','42','{"version":99}','null'])assert.throws(()=>importSave(t))
 const full=newSave();full.flakes=5;assert.deepEqual(importSave(exportSave(full)),full)
})
test('reset keeps parent and sound settings',()=>{
 const p=new Progress();p.data.flakes=5;p.data.parent.maxMode='easy';p.data.audio.music=.1;p.reset();assert.equal(p.data.flakes,0);assert.equal(p.data.parent.maxMode,'easy');assert.equal(p.data.audio.music,.1)
})
