import Phaser from 'phaser'
import {BaseScene} from './BaseScene.ts'
import {Rig,STYLE,type Look} from '../characters/Rig.ts'
import {Pet} from '../characters/Pet.ts'
import {COLORS} from '../components/ui.ts'
import {CATEGORIES,ITEMS,type Category,type Item} from '../config/items.ts'
import {BALLS} from '../config/ballStyles.ts'
import {WORLDS} from '../config/worlds.ts'
import {worldKeys} from '../art/textures.ts'
import type {EquipSlot} from '../storage/schema.ts'
export const itemArt=(cat:Category,id:string)=>id==='none'?'icon_close':{characters:'head_',hats:'hat_',outfits:'torso_',snowballs:'ball_',pets:'pet_',decorations:'v_'}[cat]+id+(cat==='decorations'?'_1':'')
const PER_PAGE=8
/** Item Shop, Characters and Pets. The big figure shows every item before it is bought. */
export class ShopScene extends BaseScene{
 private cat:Category='hats';private page=0;private chosen!:Item
 private rig!:Rig;private pet!:Pet;private big!:Phaser.GameObjects.Image;private cards:Phaser.GameObjects.Container[]=[]
 private title!:Phaser.GameObjects.Text;private note!:Phaser.GameObjects.Text;private action:Phaser.GameObjects.Container|null=null
 private money!:ReturnType<BaseScene['wallet']>;private px=0;private demo=0
 constructor(){super('Shop')}
 create({cat='hats'}:{cat?:Category}){
  this.begin();this.cards=[];this.action=null;this.cat=cat;this.page=0;this.keepOnly(worldKeys('village'));void this.scenery(WORLDS[0]);this.audio.music(null)
  this.header(cat==='characters'?'Characters':cat==='pets'?'Pets':'Item Shop','Menu');this.money=this.wallet()
  const px=this.px=-440
  this.plate(px,62,340,560,COLORS.navy,'panel').setAlpha(.9);this.img(px,20,'glow',1.5).setTint(0x9fc4ff).setAlpha(.45)
  this.img(px,122,'shadow',1.25);this.rig=new Rig(this,px,118,.98,this.look);this.pet=new Pet(this,px+104,128,.82,'puppy').setVisible(false);this.big=this.fit(px,10,'ball_classic',190).setVisible(false)
  this.title=this.text(px,158,'',{size:30,wrap:310});this.note=this.text(px,194,'',{size:23,color:'#ffe27a',wrap:310})
  this.plate(178,62,870,560,COLORS.navy,'panel').setAlpha(.9)
  CATEGORIES.forEach((c,i)=>{const b=this.btn(-178+i*142,-148,{w:134,h:104,icon:'icon_'+c.icon,label:c.name,vertical:true,size:21,iconSize:50,color:c.id===cat?COLORS.yellow:COLORS.blue,name:'tab-'+c.id},()=>{if(c.id!==this.cat)this.scene.restart({cat:c.id})});if(c.id===cat)b.y-=6})
  const items=ITEMS[cat],owned=cat==='decorations'?items[0]:items.find(i=>i.id===this.save.equipped[cat as EquipSlot])!
  this.page=Math.floor(items.indexOf(owned)/PER_PAGE);this.choose(owned);this.grid()
 }
 private grid(){
  this.cards.forEach(c=>c.destroy());this.cards=[]
  const items=ITEMS[this.cat],pages=Math.ceil(items.length/PER_PAGE)
  items.slice(this.page*PER_PAGE,(this.page+1)*PER_PAGE).forEach((it,i)=>this.card(it,-137+(i%4)*210,(pages>1?-2:14)+Math.floor(i/4)*188))
  if(pages>1){
   const add=(c:Phaser.GameObjects.Container)=>this.cards.push(c)
   add(this.btn(40,304,{w:110,h:62,icon:'icon_back',color:COLORS.blue,name:'Previous'},()=>{this.page--;this.grid()}).setEnabled(this.page>0))
   add(this.add.container(178,302,[this.text(0,0,`${this.page+1} / ${pages}`,{size:28})]))
   add(this.btn(316,304,{w:110,h:62,icon:'icon_next',color:COLORS.blue,name:'More'},()=>{this.page++;this.grid()}).setEnabled(this.page<pages-1))
  }
 }
 private card(it:Item,x:number,y:number){
  const deco=this.cat==='decorations',owned=!deco&&this.progress.owns(this.cat,it.id),worn=!deco&&this.save.equipped[this.cat as EquipSlot]===it.id,have=deco?(this.save.inventory[it.id]??0)+this.save.village.filter(p=>p.item===it.id).length:0
  const c=this.add.container(x,y).setName('item-'+it.id),bg=this.plate(0,0,196,176,it.id===this.chosen.id?0x6f7fe0:worn?0x3a9d7a:0x4a5fae,'card'),pic=this.fit(0,-24,itemArt(this.cat,it.id),it.id==='none'?70:112)
  c.add([bg,pic]);const name=this.text(0,42,it.name,{size:20});if(name.width>184)name.setScale(184/name.width);c.add(name)
  const locked=deco?!!it.exclusive&&!have:!owned
  if(locked)pic.setTint(this.save.flakes>=it.price&&!it.exclusive?0xd0d6ea:0x7a86ac)
  if(it.exclusive&&locked){c.add([this.fit(-44,67,'icon_trophy',30),this.text(16,66,'Trophy',{size:21})])}
  else if(deco||!owned){c.add([this.fit(-22,67,'icon_flake',30),this.text(16,66,String(it.price),{size:24})]);if(!deco)c.add(this.fit(74,-62,'icon_lock',38));if(have)c.add(this.text(70,-64,'x'+have,{size:25,color:'#ffe27a'}))}
  else c.add([this.text(worn?14:0,66,worn?'Wearing':'Owned',{size:21,color:'#ffe27a'}),...(worn?[this.fit(-48,66,'icon_check',30)]:[])])
  bg.setInteractive({useHandCursor:true}).on('pointerup',()=>{if(this.busy)return;this.audio.unlock();this.audio.play('click');this.choose(it);this.grid()})
  this.cards.push(c)
 }
 /** Try before you buy: shows the item on the player's own character. */
 private choose(it:Item){
  this.chosen=it;const px=this.px,cat=this.cat,look:Look=this.look
  if(cat==='characters')look.character=it.id;if(cat==='hats')look.hat=it.id;if(cat==='outfits')look.outfit=it.id
  const solo=cat==='decorations'||cat==='snowballs'
  this.rig.setLook(look).setVisible(cat!=='decorations').setPosition(cat==='pets'?px-50:cat==='snowballs'?px-60:px,118);this.pet.setVisible(cat==='pets'&&it.id!=='none');if(cat==='pets'&&it.id!=='none'){this.pet.setPet(it.id);this.pet.jump();this.audio.play('pet')}
  this.big.setVisible(solo);if(solo){this.big.setTexture(itemArt(cat,it.id)).setPosition(cat==='snowballs'?px+82:px,cat==='snowballs'?-60:20);this.big.setScale((cat==='snowballs'?110:210)/Math.max(this.big.width,this.big.height)).setAngle(0)}
  if(cat==='characters'||cat==='hats'||cat==='outfits'){this.rig.cheer(900);const s=STYLE[look.character];this.fx.burst(px,-40,s.fx,s.colors,14)}
  this.demo=300;this.title.setText(it.name).setScale(1);if(this.title.width>310)this.title.setScale(310/this.title.width)
  this.note.setText(it.note??'');this.buttons()
 }
 private buttons(){
  this.action?.destroy();const it=this.chosen,cat=this.cat,deco=cat==='decorations',y=268,x=this.px,missing=it.price-this.save.flakes
  const owned=!deco&&this.progress.owns(cat,it.id),say=(s:string)=>{this.action=this.add.container(x,y,[this.text(0,0,s,{size:25,wrap:300})])}
  if(it.exclusive&&!owned){
   if(this.save.inventory[it.id])this.action=this.btn(x,y,{w:290,h:88,icon:'icon_village',label:'My Village',color:COLORS.blue},()=>this.go('Village'))
   else say('Win a trophy to get this one!')
  }else if(owned){
   if(this.save.equipped[cat as EquipSlot]===it.id)say(it.id==='none'?'All good!':cat==='pets'?'Your pet right now!':cat==='characters'?'This is you!':'You have this on!')
   else this.action=this.btn(x,y,{w:290,h:88,icon:'icon_check',label:cat==='pets'?'Choose':cat==='characters'?'Play as me!':cat==='snowballs'?'Use':'Wear',size:36,color:COLORS.green,name:'Equip'},()=>{this.progress.equip(cat as EquipSlot,it.id);this.audio.play('power');this.rig.cheer(1200);this.pet.cheer(1200);this.buttons();this.grid()})
  }else if(missing>0)say(`Collect ${missing} more snowflakes!`)
  else this.action=this.btn(x,y,{w:290,h:88,icon:'icon_flake',label:'Buy  '+it.price,size:38,color:COLORS.green,name:'Buy'},()=>this.ask('Buy '+it.name+'?',itemArt(cat,it.id),'Yes!',()=>this.buy(it),it.price+' snowflakes'))
 }
 private buy(it:Item){
  const r=this.progress.buy(this.cat,it.id)
  if(r!=='ok'){this.audio.play('nope');return}
  // A new thing is put on straight away, that is what children expect.
  if(this.cat!=='decorations')this.progress.equip(this.cat as EquipSlot,it.id);else this.toast('Now place it in My Village!',itemArt(this.cat,it.id))
  this.audio.play('buy');this.audio.play('bells',.3);this.rig.cheer(2200);this.pet.cheer(2200);this.fx.confetti(700,this.view.t+40,50);this.fx.burst(this.px,0,'p_star',[0xffe27a,0xffffff],20)
  this.money.update();this.buttons();this.grid();this.celebrateAchievements();this.money.update()
 }
 update(_:number,delta:number){
  if(!this.rig?.active)return
  const dt=Math.min(100,delta);this.rig.tick(dt);if(this.pet.visible)this.pet.tick(dt)
  // Snowballs show their own trail and splash.
  if(this.cat==='snowballs'&&this.big.visible){
   const s=BALLS[this.chosen.id]??BALLS.classic,before=this.demo;this.demo=(this.demo+dt)%2600;const u=Math.min(1,Math.max(0,(this.demo-900)/650))
   if(before<600&&this.demo>=600)this.rig.throwBall(1,this.chosen.id)
   this.big.setVisible(true).setAlpha(this.demo<1550?(this.demo<900?0:1):0)
   const x=this.px-20+u*130,y=-80-Math.sin(u*Math.PI)*70;this.big.setPosition(x,y).setScale(.62*(s.size??1)*100/Math.max(this.big.width,this.big.height)).setRotation(this.demo/200*(s.spin??.2))
   if(u>0&&u<1)this.fx.trail(x,y,s.trail,s.colors);if(before<1550&&this.demo>=1550)this.fx.burst(this.px+110,-80,s.hit,s.colors,14)
  }
 }
}
