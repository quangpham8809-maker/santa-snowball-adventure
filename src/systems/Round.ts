import type {RoundConfig} from '../config/difficulty.ts'
import {POWERS,powerPool,type Power} from '../config/powerups.ts'
export type RoundEvent={type:'attack'|'blocked'|'safe'|'hurt'|'move'|'warn'|'autoduck'|'time'|'knockout'|'present'|'presentGone'|'pickup'}
 |{type:'power',power:Power}|{type:'powerEnd',power:Power}|{type:'collect',id:number,amount:number}
export interface Present{id:number,power:Power,x:number,y:number,born:number,until:number}
export interface Pickup{id:number,x:number,y:number,until:number}
export interface Shot{kind:'hit'|'miss'|'present'|'pickup',points:number,flakes:number,bank:number,power?:Power}
// Positions are measured from the centre of the screen.
export const BANKS:[number,number][]=[[-360,-51],[0,-31],[360,-51],[-360,113],[0,133],[360,113]]
export const PLAYER_Y=335,PLAYER_LIMIT=400,GROUND_Y=322
const COOLDOWN=200,RAPID_COOLDOWN=70

/** One round of the game with no graphics or sound. All timers use this.t, so not calling update() pauses everything. */
export class Round{
 readonly cfg:RoundConfig
 private rng:()=>number
 t=0;live=false;score=0;lives=0;flakes=0
 hits=0;misses=0;streak=0;bestStreak=0;dodges=0;powersUsed:Power[]=[]
 bank=0;until=0;ready=0;ducked=false;private warned=false
 effects:Partial<Record<Power,number>>={}
 present:Present|null=null;pickups:Pickup[]=[]
 private nextPresent=0;private nextPickup=0;private ids=1;private lastThrow=-1e9
 constructor(cfg:RoundConfig,rng:()=>number=Math.random){this.cfg=cfg;this.rng=rng}
 start(){
  if(this.live)return
  this.t=0;this.live=true;this.score=0;this.lives=this.cfg.hearts;this.flakes=0
  this.hits=this.misses=this.streak=this.bestStreak=this.dodges=0;this.powersUsed=[]
  this.effects={};this.present=null;this.pickups=[];this.lastThrow=-1e9
  this.nextPresent=this.cfg.presentEvery*(.5+this.rng()*.3);this.nextPickup=3500
  this.move()
 }
 get left(){return Math.max(0,this.cfg.duration-this.t)}
 get warning(){return this.live&&this.until-this.t<=this.cfg.warn}
 has(p:Power){return (this.effects[p]??-1)>this.t}
 remaining(p:Power){return Math.max(0,(this.effects[p]??0)-this.t)}
 /** Sideways sway of the current opponent. Frozen opponents hold still. */
 sway(){return this.cfg.weave*Math.sin((this.until-this.t)/420)}
 private move(){
  this.bank=(this.bank+1+Math.floor(this.rng()*5))%6
  this.until=this.t+this.cfg.stay;this.ready=this.t+150;this.ducked=false;this.warned=false
 }
 update(dt:number,playerX=0):RoundEvent[]{
  const out:RoundEvent[]=[]
  // Small steps keep a slow frame from skipping a dodge window.
  while(this.live&&dt>0){const s=Math.min(16,dt);dt-=s;this.step(s,playerX,out)}
  return out
 }
 private step(dt:number,playerX:number,out:RoundEvent[]){
  const wasFrozen=this.has('freeze')
  this.t+=dt
  if(wasFrozen){this.until+=dt;this.ready=Math.min(this.ready,this.t)}
  for(const p of Object.keys(this.effects) as Power[])if(!this.has(p)){delete this.effects[p];out.push({type:'powerEnd',power:p})}
  if(this.t>=this.cfg.duration){this.live=false;this.effects={};out.push({type:'time'});return}
  this.presents(out);this.pickupsStep(dt,playerX,out)
  if(this.warning&&!this.warned){
   this.warned=true;out.push({type:'warn'})
  }
  if(this.warning&&this.cfg.autoDuck&&!this.ducked&&this.until-this.t<250){this.ducked=true;out.push({type:'autoduck'})}
  if(this.t>=this.until){
   if(this.ducked){this.dodges++;out.push({type:'safe'})}
   else{
    out.push({type:'attack'})
    if(this.has('shield'))out.push({type:'blocked'})
    else{this.lives--;this.streak=0;out.push({type:'hurt'})}
   }
   if(this.lives<=0){this.live=false;this.effects={};out.push({type:'knockout'});return}
   this.move();out.push({type:'move'})
  }
 }
 private presents(out:RoundEvent[]){
  if(this.present&&this.t>=this.present.until){this.present=null;out.push({type:'presentGone'})}
  if(!this.present&&this.t>=this.nextPresent&&this.left>4000){
   const pool=powerPool(this.cfg.mode==='kids').filter(p=>p!=='life'||this.lives<this.cfg.hearts)
   // Presents float between the snowbank columns so that they never cover an opponent.
   this.present={id:this.ids++,power:pool[Math.floor(this.rng()*pool.length)],x:this.rng()<.5?-180:180,y:-95+this.rng()*70,born:this.t,until:this.t+(this.cfg.mode==='kids'?7000:4500)}
   this.nextPresent=this.t+this.cfg.presentEvery*(.8+this.rng()*.5)
   out.push({type:'present'})
  }
 }
 private pickupsStep(dt:number,playerX:number,out:RoundEvent[]){
  if(this.t>=this.nextPickup&&this.left>3000){
   this.nextPickup=this.t+4500+this.rng()*2500
   this.pickups.push({id:this.ids++,x:Math.round((this.rng()*2-1)*340),y:-300,until:this.t+9000});out.push({type:'pickup'})
  }
  const magnet=this.has('magnet')
  this.pickups=this.pickups.filter(p=>{
   if(magnet){const dx=playerX-p.x,dy=GROUND_Y-60-p.y,d=Math.hypot(dx,dy)||1,s=Math.min(d,dt*.9);p.x+=dx/d*s;p.y+=dy/d*s}
   else p.y=Math.min(GROUND_Y-20,p.y+dt*.13)
   if(Math.abs(p.x-playerX)<62&&p.y>GROUND_Y-165){out.push({type:'collect',id:p.id,amount:this.take()});return false}
   return this.t<p.until
  })
 }
 private take(){const n=this.cfg.flakesPerHit;this.flakes+=n;return n}
 duck(){if(!this.live)return false;if(this.warning)this.ducked=true;return true}
 private inBank(x:number,y:number){
  const [bx,by]=BANKS[this.bank],s=this.cfg.hitScale*(this.has('giant')?1.6:1),cy=by-68
  return Math.abs(x-bx-this.sway())<85*s&&Math.abs(y-cy)<85*s
 }
 shoot(x:number,y:number):Shot|null{
  if(!this.live||this.t-this.lastThrow<(this.has('rapid')?RAPID_COOLDOWN:COOLDOWN))return null
  const base={points:0,flakes:0,bank:this.bank}
  const aims=this.has('triple')?[x,x-120,x+120]:[x]
  const p=this.present
  if(p&&aims.some(a=>Math.abs(a-p.x)<62*this.cfg.hitScale)&&Math.abs(y-p.y)<62*this.cfg.hitScale){
   this.lastThrow=this.t;this.present=null;return {...base,kind:'present',power:p.power,flakes:this.activate(p.power)}
  }
  const flake=this.pickups.find(f=>Math.abs(f.x-x)<48&&Math.abs(f.y-y)<48)
  if(flake){this.lastThrow=this.t;this.pickups=this.pickups.filter(f=>f!==flake);return {...base,kind:'pickup',flakes:this.take()}}
  if(this.t<this.ready)return null // the next opponent is still climbing up
  this.lastThrow=this.t
  if(aims.some(a=>this.inBank(a,y))){
   const double=this.has('double')?2:1,points=(1+(this.has('rainbow')?1:0))*double,flakes=this.cfg.flakesPerHit
   this.score+=points;this.flakes+=flakes;this.hits++;this.streak++;this.bestStreak=Math.max(this.bestStreak,this.streak)
   this.move();return {kind:'hit',points,flakes,bank:base.bank}
  }
  this.misses++;this.streak=0
  const lost=Math.min(this.score,this.cfg.missPenalty);this.score-=lost
  return {...base,kind:'miss',points:0-lost}
 }
 /** Turns on a power-up. Returns snowflakes given straight away. */
 activate(p:Power){
  this.powersUsed.push(p)
  if(p==='life'){this.lives=Math.min(this.cfg.hearts,this.lives+1);return 0}
  if(p==='golden'){this.flakes+=5;return 5}
  this.effects[p]=this.t+POWERS[p].time
  return 0
 }
}
