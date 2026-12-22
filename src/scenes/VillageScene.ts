import Phaser from 'phaser'
import {BaseScene} from './BaseScene.ts'
import {Rig} from '../characters/Rig.ts'
import {Pet} from '../characters/Pet.ts'
import {COLORS} from '../components/ui.ts'
import {weather} from '../components/Fx.ts'
import {VILLAGE,type VillageItem} from '../config/items.ts'
import {VILLAGE_AREA} from '../managers/Progress.ts'
import {services,sessionOver} from '../managers/Services.ts'
import {loadKeys} from '../art/textures.ts'
import {clamp,quality} from '../utils/view.ts'
import type {Placed} from '../storage/schema.ts'
const size=(i:VillageItem)=>i.building?.76:.64,artKey=(i:VillageItem,level:number)=>`v_${i.id}_${i.building?level:1}`
const GLOWS:Record<string,[number,number,number][]>={lantern:[[0,-64,1]],lights:[[0,-50,.9]],xmastree:[[0,-46,1]],goldstar:[[0,-50,1]]}
interface Thing{data:Placed,item:VillageItem,img:Phaser.GameObjects.Image,glows:Phaser.GameObjects.Image[]}
interface Walker{move(dt:number):void}
export class VillageScene extends BaseScene{
 private things=new Map<number,Thing>();private tray:Phaser.GameObjects.Container[]=[];private page=0
 private drag:{img:Phaser.GameObjects.Image,item:VillageItem,uid:number,ox:number,oy:number,moved:boolean,sx:number,sy:number,finger:number}|null=null
 private night!:Phaser.GameObjects.Rectangle;private clock=0;private walkers:Walker[]=[];private menuBox:Phaser.GameObjects.Container|null=null;private money!:ReturnType<BaseScene['wallet']>;private grid!:Phaser.GameObjects.Graphics;private t=0
 constructor(){super('Village')}
 async create(){
  this.begin();this.things=new Map();this.tray=[];this.walkers=[];this.drag=null;this.menuBox=null;this.page=0;this.clock=0;this.t=0
  this.keepOnly(['w_village_sky','villageground','w_village_mid']);this.audio.music({id:'forest',key:62,tempo:84,hit:'bell'} as never)
  this.header('My Christmas Village','Menu');this.money=this.wallet()
  const e=this.edges();this.night=this.add.rectangle(0,0,e.r*2+60,e.b*2+60,0x141a56).setAlpha(0).setDepth(520)
  weather(this,e,'snow',false,510)
  this.grid=this.add.graphics().setDepth(5)
  for(const p of this.save.village)this.show(p)
  this.makeWalkers();this.drawTray()
  const sun=this.btn(this.view.r-54,this.view.t+126,{w:84,h:80,icon:'icon_moon',color:COLORS.purple,name:'Day and night'},()=>{this.clock=this.isNight()?0:62000;sun.icon!.setTexture(this.isNight()?'icon_sun':'icon_moon')}).setDepth(560)
  this.input.on('pointermove',(p:Phaser.Input.Pointer)=>this.moveDrag(p));this.input.on('pointerup',(p:Phaser.Input.Pointer)=>this.drop(p));this.input.on('pointerupoutside',(p:Phaser.Input.Pointer)=>this.drop(p))
  this.input.on('pointerdown',(_p:Phaser.Input.Pointer,over:unknown[])=>{if(!over.length)this.closeMenu()})
  await loadKeys(this,['w_village_sky','w_village_mid','villageground']);if(!this.sys.isActive())return
  const s=Math.max(1,this.view.w/1640,this.view.h/960,(this.view.b+100)/490);this.img(0,-34,'w_village_sky',s).setDepth(-30);this.img(0,-94,'w_village_mid',s).setDepth(-29);this.img(0,-90,'villageground',s).setDepth(-28)
  if(!this.save.village.length)this.toast(Object.keys(this.save.inventory).length?'Drag your things into the snow!':'Buy your first house in the shop!','icon_village')
 }
 private isNight(){return this.clock%120000>60000}
 private depthOf(y:number){return 100+y+80}
 private show(p:Placed){
  const item=VILLAGE.find(i=>i.id===p.item)!,old=this.things.get(p.uid);old?.img.destroy();old?.glows.forEach(g=>g.destroy())
  const img=this.img(p.x,p.y,artKey(item,p.level),size(item)).setOrigin(.5,item.building?226/240:150/160).setDepth(this.depthOf(p.y)).setInteractive({useHandCursor:true,pixelPerfect:false}).setName('placed-'+p.uid)
  img.on('pointerdown',(pt:Phaser.Input.Pointer)=>{this.audio.unlock();this.startDrag(pt,item,img,p.uid,pt.worldX-img.x,pt.worldY-img.y)})
  const spots:[number,number,number][]=item.building?[[-34,-42,.55],[36,-42,.55]]:GLOWS[item.id]??[]
  const glows=spots.map(([x,y,s])=>this.img(p.x+x,p.y+y,'glow',.46*s).setDepth(530).setTint(0xffc860).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0))
  this.things.set(p.uid,{data:p,item,img,glows})
 }
 // ---- the tray with things that are not placed yet
 private drawTray(){
  this.tray.forEach(c=>c.destroy());this.tray=[]
  const y=this.view.b-54,list=VILLAGE.filter(i=>this.save.inventory[i.id]>0),per=7,pages=Math.max(1,Math.ceil(list.length/per));this.page=clamp(this.page,0,pages-1)
  const bar=this.add.container(0,y,[this.plate(0,0,1130,110,COLORS.navy,'panel').setAlpha(.92)]).setDepth(550);this.tray.push(bar)
  list.slice(this.page*per,(this.page+1)*per).forEach((it,i)=>{
   const c=this.add.container(-420+i*108,y).setDepth(551).setName('tray-'+it.id),bg=this.plate(0,-2,100,92,0x4a5fae,'card');c.add([bg,this.fit(0,-6,artKey(it,1),78),this.text(32,28,'x'+this.save.inventory[it.id],{size:22,color:'#ffe27a'})])
   bg.setInteractive({useHandCursor:true}).on('pointerdown',(p:Phaser.Input.Pointer)=>{this.audio.unlock();this.closeMenu();const g=this.img(p.worldX,p.worldY,artKey(it,1),size(it)).setOrigin(.5,it.building?226/240:150/160);this.startDrag(p,it,g,0,0,-30)});this.tray.push(c)
  })
  if(!list.length)this.tray.push(this.add.container(-90,y,[this.text(0,-3,this.save.village.length?'Everything is placed!':'Get houses and trees in the shop',{size:27})]).setDepth(551))
  if(pages>1){this.tray.push(this.btn(-516,y-2,{w:70,h:86,icon:'icon_back',color:COLORS.blue,name:'tray-back'},()=>{this.page=(this.page+pages-1)%pages;this.drawTray()}).setDepth(551));this.tray.push(this.btn(340,y-2,{w:70,h:86,icon:'icon_next',color:COLORS.blue,name:'tray-next'},()=>{this.page=(this.page+1)%pages;this.drawTray()}).setDepth(551))}
  this.tray.push(this.btn(468,y-2,{w:172,h:90,icon:'icon_shop',label:'Shop',size:32,color:COLORS.yellow},()=>this.leave('Shop',{cat:'decorations'})).setDepth(551))
 }
 private leave(k:string,d:object){if(sessionOver())this.go('Break');else this.go(k,d)}
 // ---- drag and drop
 private startDrag(p:Phaser.Input.Pointer,item:VillageItem,img:Phaser.GameObjects.Image,uid:number,ox:number,oy:number){if(this.drag)return;this.closeMenu();this.drag={img,item,uid,ox,oy,moved:!uid,sx:p.worldX,sy:p.worldY,finger:p.id};if(!uid)this.moveDrag(p)}
 private moveDrag(p:Phaser.Input.Pointer){
  const d=this.drag;if(!d||p.id!==d.finger)return
  if(!d.moved&&Math.hypot(p.worldX-d.sx,p.worldY-d.sy)<10)return
  if(!d.moved||!this.grid.visible){d.moved=true}
  const a=VILLAGE_AREA,x=p.worldX-d.ox,y=p.worldY-d.oy;d.img.setPosition(x,y).setDepth(700).setAlpha(.9)
  if(d.uid)this.things.get(d.uid)!.glows.forEach(g=>g.setAlpha(0))
  const ok=this.progress.canPlace(d.item.id,Math.round(x),Math.round(y),d.uid);d.img.setTint(ok?0xd8ffd8:0xff9c9c)
  this.grid.setVisible(true).clear().fillStyle(0xffffff,.22).fillRoundedRect(a.l,a.t,a.r-a.l,a.b-a.t,30).lineStyle(4,0xffffff,.7).strokeRoundedRect(a.l,a.t,a.r-a.l,a.b-a.t,30).fillStyle(ok?0x5fe08a:0xff6577,.55).fillEllipse(x,y-d.item.h*.4,d.item.w*1.05,d.item.h)
 }
 private drop(p:Phaser.Input.Pointer){
  const d=this.drag;if(!d||p.id!==d.finger)return
  this.drag=null;this.grid.clear().setVisible(false)
  if(!d.moved){this.openMenu(d.uid);return}
  const x=d.img.x,y=d.img.y
  if(d.uid){
   if(this.progress.moveItem(d.uid,x,y))this.landed(x,y);else{this.audio.play('nope')}
   this.show(this.save.village.find(v=>v.uid===d.uid)!)
  }else{
   const placed=this.progress.place(d.item.id,x,y);d.img.destroy()
   if(placed){this.show(placed);this.landed(x,y);const i=this.things.get(placed.uid)!.img,k=i.scaleY;i.scaleY=k*.6;this.tweens.add({targets:i,scaleY:k,duration:350,ease:'Back.out'});this.drawTray();this.celebrateAchievements();this.money.update();this.drawTray()}
   else{this.audio.play('nope');if(y<VILLAGE_AREA.b+20)this.toast('Find an empty place!','icon_move')}
  }
 }
 private landed(x:number,y:number){this.audio.play('place');this.audio.vibrate(15);this.fx.burst(x,y-10,'p_circle',[0xffffff,0xd8ecff],14)}
 // ---- tap a placed thing: upgrade or put away
 private closeMenu(){this.menuBox?.destroy();this.menuBox=null}
 private openMenu(uid:number){
  this.closeMenu();const t=this.things.get(uid);if(!t)return
  this.audio.play('click');const cost=this.progress.upgradeCost(uid),x=clamp(t.data.x,this.view.l+200,this.view.r-200),y=clamp(t.data.y-t.img.displayHeight-30,this.view.t+150,this.view.b),c=this.menuBox=this.add.container(x,y).setDepth(720)
  c.add([this.plate(0,0,cost===null?300:372,132,COLORS.navy,'panel'),this.text(0,-40,t.item.name+(t.item.building?'   Level '+t.data.level:''),{size:22})])
  if(cost!==null)c.add(this.btn(-78,18,{w:186,h:66,icon:'icon_upgrade',label:String(cost),size:30,color:COLORS.green,name:'Upgrade'},()=>{
   const r=this.progress.upgrade(uid);if(r==='poor'){this.audio.play('nope');this.toast(`Collect ${cost-this.save.flakes} more snowflakes!`,'icon_flake');return}
   this.audio.play('upgrade');this.show(t.data);this.fx.burst(t.data.x,t.data.y-90,'p_star',[0xffe27a,0xffffff,0xff8ad0],26);this.money.update();this.closeMenu()}))
  c.add(this.btn(cost===null?0:96,18,{w:140,h:66,icon:'icon_trash',color:COLORS.red,name:'Put away'},()=>{this.closeMenu();this.ask('Put it away?','icon_trash','Yes',()=>{this.progress.removeItem(uid);t.img.destroy();t.glows.forEach(g=>g.destroy());this.things.delete(uid);this.audio.play('place');this.money.update();this.drawTray()},'You keep it and can place it again.')}))
 }
 // ---- Santa and the pets go for walks
 private makeWalkers(){
  const a=VILLAGE_AREA,spot=()=>({x:a.l+80+Math.random()*(a.r-a.l-160),y:a.t+50+Math.random()*(a.b-a.t-70)})
  const start=spot(),rig=new Rig(this,start.x,start.y,.42,this.look);let to=spot(),rest=1500
  this.walkers.push({move:dt=>{
   const dx=to.x-rig.x,dy=to.y-rig.y,d=Math.hypot(dx,dy)
   if(rest>0){rest-=dt;rig.speed=0;if(rest<=0)to=spot()}
   else if(d<8){rest=1800+Math.random()*3500;if(Math.random()<.4)rig.cheer(1400)}
   else{const v=.085*dt;rig.x+=dx/d*v;rig.y+=dy/d*v;rig.speed=.42*Math.sign(dx||1)}
   rig.setDepth(this.depthOf(rig.y));rig.tick(dt)}})
  const pets=this.save.owned.pets.filter(p=>p!=='none');const mine=[this.save.equipped.pets,...pets].filter((p,i,l)=>p!=='none'&&l.indexOf(p)===i).slice(0,quality.reduced?2:5)
  mine.forEach((id,i)=>{const s=spot(),pet=new Pet(this,s.x,s.y,.44,id);let goal=spot(),wait=500+i*900
   this.walkers.push({move:dt=>{
    const follow=i===0&&id===this.save.equipped.pets
    if(follow){goal={x:rig.x-46*Math.sign(rig.speed||1),y:rig.y+6};wait=0}
    if(wait>0){wait-=dt;pet.follow(pet.x,dt);if(wait<=0)goal=spot()}
    else{pet.follow(goal.x,dt*.35);pet.y+=clamp(goal.y-pet.y,-.05*dt,.05*dt);if(!follow&&Math.abs(goal.x-pet.x)<10&&Math.abs(goal.y-pet.y)<4){wait=2000+Math.random()*4000;if(Math.random()<.4)pet.jump()}}
    pet.setDepth(this.depthOf(pet.y));pet.tick(dt)}})
  })
 }
 update(_:number,delta:number){
  if(!this.night)return
  const dt=Math.min(100,delta);services.session.ms+=dt;this.t+=dt;this.clock+=dt
  // One minute of day, one minute of evening, with soft changes.
  const phase=this.clock%120000,edge=5000,dark=phase<60000?Math.max(0,1-phase/edge):Math.min(1,(phase-60000)/edge);this.night.setAlpha(dark*.4)
  for(const w of this.walkers)w.move(dt)
  let n=0
  for(const t of this.things.values()){n++
   if(this.drag?.uid===t.data.uid)continue
   const s=Math.sin(this.t/600+n)
   t.glows.forEach((g,i)=>g.setAlpha((.18+.62*dark)*(t.item.id==='lights'||t.item.id==='xmastree'?.65+.35*Math.sin(this.t/300+i+n):.92+.08*s)))
   if(t.item.id==='xmastree'||t.item.id==='lantern')t.img.setRotation(s*.012);if(t.item.id==='bells')t.img.setRotation(Math.sin(this.t/260+n)*.03);if(t.item.id==='snowmandeco')t.img.setRotation(s*.04)
   if((t.item.id==='xmastree'||t.item.id==='lights'||t.data.level>1)&&Math.random()<dt/1400)this.fx.trail(t.data.x+(Math.random()-.5)*t.img.displayWidth*.6,t.data.y-t.img.displayHeight*(.3+Math.random()*.5),'p_spark',[0xffe27a,0xff8f9c,0x9fe4ff])
   if(['santahouse','bakery','workshopb','toyfactory'].includes(t.item.id)&&Math.random()<dt/900)this.fx.trail(t.data.x+(t.item.id==='santahouse'?42:t.item.id==='toyfactory'?40:-32),t.data.y-150,'p_dot',[0xffffff])
  }
 }
}
