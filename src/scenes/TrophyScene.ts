import {BaseScene} from './BaseScene.ts'
import {COLORS} from '../components/ui.ts'
import {ACHIEVEMENTS,type Achievement} from '../config/achievements.ts'
import {findItem} from '../config/items.ts'
import {WORLDS} from '../config/worlds.ts'
import {itemArt} from './ShopScene.ts'
import {worldKeys} from '../art/textures.ts'
const STICKER=[0xffb3cf,0xbfe6ff,0xfff0a8,0xc8f5c8,0xe0ccff,0xffd9b0]
export class TrophyScene extends BaseScene{
 constructor(){super('Trophies')}
 create({tab='trophies'}:{tab?:'trophies'|'stickers'}){
  this.begin();this.keepOnly(worldKeys('workshop'));void this.scenery(WORLDS[4],false);this.audio.music(null);this.celebrateAchievements()
  this.header('Trophy Room','Menu');this.wallet()
  const got=this.save.achievements.length
  this.btn(-140,-226,{w:260,h:80,icon:'icon_trophy',label:'Trophies',color:tab==='trophies'?COLORS.yellow:COLORS.blue},()=>this.scene.restart({tab:'trophies'}));this.btn(140,-226,{w:260,h:80,icon:'icon_sticker',label:'Stickers',color:tab==='stickers'?COLORS.yellow:COLORS.blue},()=>this.scene.restart({tab:'stickers'}))
  this.plate(0,76,1160,500,COLORS.navy,'panel').setAlpha(.9)
  ACHIEVEMENTS.forEach((a,i)=>{const x=-480+(i%6)*192,y=-82+Math.floor(i/6)*156;if(tab==='trophies')this.trophy(a,x,y);else this.sticker(a,x,y,i)})
  this.text(480,232,`${got} / ${ACHIEVEMENTS.length}`,{size:40,color:'#ffe27a'})
 }
 private trophy(a:Achievement,x:number,y:number){
  const done=this.save.achievements.includes(a.id),c=this.add.container(x,y).setName('trophy-'+a.id),bg=this.plate(0,0,182,148,done?0x6f7fe0:0x3d4d86,'card'),kind=a.stars>=5?'gold':a.stars>=3?'silver':'bronze',pic=this.fit(0,-24,'trophy_'+kind,80)
  if(!done)pic.setTint(0x4d5a88);const n=this.text(0,32,a.name,{size:20});if(n.width>168)n.setScale(168/n.width);c.add([bg,pic,n])
  const u=Math.min(1,a.value(this.save)/a.goal);if(done)c.add(this.fit(62,-44,'icon_check',38));else{const g=this.add.graphics();g.fillStyle(0x1f2a5c).fillRoundedRect(-70,48,140,14,7);if(u>.05)g.fillStyle(0x5fe08a).fillRoundedRect(-68,50,136*u,10,5);c.add(g)}
  bg.setInteractive({useHandCursor:true}).on('pointerup',()=>{this.audio.unlock();this.audio.play('click');this.details(a,done)})
 }
 private sticker(a:Achievement,x:number,y:number,i:number){
  const done=this.save.achievements.includes(a.id),c=this.add.container(x,y).setAngle((i*37)%13-6),pic=this.fit(0,0,a.art,96)
  c.add([this.fit(0,4,'p_circle',150).setTint(0x1c1748).setAlpha(.35),this.fit(0,0,'p_circle',150).setTint(done?0xffffff:0x56659c),this.fit(0,0,'p_circle',130).setTint(done?STICKER[i%6]:0x3d4d86),pic]);if(!done)pic.setTint(0x26315f).setAlpha(.8)
  c.list[1].setInteractive({useHandCursor:true}).on('pointerup',()=>{this.audio.unlock();if(done){this.audio.play('collect');this.tweens.add({targets:c,scale:1.2,duration:120,yoyo:true});this.fx.burst(x,y,'p_star',[0xffe27a,0xffffff],12)}else this.details(a,false)})
 }
 private details(a:Achievement,done:boolean){
  const d=this.dialog(620,430),prize=a.item&&findItem(a.item.cat,a.item.id);d.add(this.fit(-190,-60,a.art,140));d.add(this.text(80,-142,a.name,{size:34,color:'#ffe27a',wrap:380}));d.add(this.text(80,-74,a.hint,{size:26,wrap:380}))
  d.add(this.text(80,-14,done?'Done!':`${Math.min(a.goal,a.value(this.save))} / ${a.goal}`,{size:32}))
  d.add(this.fit(prize?-150:-60,62,'icon_flake',46));d.add(this.text(prize?-104:-14,60,'+'+a.flakes,{size:30}));d.add(this.fit(prize?-34:56,62,'icon_star',46));d.add(this.text(prize?8:98,60,'+'+a.stars,{size:30}));if(prize)d.add(this.fit(110,58,itemArt(a.item!.cat,a.item!.id),86))
  d.add(this.btn(0,152,{w:200,h:78,icon:'icon_check',label:'OK',color:COLORS.green},()=>d.close()))
 }
}
