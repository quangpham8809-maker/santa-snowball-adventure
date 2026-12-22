import Phaser from 'phaser'
import {BaseScene} from './BaseScene.ts'
import {Rig} from '../characters/Rig.ts'
import {WORLDS} from '../config/worlds.ts'
import {LEVELS_PER_WORLD} from '../config/difficulty.ts'
import {loadKeys} from '../art/textures.ts'
/** The animated map with paths between the eight worlds. */
export class MapScene extends BaseScene{
 private rig!:Rig
 constructor(){super('Map')}
 async create(){
  this.begin();this.keepOnly(['mapbg']);this.audio.music(null)
  this.header('Choose World','Menu');this.wallet()
  // the path, with walked parts in gold
  const g=this.add.graphics().setDepth(2),pts=WORLDS.map(w=>w.map)
  for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],curve=new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(a,b),new Phaser.Math.Vector2((a+c)/2+(b<d?40:-40),(b+d)/2),new Phaser.Math.Vector2(c,d)),open=this.progress.worldOpen(i)
   for(const p of curve.getSpacedPoints(9))g.fillStyle(0x35478a,.35).fillCircle(p.x,p.y+3,9).fillStyle(open?0xffc83a:0xb9cbe8).fillCircle(p.x,p.y,8)}
  WORLDS.forEach((w,i)=>this.node(i,w.map[0],w.map[1]))
  const [x,y]=WORLDS[this.save.world].map;this.img(x+64,y+58,'shadow',.6).setDepth(9);this.rig=new Rig(this,x+64,y+56,.36,this.look).setDepth(12)
  await loadKeys(this,['mapbg']);if(!this.sys.isActive())return
  this.img(0,30,'mapbg',Math.max(1,this.view.w/1660,this.view.h/900)).setDepth(-10)
 }
 private node(i:number,x:number,y:number){
  const w=WORLDS[i],open=this.progress.worldOpen(i),c=this.add.container(x,y).setDepth(5),pic=this.img(0,0,'map_'+w.id,.8)
  c.add([this.img(0,72,'shadow',1).setAlpha(.7),pic]);let done=0,stars=0;for(let l=0;l<LEVELS_PER_WORLD;l++){const s=this.progress.levelStars(i,l);stars+=s;if(s)done++}
  if(!open){pic.setTint(0x6b7aa8);c.add(this.fit(0,-14,'icon_lock',62));c.add(this.fit(-22,42,'icon_star',32));c.add(this.text(16,41,String(w.stars),{size:28}))}
  const label=this.text(0,94,w.name,{size:23});c.add(label)
  if(open){c.add(this.fit(-34,122,'icon_star',26));c.add(this.text(14,121,`${stars}/${LEVELS_PER_WORLD*3}`,{size:21}));if(done===LEVELS_PER_WORLD)c.add(this.fit(62,-52,'trophy_gold',50))
   this.tweens.add({targets:c,y:y-7,duration:1300+i*90,yoyo:true,repeat:-1,ease:'Sine.inOut'})}
  pic.setName('world-'+i).setInteractive({useHandCursor:true}).on('pointerup',()=>{
   this.audio.unlock();if(this.busy)return
   if(open){this.audio.play('click');this.save.world=i;this.progress.changed();this.tweens.add({targets:this.rig,x:x+64,y:y+56,duration:420,ease:'Sine.inOut'});this.rig.speed=.6;this.time.delayedCall(430,()=>{this.rig.speed=0;this.go('Levels',{world:i})})}
   else{this.audio.play('nope');this.tweens.add({targets:pic,angle:6,duration:60,yoyo:true,repeat:2,onComplete:()=>pic.setAngle(0)});this.toast(`Collect ${w.stars-this.progress.stars} more stars!`,'icon_star')}
  })
 }
 update(_:number,dt:number){this.rig?.tick(Math.min(100,dt))}
}
