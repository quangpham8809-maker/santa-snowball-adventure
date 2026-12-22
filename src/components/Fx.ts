import Phaser from 'phaser'
import {pick,quality} from '../utils/view.ts'
export const PARTY=[0xff5d73,0xffd23a,0x5fe08a,0x4fb4ff,0xb98bff,0xff8ad0]
/** Particle effects. One emitter per picture is reused for the whole scene instead of making new objects. */
export class Fx{
 private scene:Phaser.Scene;private pool=new Map<string,Phaser.GameObjects.Particles.ParticleEmitter>()
 private colors:number[]=PARTY;private depth:number
 constructor(scene:Phaser.Scene,depth=800){this.scene=scene;this.depth=depth}
 private emitter(tex:string,kind:'burst'|'trail'|'confetti'){
  const key=tex+kind;let e=this.pool.get(key)
  if(!e){
   const k=1/quality.res,tint={onEmit:()=>pick(this.colors)}
   const cfg:Phaser.Types.GameObjects.Particles.ParticleEmitterConfig=kind==='burst'?{lifespan:{min:350,max:800},speed:{min:90,max:330},scale:{start:.95*k,end:0},rotate:{start:0,end:200},gravityY:260,tint}
    :kind==='trail'?{lifespan:380,speed:{min:5,max:45},scale:{start:.7*k,end:0},alpha:{start:.9,end:0},rotate:{min:0,max:360},tint}
    :{lifespan:{min:1700,max:2900},speedY:{min:-520,max:-130},speedX:{min:-260,max:260},gravityY:430,scale:{min:.45*k,max:.95*k},rotate:{start:0,end:700},alpha:{start:1,end:.2},tint}
   e=this.scene.add.particles(0,0,tex,{...cfg,emitting:false}).setDepth(this.depth);this.pool.set(key,e)
  }
  return e
 }
 private n(n:number){return quality.reduced?Math.ceil(n*.35):n}
 burst(x:number,y:number,tex:string,colors:number[],count=12){this.colors=colors;this.emitter(tex,'burst').emitParticleAt(x,y,this.n(count))}
 trail(x:number,y:number,tex:string,colors:number[]){if(quality.reduced&&Math.random()<.6)return;this.colors=colors;this.emitter(tex,'trail').emitParticleAt(x,y,1)}
 confetti(width:number,y:number,count=70){this.colors=PARTY;const c=this.n(count)
  for(let i=0;i<c;i++)this.emitter(i%4?'p_paper':'p_star','confetti').emitParticleAt((Math.random()-.5)*width,y,1)}
}
/** Slowly falling snow, or the matching particles of another world. */
export function weather(scene:Phaser.Scene,view:{l:number,r:number,t:number,b:number},fx:string,front=false,depth=1){
 const tex={snow:'p_dot',candy:'p_star',leaf:'p_leaf',bubble:'p_bubble',gear:'p_dot',ember:'p_dot',star:'p_spark'}[fx]??'p_dot',colors={snow:[0xffffff],candy:[0xff8fc0,0xffe27a,0x9fe0ff,0xffffff],leaf:[0xffffff,0xcff5e4,0xffffff],bubble:[0xffffff,0xd8f6ff],gear:[0xfff0c8,0xffffff],ember:[0xffd36b,0xff9f6a,0xffffff],star:[0xffffff,0xffe27a,0xd8b8ff]}[fx]??[0xffffff]
 const up=fx==='ember'||fx==='bubble',k=1/quality.res,h=view.b-view.t,big=front?1.5:1
 return scene.add.particles(0,0,tex,{x:{min:view.l-60,max:view.r+60},y:up?view.b+20:view.t-20,lifespan:front?7500:12000,speedY:up?{min:-h/9,max:-h/14}:{min:h/12*big,max:h/8*big},speedX:{min:-24,max:24},scale:{min:.14*k*big,max:.42*k*big},alpha:{start:.9,end:.35},rotate:{min:0,max:360},frequency:(front?420:130)*(quality.reduced?4:1),tint:colors,advance:9000,maxAliveParticles:quality.reduced?25:110}).setDepth(depth)
}
