import Phaser from 'phaser'
import {quality} from '../utils/view.ts'
/** A small friend that follows the player. It never reacts to touches, so it cannot get in the way. */
export class Pet extends Phaser.GameObjects.Container{
 private img:Phaser.GameObjects.Image
 private t=Math.random()*900;private hopT=1e9;private trick=2500;private trickT=1e9;private kind=0;private blink=1200
 private cheerLeft=0;private low=0;private vx=0
 ducking=false;side=-1
 private base:number
 pet:string
 constructor(scene:Phaser.Scene,x:number,y:number,scale:number,pet:string){
  super(scene,x,y);scene.add.existing(this);this.base=scale/quality.res;this.pet=pet
  this.img=scene.add.image(0,0,'pet_'+pet).setOrigin(.5,150/160);this.add(this.img)
 }
 setPet(pet:string){this.pet=pet;this.img.setTexture('pet_'+pet)}
 jump(){this.hopT=0}
 cheer(ms=1500){this.cheerLeft=ms}
 duck(ms=460){this.ducking=true;this.scene.time.delayedCall(ms,()=>{this.ducking=false})}
 /** Walks towards a point, with a little delay so that it looks natural. */
 follow(target:number,dt:number){const d=target-this.x,s=Math.abs(d)<6?0:Phaser.Math.Clamp(d*.006,-.62,.62);this.vx+=(s-this.vx)*Math.min(1,dt/90);this.x+=this.vx*dt}
 tick(dt:number){
  this.t+=dt;this.hopT+=dt;this.trickT+=dt;this.trick-=dt;this.blink-=dt;this.cheerLeft=Math.max(0,this.cheerLeft-dt)
  this.low+=((this.ducking?1:0)-this.low)*Math.min(1,dt/60)
  const moving=Math.abs(this.vx)>.04,cheer=this.cheerLeft>0
  if(this.trick<0&&!moving){this.trick=3500+Math.random()*4000;this.trickT=0;this.kind=Math.floor(Math.random()*4)}
  let y=0,rot=0,sx=1,sy=1+Math.sin(this.t/430)*.02
  if(moving){const s=Math.abs(Math.sin(this.t/85));y-=s*12;rot=Math.sin(this.t/85)*.12;sy=.96+s*.08}
  if(this.hopT<420){const u=this.hopT/420;y-=Math.sin(u*Math.PI)*48;sy*=1+Math.sin(u*Math.PI)*.1}
  if(cheer){const s=Math.abs(Math.sin(this.t/150));y-=s*36;rot=Math.sin(this.t/150)*.28}
  const u=this.trickT/900
  if(u<1&&!cheer){ // funny idle tricks: spin, wiggle, stretch, sneeze
   if(this.kind===0){rot=u*Math.PI*2;y-=Math.sin(u*Math.PI)*46}
   if(this.kind===1)rot=Math.sin(u*Math.PI*6)*.22
   if(this.kind===2){sy*=1+Math.sin(u*Math.PI)*.24;sx=1-Math.sin(u*Math.PI)*.14}
   if(this.kind===3){sy*=u<.6?1+u*.14:.8+(u-.6)*.5;sx=u<.6?1:1.12}
  }
  sy*=1-this.low*.38;sx*=1+this.low*.16
  // Spin around the middle of the body rather than the feet.
  const h=62*this.base*quality.res,spin=this.kind===0&&u<1&&!cheer
  this.img.setPosition(spin?Math.sin(rot)*h:0,y-(spin?h-Math.cos(rot)*h:0)).setRotation(rot).setScale(this.base*sx*(this.vx<-.04?-1:1),this.base*sy)
  if(this.blink<-130)this.blink=1500+Math.random()*3000
  this.img.setTexture('pet_'+this.pet+(cheer||this.hopT<420||(u<1&&this.kind<2)?'_happy':this.low>.5||this.blink<0?'_blink':''))
 }
}
