import Phaser from 'phaser'
import type {BaseScene} from '../scenes/BaseScene.ts'
import {COLORS} from './ui.ts'
import {clamp} from '../utils/view.ts'
import {BANKS,PLAYER_LIMIT,PLAYER_Y} from '../systems/Round.ts'
/** Touch the snow to the left or right of the player to walk there, and a big duck button at the bottom right. */
export class TouchControls{
 private goal:number|null=null;private finger=-1;private marker:Phaser.GameObjects.Image
 readonly duckButton:Phaser.GameObjects.Container
 constructor(scene:BaseScene,onDuck:()=>void){
  const {r,b}=scene.view
  this.marker=scene.fit(0,PLAYER_Y+6,'icon_flake',46).setDepth(30).setName('walkMarker').setVisible(false)
  const move=(p:Phaser.Input.Pointer)=>{if(p.id===this.finger)this.aim(p)},up=(p:Phaser.Input.Pointer)=>{if(p.id===this.finger)this.finger=-1}
  scene.input.on('pointermove',move);scene.input.on('pointerup',up);scene.input.on('pointerupoutside',up)
  // Ducking must react at once, so this button works on touch instead of on release.
  const c=this.duckButton=scene.add.container(r-104,b-92).setDepth(600).setName('Duck'),bg=scene.plate(0,0,164,150,COLORS.yellow,'button')
  c.add([bg,scene.fit(0,-24,'icon_duck',74),scene.text(0,44,'Duck',{size:32})])
  bg.setInteractive().on('pointerdown',()=>{scene.tweens.add({targets:c,scale:.9,duration:60,yoyo:true});onDuck()})
 }
 /** The snow around the player is for walking. Everything above it, and the friends themselves, is for throwing. */
 isGround(x:number,y:number){return y>165||(y>60&&BANKS.slice(3).every(([bx])=>Math.abs(x-bx)>135))}
 /** Starts walking towards this finger. The player follows it while it is held, and otherwise walks to where it was. */
 walk(p:Phaser.Input.Pointer){this.finger=p.id;this.aim(p)}
 // Counted from the middle of the screen, because worldX also moves when the picture shakes.
 private aim(p:Phaser.Input.Pointer){const cam=this.marker.scene.cameras.main;this.goal=clamp((p.x-cam.width/2)/cam.zoom,-PLAYER_LIMIT,PLAYER_LIMIT);this.marker.setX(this.goal).setVisible(true)}
 /** -1 to 1: the way to walk from here. At most `step` units are walked in this frame. */
 axis(x:number,step:number){
  if(this.goal===null)return 0
  const d=this.goal-x;if(Math.abs(d)<1){if(this.finger<0)this.release();return 0}
  return clamp(d/step,-1,1)
 }
 release(){this.finger=-1;this.goal=null;this.marker.setVisible(false)}
 setVisible(on:boolean){this.duckButton.setVisible(on);if(!on)this.release()}
}
