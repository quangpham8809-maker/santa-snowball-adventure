import Phaser from 'phaser'
import type {BaseScene} from '../scenes/BaseScene.ts'
import {COLORS} from './ui.ts'
import {clamp,quality} from '../utils/view.ts'
/** Joystick at the bottom left and a big duck button at the bottom right. Each follows its own finger. */
export class TouchControls{
 axis=0
 private knob:Phaser.GameObjects.Image;private base:Phaser.GameObjects.Image;private zone:Phaser.GameObjects.Zone;private finger=-1
 readonly duckButton:Phaser.GameObjects.Container
 private scene:BaseScene
 private readonly R=58
 constructor(scene:BaseScene,onDuck:()=>void){
  this.scene=scene;const {l,r,b}=scene.view,x=l+104,y=b-96,k=1/quality.res
  this.base=scene.add.image(x,y,'shieldbubble').setScale(.72*k).setDepth(600).setTint(0x9fc4ff);this.knob=scene.fit(x,y,'icon_move',84).setDepth(601)
  this.zone=scene.add.zone(x,y,210,190).setDepth(602).setInteractive()
  this.zone.on('pointerdown',(p:Phaser.Input.Pointer)=>{if(this.finger<0){this.finger=p.id;this.drag(p)}})
  const move=(p:Phaser.Input.Pointer)=>{if(p.id===this.finger)this.drag(p)},up=(p:Phaser.Input.Pointer)=>{if(p.id===this.finger)this.release()}
  scene.input.on('pointermove',move);scene.input.on('pointerup',up);scene.input.on('pointerupoutside',up)
  // Ducking must react at once, so this button works on touch instead of on release.
  const c=this.duckButton=scene.add.container(r-104,b-92).setDepth(600).setName('Duck'),bg=scene.plate(0,0,164,150,COLORS.yellow,'button')
  c.add([bg,scene.fit(0,-24,'icon_duck',74),scene.text(0,44,'Duck',{size:32})])
  bg.setInteractive().on('pointerdown',()=>{scene.tweens.add({targets:c,scale:.9,duration:60,yoyo:true});onDuck()})
 }
 private drag(p:Phaser.Input.Pointer){const dx=clamp(p.worldX-this.base.x,-this.R,this.R);this.knob.x=this.base.x+dx;this.axis=Math.abs(dx)<10?0:dx/this.R}
 release(){this.finger=-1;this.axis=0;this.scene.tweens.add({targets:this.knob,x:this.base.x,duration:120})}
 setVisible(on:boolean){for(const o of [this.base,this.knob,this.zone,this.duckButton])o.setVisible(on);if(!on)this.release()}
}
