import Phaser from 'phaser'
import {artReady,dropLarge,loadKeys,worldKeys} from '../art/textures.ts'
import {Button,COLORS,image,plate,text,fit,type ButtonOptions,type TextStyle} from '../components/ui.ts'
import {Fx,weather} from '../components/Fx.ts'
import {services} from '../managers/Services.ts'
import {quality,safeInsets} from '../utils/view.ts'
import type {World} from '../config/worlds.ts'
import type {Look} from '../characters/Rig.ts'
import type {Achievement} from '../config/achievements.ts'
export interface View{l:number,r:number,t:number,b:number,w:number,h:number}
/** Shared by all screens: the coordinate system, buttons, pop-ups and soft transitions. */
export abstract class BaseScene extends Phaser.Scene{
 view!:View;fx!:Fx;protected busy=false;private toastFree=0
 protected get progress(){return services.progress}
 protected get save(){return services.progress.data}
 protected get audio(){return services.audio}
 get look():Look{const e=this.save.equipped;return {character:e.characters,hat:e.hats,outfit:e.outfits}}
 /** Call first in create(). (0,0) is the middle of the screen; view tells where the safe edges are. */
 protected begin(){
  this.busy=false;this.toastFree=0
  const cam=this.cameras.main
  cam.setZoom(quality.res).centerOn(0,0);this.measure()
  this.fx=new Fx(this);cam.fadeIn(260,43,36,89)
  const resize=()=>{cam.centerOn(0,0);const old=this.view;this.measure();if(Math.abs(old.w-this.view.w)>2||Math.abs(old.h-this.view.h)>2)this.resized()}
  this.scale.on('resize',resize);this.events.once('shutdown',()=>this.scale.off('resize',resize))
 }
 private measure(){
  const w=this.scale.width/quality.res,h=this.scale.height/quality.res,i=safeInsets(),u=w/Math.max(1,this.scale.canvasBounds.width||innerWidth)
  this.view={l:-w/2+i.l*u,r:w/2-i.r*u,t:-h/2+i.t*u,b:h/2-i.b*u,w,h}
 }
 /** Menus are simply drawn again when the screen changes. */
 protected resized(){this.scene.restart(this.scene.settings.data as object)}
 go(key:string,data:object={}){
  if(this.busy)return
  this.busy=true;const cam=this.cameras.main
  cam.fadeOut(200,43,36,89);cam.once('camerafadeoutcomplete',()=>{void artReady.then(()=>this.scene.start(key,data))})
 }
 btn(x:number,y:number,o:ButtonOptions,action:()=>void){return new Button(this,x,y,o,()=>{if(!this.busy)action()})}
 text(x:number,y:number,s:string,o?:TextStyle){return text(this,x,y,s,o)}
 img(x:number,y:number,key:string,scale=1){return image(this,x,y,key,scale)}
 fit(x:number,y:number,key:string,size:number){return fit(this,x,y,key,size)}
 plate(x:number,y:number,w:number,h:number,color=COLORS.navy,kind:'panel'|'card'|'button'='panel'){return this.add.image(x,y,plate(this,w,h,color,kind)).setScale(1/quality.res)}
 /** Sky, middle and ground of a world. shift() moves them at different speeds. */
 protected async scenery(world:World,withWeather=true){
  const keys=worldKeys(world.id);await loadKeys(this,keys)
  if(!this.sys.isActive()&&!this.sys.isVisible())return null
  const cover=Math.max(1,this.view.w/1640,this.view.h/960)
  const layers=keys.map((k,i)=>this.img(0,0,k,cover).setDepth(-30+i*3))
  if(withWeather){weather(this,this.edges(),world.fx,false,-20);weather(this,this.edges(),world.fx,true,700)}
  return {shift:(x:number)=>{if(quality.reduced)return;layers[0].x=-x*.008;layers[1].x=-x*.025;layers[2].x=0},layers}
 }
 edges(){const {w,h}=this.view;return {l:-w/2,r:w/2,t:-h/2,b:h/2}}
 protected keepOnly(keys:string[]){dropLarge(this,keys)}
 /** Snowflakes and stars in the top right corner. */
 protected wallet(x=this.view.r-22,y=this.view.t+44){
  const make=(right:number,icon:string)=>{const c=this.add.container(right-78,y),bg=this.plate(0,0,156,58,COLORS.navy,'button'),i=this.fit(-50,-3,icon,46),t=this.text(18,-3,'0',{size:29});c.add([bg,i,t]).setDepth(50);return t}
  const stars=make(x,'icon_star'),flakes=make(x-166,'icon_flake')
  const update=()=>{for(const [t,v] of [[stars,this.progress.stars],[flakes,this.save.flakes]] as const){t.setText(String(v)).setScale(1);if(t.width>88)t.setScale(88/t.width)}}
  update();return {update,flakes,stars}
 }
 protected header(title:string,back:string,data:object={}){
  this.btn(this.view.l+62,this.view.t+52,{w:92,h:76,icon:'icon_back',color:COLORS.blue,name:'Back'},()=>this.go(back,data)).setDepth(60)
  this.input.keyboard?.on('keydown-ESC',()=>this.go(back,data));this.onAndroidBack(()=>this.go(back,data))
  return this.text(this.view.l+124,this.view.t+50,title,{size:46,shadow:true}).setOrigin(0,.5).setDepth(60)
 }
 /** The Android back button is sent to the page as an event, see MainActivity.java. */
 protected onAndroidBack(fn:()=>void){const back=(e:Event)=>{e.preventDefault();fn()};window.addEventListener('gameback',back);this.events.once('shutdown',()=>window.removeEventListener('gameback',back))}
 toast(message:string,icon='icon_star'){
  // One at a time, above the windows, so that nothing important is covered.
  const wait=Math.max(0,this.toastFree-this.time.now);this.toastFree=this.time.now+wait+1750
  if(wait)this.time.delayedCall(wait,()=>this.showToast(message,icon));else this.showToast(message,icon)
 }
 private showToast(message:string,icon:string){
  const y=this.view.t+46,c=this.add.container(0,y).setDepth(950),t=this.text(28,-3,message,{size:28}),w=Math.max(260,t.width+120)
  c.add([this.plate(0,0,Math.round(w),66,COLORS.purple,'button'),this.fit(-w/2+42,-3,icon,48),t]).setScale(.3)
  this.tweens.add({targets:c,scale:1,duration:260,ease:'Back.out'});this.tweens.add({targets:c,alpha:0,y:y-30,delay:1450,duration:250,onComplete:()=>c.destroy()})
 }
 /** Gives rewards for new achievements and shows them. Each one can only ever be given once. */
 protected celebrateAchievements(){
  const won:Achievement[]=this.progress.claimAchievements()
  if(won.length)this.audio.play('reward',.3)
  won.slice(0,3).forEach((a,i)=>this.time.delayedCall(300+i*60,()=>{this.toast(a.name+'!   +'+a.flakes+' snowflakes','icon_trophy')}))
  if(won.length>3)this.time.delayedCall(600,()=>this.toast('And '+(won.length-3)+' more trophies!','icon_trophy'))
  return won
 }
 /** A window on top of the screen that catches touches outside it. */
 protected dialog(w:number,h:number,color=COLORS.navy){
  const e=this.edges(),c=this.add.container(0,0).setDepth(900),shade=this.add.rectangle(0,0,e.r*2+80,e.b*2+80,0x1c1748,.62).setInteractive()
  const box=this.add.container(0,0,[this.plate(0,0,w,h,color)]);c.add([shade,box])
  box.setScale(.75);this.tweens.add({targets:box,scale:1,duration:230,ease:'Back.out'})
  return {add:<T extends Phaser.GameObjects.GameObject>(o:T)=>{box.add(o);return o},close:()=>{shade.disableInteractive();this.tweens.add({targets:c,alpha:0,duration:140,onComplete:()=>c.destroy()})},box}
 }
 /** A question with a big green yes and a red no. */
 protected ask(title:string,icon:string,yes:string,action:()=>void,note=''){
  const d=this.dialog(600,370);d.add(this.fit(0,-92,icon,120));d.add(this.text(0,6,title,{size:36,wrap:540}))
  if(note)d.add(this.text(0,54,note,{size:25,wrap:540}))
  d.add(this.btn(-135,122,{w:220,h:84,icon:'icon_close',label:'No',color:COLORS.red,name:'No'},()=>d.close()))
  d.add(this.btn(135,122,{w:220,h:84,icon:'icon_check',label:yes,color:COLORS.green,name:'Yes'},()=>{d.close();action()}))
 }
 /** A small multiplication that a grown-up can answer but a young child cannot. */
 protected parentGate(action:()=>void){
  const a=6+Math.floor(Math.random()*4),b=6+Math.floor(Math.random()*4),right=a*b
  const wrong=new Set<number>();while(wrong.size<3){const v=right+(Math.floor(Math.random()*19)-9);if(v!==right&&v>0)wrong.add(v)}
  const all=[right,...wrong].sort((p,q)=>p-q),d=this.dialog(640,400,COLORS.purple)
  d.add(this.fit(0,-128,'icon_parent',96));d.add(this.text(0,-52,'For grown-ups',{size:38}));d.add(this.text(0,2,`What is ${a} x ${b}?`,{size:34}))
  all.forEach((v,i)=>d.add(this.btn(-210+i*140,76,{w:124,h:80,label:String(v),color:COLORS.blue,name:v===right?'gate-right':'gate-wrong'},()=>{d.close();if(v===right)action();else this.audio.play('nope')})))
  d.add(this.btn(0,154,{w:170,h:58,label:'Cancel',color:COLORS.grey,name:'Cancel'},()=>d.close()))
 }
}
