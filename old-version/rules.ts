export type Level='easy'|'medium'|'hard'
// stay: how long the elf is visible. warn: how long you have to duck. Both in milliseconds.
export const LEVELS:Record<Level,{name:string,hearts:number,stay:number,warn:number}>={
 easy:{name:'Easy',hearts:5,stay:2200,warn:850},
 medium:{name:'Medium',hearts:3,stay:1500,warn:550},
 hard:{name:'Hard',hearts:2,stay:1000,warn:380}
}
export class Round {
 level:Level='medium'
 score=0; lives=3; bank=0; until=0; end=0; live=false; ducked=false; ready=0
 start(t:number,level:Level='medium'){if(this.live)return;this.level=level;this.live=true;this.score=0;this.lives=LEVELS[level].hearts;this.end=t+30000;this.move(t)}
 move(t:number){this.bank=(this.bank+1+Math.floor(Math.random()*5))%6;this.until=t+LEVELS[this.level].stay;this.ready=t+150;this.ducked=false}
 tick(t:number){
 if(!this.live)return
 if(t>=this.end){this.live=false;return 'time'}
 if(t>=this.until){
 const safe=this.ducked
 if(!safe)this.lives--
 if(!this.lives)this.live=false
 else this.move(t)
 return safe?'safe':'attack'
 }}
 duck(t:number){if(this.live&&t>=this.until-LEVELS[this.level].warn&&t<this.until)this.ducked=true}
 shoot(t:number,hit:boolean){
 if(!this.live||t<this.ready||t>=this.end||t>=this.until)return
 if(hit){this.score++;this.move(t);return 'hit'}
 this.score=Math.max(0,this.score-1);return 'miss'
 }
}
export class Wallet{
 flakes=0;bests:Record<Level,number>={easy:0,medium:0,hard:0};owned=['hat0','coat0'];hat=0;coat=0
 level:Level='medium';muted=false
 load(saved:any){
 const {best,bests,...rest}=saved
 Object.assign(this,rest)
 // Saves from before the levels existed had a single best score, played at today's medium.
 Object.assign(this.bests,bests??{medium:best??0})
 if(!Object.hasOwn(LEVELS,this.level))this.level='medium'
 }
 record(level:Level,score:number){this.bests[level]=Math.max(this.bests[level],score)}
 buy(tab:'hat'|'coat',i:number){
 const key=tab+i,price=[0,5,12,25][i]
 if(!this.owned.includes(key)){
 if(this.flakes<price)return
 this.flakes-=price;this.owned.push(key)
 }
 this[tab]=i
 }
}
