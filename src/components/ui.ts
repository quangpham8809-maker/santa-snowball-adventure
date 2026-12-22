import Phaser from 'phaser'
import {drawn} from '../art/textures.ts'
import {services} from '../managers/Services.ts'
import {FONT,hex,quality} from '../utils/view.ts'
export const COLORS={yellow:0xffc83a,green:0x58cf77,blue:0x4fa6f5,red:0xff6577,purple:0xa57bf2,pink:0xff86ba,teal:0x3fcabd,navy:0x35478a,grey:0x9fb0d0,white:0xf4f8ff}
const mix=(a:number,b:number,t:number)=>{const f=(s:number)=>Math.round((a>>s&255)+((b>>s&255)-(a>>s&255))*t);return hex(f(16)<<16|f(8)<<8|f(0))}
/** Glossy rounded button or panel background. */
export function plate(scene:Phaser.Scene,w:number,h:number,color:number,kind:'button'|'panel'|'card'='button',radius=0){
 const pad=10,r=radius||(kind==='button'?Math.min(h/2,34):kind==='panel'?38:24),lip=kind==='button'?7:kind==='card'?5:8
 return drawn(scene,`plate_${w}_${h}_${color}_${kind}_${r}`,w+pad*2,h+pad*2,c=>{
  c.translate(pad,pad)
  const box=(x:number,y:number,ww:number,hh:number,rr:number)=>{c.beginPath();c.roundRect(x,y,ww,hh,rr)}
  c.save();c.shadowColor='rgba(24,28,80,.42)';c.shadowBlur=9*quality.res;c.shadowOffsetY=4*quality.res;c.fillStyle=mix(color,0x1c1748,.42);box(0,0,w,h,r);c.fill();c.restore()
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,mix(color,0xffffff,kind==='button'?.38:.12));g.addColorStop(.5,mix(color,0xffffff,.04));g.addColorStop(1,mix(color,0x1c1748,.1))
  c.fillStyle=g;box(0,0,w,h-lip,r);c.fill()
  if(kind==='button'){const s=c.createLinearGradient(0,3,0,h*.5);s.addColorStop(0,'rgba(255,255,255,.6)');s.addColorStop(1,'rgba(255,255,255,.05)');c.fillStyle=s;box(7,4,w-14,(h-lip)*.42,Math.max(6,r-9));c.fill()}
  c.lineWidth=kind==='panel'?5:3.5;c.strokeStyle=kind==='panel'?'#ffffff':'rgba(255,255,255,.85)';box(1.5,1.5,w-3,h-lip-3,r-1);c.stroke()
 })
}
export interface TextStyle{size?:number,color?:string,stroke?:number,wrap?:number,align?:string,shadow?:boolean}
export function text(scene:Phaser.Scene,x:number,y:number,s:string,{size=30,color='#ffffff',stroke=-1,wrap=0,align='center',shadow=false}:TextStyle={}){
 const dark=color!=='#ffffff'&&color!=='#ffe27a'
 const t=scene.add.text(x,y,s,{fontFamily:FONT,fontSize:size+'px',fontStyle:'600',color,align,stroke:'#2b2459',strokeThickness:stroke<0?(dark?0:Math.max(4,size*.17)):stroke,padding:{x:4,y:4},...(wrap?{wordWrap:{width:wrap}}:{})}).setOrigin(.5).setResolution(quality.res)
 if(shadow)t.setShadow(0,size*.09,'#1c1748',0,true,false)
 return t
}
export const image=(scene:Phaser.Scene,x:number,y:number,key:string,scale=1)=>scene.add.image(x,y,key).setScale(scale/quality.res)
/** Fits a picture inside a square of the given size. */
export function fit(scene:Phaser.Scene,x:number,y:number,key:string,size:number){const i=scene.add.image(x,y,key);return i.setScale(size/Math.max(i.width,i.height))}
export interface ButtonOptions{w?:number,h?:number,color?:number,icon?:string,label?:string,size?:number,iconSize?:number,vertical?:boolean,sound?:'click'|'none',name?:string}
export class Button extends Phaser.GameObjects.Container{
 bg:Phaser.GameObjects.Image;label?:Phaser.GameObjects.Text;icon?:Phaser.GameObjects.Image
 private enabled=true
 constructor(scene:Phaser.Scene,x:number,y:number,o:ButtonOptions,action:()=>void){
  super(scene,x,y);scene.add.existing(this)
  const w=o.w??220,h=o.h??76,color=o.color??COLORS.yellow,size=o.size??Math.min(34,h*.42)
  this.bg=scene.add.image(0,0,plate(scene,w,h,color)).setScale(1/quality.res);this.add(this.bg);this.setSize(w,h)
  this.setName(o.name??o.label??o.icon??'')
  if(o.icon){this.icon=fit(scene,0,-3,o.icon,o.iconSize??h*.66);this.add(this.icon)}
  if(o.label){this.label=text(scene,0,-3,o.label,{size});this.add(this.label)}
  if(this.icon&&this.label){
   if(o.vertical){this.icon.y=-size*.72;this.label.y=h/2-size*.85-6;const m=w-14;if(this.label.width>m)this.label.setScale(m/this.label.width)}
   else{const gap=8,iw=this.icon.displayWidth,m=w-iw-gap-26;if(this.label.width>m)this.label.setScale(m/this.label.width);const all=iw+gap+this.label.displayWidth;this.icon.x=-all/2+iw/2;this.label.x=all/2-this.label.displayWidth/2}
  }else if(this.label&&this.label.width>w-20)this.label.setScale((w-20)/this.label.width)
  this.bg.setInteractive({useHandCursor:true})
  let down=false
  const size0=1
  this.bg.on('pointerdown',()=>{services.audio.unlock();down=true;scene.tweens.add({targets:this,scale:size0*.92,duration:70})})
  this.bg.on('pointerout',()=>{if(down)scene.tweens.add({targets:this,scale:size0,duration:90});down=false})
  this.bg.on('pointerup',()=>{
   if(!down)return
   down=false;scene.tweens.add({targets:this,scale:size0,duration:200,ease:'Back.out'})
   if(!this.enabled){services.audio.play('nope');return}
   if(o.sound!=='none')services.audio.play('click')
   action()
  })
 }
 setEnabled(on:boolean){this.enabled=on;this.setAlpha(on?1:.55);return this}
}
export function wobble(scene:Phaser.Scene,target:object,amount=.04,duration=900){return scene.tweens.add({targets:target,scale:`*=${1+amount}`,duration,yoyo:true,repeat:-1,ease:'Sine.inOut'})}
