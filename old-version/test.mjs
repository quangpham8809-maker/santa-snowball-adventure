import {LEVELS,Round,Wallet} from './rules.ts'
import assert from 'node:assert/strict'
const r=new Round(),w=new Wallet()
for(let n=0;n<3;n++){
 r.start(0);r.start(500);assert.equal(r.end,30000);assert.equal(r.lives,3);assert.equal(r.score,0)
 let prev=r.bank
 assert.equal(r.shoot(200,true),'hit');assert.notEqual(r.bank,prev);r.shoot(205,true);assert.equal(r.score,1)
 r.shoot(500,false);r.shoot(600,false);assert.equal(r.score,0);assert.equal(r.lives,3)
 for(let t of [1700,3200,4700])assert.equal(r.tick(t),'attack')
 assert(!r.live);assert.equal(r.lives,0);assert(!r.shoot(5000,true))
}
r.start(0)
for(let t=1500;t<30000;t+=1500){let b=r.bank;r.duck(t-200);assert.equal(r.tick(t),'safe');assert.notEqual(b,r.bank)}
assert.equal(r.tick(30000),'time');assert(!r.shoot(30000,true))
w.flakes=17;w.buy('hat',3);assert.equal(w.flakes,17);w.buy('hat',1);w.buy('hat',1);w.buy('coat',2);assert.equal(w.flakes,0)
const copy=Object.assign(new Wallet(),JSON.parse(JSON.stringify(w)));assert.equal(copy.hat,1);assert.equal(copy.coat,2)
console.log('PASS')

for(const [level,{hearts,stay,warn}] of Object.entries(LEVELS)){
 const g=new Round();g.start(0,level);assert.equal(g.lives,hearts)
 assert.equal(g.tick(stay-1),undefined);g.duck(stay-warn-1);assert(!g.ducked);g.duck(stay-warn);assert(g.ducked)
 assert.equal(g.tick(stay),'safe')
 for(let i=2;i<hearts+2;i++)assert.equal(g.tick(stay*i),'attack')
 assert(!g.live);assert.equal(g.lives,0)
}
const old=new Wallet();old.load({flakes:4,best:9,owned:['hat0','coat0'],hat:0,coat:0})
assert.deepEqual(old.bests,{easy:0,medium:9,hard:0});assert.equal(old.flakes,4)
old.record('hard',3);old.record('hard',2);const again=new Wallet();again.load(JSON.parse(JSON.stringify(old)));assert.deepEqual(again.bests,{easy:0,medium:9,hard:3})
console.log('PASS levels and saved best scores')
