import type Phaser from 'phaser'
import {POWERS,type Power} from '../config/powerups.ts'
import type {Round} from '../systems/Round.ts'
import type {BaseScene} from '../scenes/BaseScene.ts'
import {COLORS} from './ui.ts'
import {hex} from '../utils/view.ts'
/** Score, hearts, time, snowflakes and the active power-ups. */
export class HudBar{
 private scene:BaseScene;private round:Round
 private score:Phaser.GameObjects.Text;private flakes:Phaser.GameObjects.Text;private time?:Phaser.GameObjects.Text
 private hearts:Phaser.GameObjects.Image[]=[];private stars:Phaser.GameObjects.Image[]=[];private bar:Phaser.GameObjects.Graphics
 private powers=new Map<Power,{box:Phaser.GameObjects.Container,ring:Phaser.GameObjects.Graphics}>()
 private shown={score:-1,flakes:-1,lives:-1,time:-1,stars:-1};private barAt:{x:number,y:number,w:number}
 constructor(scene:BaseScene,round:Round){
  this.scene=scene;this.round=round;const {l,r,t}=scene.view,y=t+44,kids=round.cfg.mode==='kids'
  const pill=(x:number,w:number)=>scene.plate(x,y,w,60,COLORS.navy,'button').setDepth(500)
  pill(l+92,150);scene.fit(l+48,y-3,'icon_ball',42).setDepth(501);this.score=scene.text(l+110,y-3,'0',{size:32}).setDepth(501)
  pill(l+252,150);scene.fit(l+208,y-3,'icon_flake',42).setDepth(501);this.flakes=scene.text(l+270,y-3,'0',{size:32}).setDepth(501)
  if(!kids){
   const n=round.cfg.hearts,w=40+n*40;pill(l+344+w/2,w);for(let i=0;i<n;i++)this.hearts.push(scene.fit(l+344+w/2+(i-(n-1)/2)*40,y-3,'icon_heart',36).setDepth(501))
  }
  // Time is a friendly bar that empties. Numbers are only shown outside Kids Mode.
  const w=kids?300:240,x=(r-110)-w/2-(kids?0:0);this.barAt={x:x-w/2+48,y:y-3,w:w-66};pill(x,w);scene.fit(x-w/2+26,y-3,'icon_clock',40).setDepth(502)
  this.bar=scene.add.graphics().setDepth(501);if(!kids)this.time=scene.text(this.barAt.x+this.barAt.w/2,y-3,'',{size:24}).setDepth(502)
  for(let i=0;i<3;i++)this.stars.push(scene.fit(this.barAt.x+this.barAt.w/2+(i-1)*40,t+94,'icon_starempty',34).setDepth(501))
 }
 starSpot():[number,number]{const s=this.stars[1];return [s.x,s.y]}
 flakeSpot():[number,number]{return [this.flakes.x-60,this.flakes.y]}
 update(starCount:number){
  const r=this.round,s=this.shown,pop=(o:Phaser.GameObjects.Components.Transform&object)=>{const k=o.scale;this.scene.tweens.add({targets:o,scale:k*1.3,duration:90,yoyo:true,onComplete:()=>o.setScale(k)})}
  if(r.score!==s.score){this.score.setText(String(r.score));if(s.score>=0&&!this.scene.tweens.isTweening(this.score))pop(this.score);s.score=r.score}
  if(r.flakes!==s.flakes){this.flakes.setText(String(r.flakes));if(s.flakes>=0&&!this.scene.tweens.isTweening(this.flakes))pop(this.flakes);s.flakes=r.flakes}
  if(r.lives!==s.lives){this.hearts.forEach((h,i)=>h.setTexture(i<r.lives?'icon_heart':'icon_heartempty'));s.lives=r.lives}
  if(starCount!==s.stars){this.stars.forEach((h,i)=>h.setTexture(i<starCount?'icon_star':'icon_starempty'));if(s.stars>=0&&starCount>0)pop(this.stars[starCount-1]);s.stars=starCount}
  const u=r.left/r.cfg.duration,b=this.barAt;this.bar.clear().fillStyle(0x1f2a5c).fillRoundedRect(b.x,b.y-12,b.w,24,12);if(u>.06)this.bar.fillStyle(u>.25||r.cfg.mode==='kids'?0x5fe08a:0xffa336).fillRoundedRect(b.x+3,b.y-9,(b.w-6)*u,18,9)
  const sec=Math.ceil(r.left/1000);if(this.time&&sec!==s.time){this.time.setText(sec+' s');s.time=sec}
  this.drawPowers()
 }
 private drawPowers(){
  const active=(Object.keys(this.round.effects) as Power[]).filter(p=>this.round.has(p)),{l,t}=this.scene.view
  for(const [p,v] of this.powers)if(!active.includes(p)){v.box.destroy();this.powers.delete(p)}
  active.forEach((p,i)=>{
   let v=this.powers.get(p)
   if(!v){const box=this.scene.add.container(0,0).setDepth(505),ring=this.scene.add.graphics();box.add([ring,this.scene.fit(0,0,'icon_power_'+p,60)]);v={box,ring};this.powers.set(p,v)}
   v.box.setPosition(l+54+i*84,t+124)
   const u=this.round.remaining(p)/POWERS[p].time
   v.ring.clear().lineStyle(8,0x1f2a5c,.8).strokeCircle(0,0,35).lineStyle(8,Number('0x'+hex(POWERS[p].color).slice(1))).beginPath().arc(0,0,35,-Math.PI/2,-Math.PI/2+Math.PI*2*u).strokePath()
  })
 }
}
