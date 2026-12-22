import Phaser from 'phaser'
import {quality,clamp} from '../utils/view.ts'
export interface Look{character:string,hat:string,outfit:string}
/** How each character moves, and the particles that belong to it. */
export const STYLE:Record<string,{waddle:number,hop:number,hover:number,stiff:boolean,fx:string,colors:number[]}>={
 santa:{waddle:.06,hop:5,hover:0,stiff:false,fx:'p_star',colors:[0xffd84a,0xff6b78,0xffffff]},
 snowman:{waddle:.03,hop:13,hover:0,stiff:false,fx:'p_flake',colors:[0xffffff,0xbfe4ff]},
 penguin:{waddle:.2,hop:3,hover:0,stiff:false,fx:'p_bubble',colors:[0x9fe4ff,0xffffff]},
 reindeer:{waddle:.05,hop:11,hover:0,stiff:false,fx:'p_spark',colors:[0xff5468,0xffd84a]},
 bear:{waddle:.1,hop:4,hover:0,stiff:false,fx:'p_heart',colors:[0xff8fb4,0xffc2d6]},
 robot:{waddle:.04,hop:2,hover:0,stiff:true,fx:'p_gear',colors:[0xffd84a,0x5cf0d8,0xc4cede]},
 dino:{waddle:.12,hop:7,hover:0,stiff:false,fx:'p_leaf',colors:[0x7be07b,0xffb03b]},
 dragon:{waddle:.05,hop:3,hover:12,stiff:false,fx:'p_flake',colors:[0x8fd8ff,0xd8b8ff,0xffffff]}}
const HAT_DROP:Record<string,number>={astrohat:43,bunny:-6,treehat:-2}
/** A character built from separate parts (head, body, arms, legs...) that are moved by code. Feet are at (0,0). */
export class Rig extends Phaser.GameObjects.Container{
 private parts:Record<'back'|'cape'|'legL'|'legR'|'torso'|'armL'|'armR'|'head'|'hat'|'ball'|'splat',Phaser.GameObjects.Image>
 private body2:Phaser.GameObjects.Container
 look:Look={character:'santa',hat:'none',outfit:'none'}
 private t=Math.random()*1000;private walk=0;private face='';private blinkAt=1500
 private throwT=1e9;private hurtT=1e9;private duckT=1e9;private low=0;private cheerLeft=0
 aim=1;ducking=false;speed=0
 constructor(scene:Phaser.Scene,x:number,y:number,scale:number,look:Look){
  super(scene,x,y);scene.add.existing(this)
  const k=1/quality.res,im=(ox:number,oy:number,w:number,h:number)=>scene.add.image(0,0,'p_dot').setOrigin(ox/w,oy/h).setScale(k)
  const p=this.parts={back:im(120,120,240,220),cape:im(120,120,240,220),legL:im(30,8,66,64),legR:im(30,8,66,64),torso:im(70,124,140,130),armL:im(30,12,60,94),armR:im(30,12,60,94),head:im(100,165,200,200),hat:im(100,130,200,200),ball:im(50,50,100,100),splat:im(20,20,40,40)}
  this.body2=scene.add.container(0,0,[p.cape,p.back,p.armL,p.torso,p.head,p.hat,p.splat,p.ball,p.armR])
  this.add([p.legL,p.legR,this.body2]);this.setScale(scale)
  p.ball.setTexture('ball_classic').setVisible(false);p.splat.setTexture('p_circle').setVisible(false)
  this.setLook(look)
 }
 setLook(look:Look){
  this.look={...look};const p=this.parts,suit=look.outfit==='none'?look.character:look.outfit,tex=(k:string)=>this.scene.textures.exists(k)
  p.torso.setTexture('torso_'+suit);p.armL.setTexture('arm_'+suit);p.armR.setTexture('arm_'+suit);p.legL.setTexture('leg_'+suit);p.legR.setTexture('leg_'+suit)
  // Capes and costume tails go behind the character's own wings or tail.
  const own='back_'+look.character,extra='back_'+look.outfit
  p.back.setVisible(tex(own)&&!(look.outfit==='dinosuit'&&look.character==='dino'));if(tex(own))p.back.setTexture(own)
  p.cape.setVisible(tex(extra));if(tex(extra))p.cape.setTexture(extra)
  // Santa always has his own hat unless another one is chosen.
  const hat=look.hat==='none'?(look.character==='santa'?'santahat':''):look.hat
  p.hat.setVisible(!!hat);if(hat)p.hat.setTexture('hat_'+hat)
  this.face='';this.setFace('');return this
 }
 private setFace(f:string){if(f===this.face&&f!=='')return;this.face=f||'idle';this.parts.head.setTexture('head_'+this.look.character+(f&&f!=='idle'?'_'+f:''))}
 throwBall(dir:number,ball='classic'){this.aim=dir<0?-1:1;this.throwT=0;this.parts.ball.setTexture('ball_'+ball)}
 duck(ms=460){this.duckT=0;this.ducking=true;this.scene.time.delayedCall(ms,()=>{this.ducking=false})}
 hurt(){this.hurtT=0}
 cheer(ms=1500){this.cheerLeft=ms}
 get celebrating(){return this.cheerLeft>0}
 tick(dt:number){
  this.t+=dt;this.throwT+=dt;this.hurtT+=dt;this.duckT+=dt;this.cheerLeft=Math.max(0,this.cheerLeft-dt)
  const p=this.parts,st=STYLE[this.look.character]??STYLE.santa,k=1/quality.res,t=this.t
  const moving=Math.abs(this.speed)>.02;this.walk+=Math.abs(this.speed)*dt*.022
  this.low+=((this.ducking?1:0)-this.low)*Math.min(1,dt/55)
  let phase=Math.sin(this.walk);if(st.stiff)phase=Math.round(phase*2)/2
  const cheer=this.cheerLeft>0,dance=t/170,hurt=this.hurtT<900
  const breathe=Math.sin(t/520),low=this.low
  const jump=cheer?Math.abs(Math.sin(dance))*30:0,hover=st.hover?st.hover+Math.sin(t/330)*st.hover*.5:0
  const bob=moving?Math.abs(phase)*st.hop:0
  this.body2.y=low*34-bob-jump-hover
  this.body2.rotation=(moving?phase*st.waddle:0)+(cheer?Math.sin(dance)*.13:Math.sin(t/900)*.012)+(hurt?Math.sin(this.hurtT/45)*.12*(1-this.hurtT/900):0)+clamp(this.speed*.09,-.08,.08)
  this.body2.setScale(1+low*.1-breathe*.006,1-low*.24+breathe*.012)
  const leg=moving?phase*.62:0
  p.legL.setPosition(-23,-49-jump-hover-(moving?Math.max(0,phase)*7:0)).setScale(-k,k*(1-low*.4)).setRotation(leg+(cheer?Math.sin(dance)*.3:0));p.legR.setPosition(23,-49-jump-hover-(moving?Math.max(0,-phase)*7:0)).setScale(k,k*(1-low*.4)).setRotation(-leg*.9+(cheer?Math.sin(dance)*.3:0))
  if(low>.05){p.legL.y+=20*low*.6;p.legR.y+=20*low*.6}
  p.torso.setPosition(0,-36)
  p.back.setPosition(0,-88).setRotation(Math.sin(t/300)*.04+(st.hover?Math.sin(t/120)*.05:0));p.cape.setPosition(0,-88).setScale(k*(1+Math.sin(t/260)*.03+Math.abs(this.speed)*.1),k)
  const headY=-138+Math.sin(t/520+.6)*1.6
  const headRot=(hurt?Math.sin(this.hurtT/70)*.22*(1-this.hurtT/900):Math.sin(t/760)*.03)+(cheer?Math.sin(dance+.6)*.12:0)
  p.head.setPosition(0,headY).setRotation(headRot)
  const lift=87-(HAT_DROP[this.look.hat]??0)
  p.hat.setPosition(Math.sin(headRot)*lift,headY-Math.cos(headRot)*lift).setRotation(headRot+(hurt?.1:0))
  // Arms: swing when walking, up when dancing, over the head when ducking, and a big overarm throw.
  let a=.28+breathe*.03+(moving?phase*.5:0),b=-.28-breathe*.03+(moving?phase*.5:0)
  if(cheer){a=2.6+Math.sin(dance*2)*.35;b=-2.6+Math.sin(dance*2)*.35}
  a+=(2.5-a)*low;b+=(-2.5-b)*low
  const u=this.throwT/300
  if(u<1){
   const s=u<.35?-1.0*(u/.35):-1+(3.9*Math.min(1,(u-.35)/.3)),ang=s*(u>.75?(1-u)/.25:1)
   if(this.aim>0)b=-ang;else a=ang
  }
  p.armL.setPosition(-43,-116).setRotation(a);p.armR.setPosition(43,-116).setRotation(b).setScale(-k,k)
  p.ball.setVisible(u<.5)
  if(u<.5){const arm=this.aim>0?p.armR:p.armL;p.ball.setPosition(arm.x-Math.sin(arm.rotation)*70,arm.y+Math.cos(arm.rotation)*70).setScale(k*.42)}
  p.splat.setVisible(hurt).setPosition(18,headY-68+this.hurtT*.02).setScale(k*(1.5-this.hurtT/900),k*(1.1-this.hurtT/1100)).setAlpha(1-this.hurtT/950)
  // Faces
  this.blinkAt-=dt;if(this.blinkAt<-130)this.blinkAt=1800+Math.random()*2600
  this.setFace(hurt?'ouch':cheer?'happy':low>.5?'blink':this.blinkAt<0?'blink':'idle')
 }
 /** Where a thrown snowball leaves the hand, in scene units. */
 hand():[number,number]{return [this.x+this.aim*46*this.scaleX,this.y-190*this.scaleY]}
}
