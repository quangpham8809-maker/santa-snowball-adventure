import {BaseScene} from './BaseScene.ts'
import {Rig} from '../characters/Rig.ts'
import {Pet} from '../characters/Pet.ts'
import {COLORS,wobble} from '../components/ui.ts'
import {WORLDS} from '../config/worlds.ts'
import {sessionOver} from '../managers/Services.ts'
import {worldKeys} from '../art/textures.ts'
export class MenuScene extends BaseScene{
 private rig!:Rig;private pet:Pet|null=null;private dance=6000
 constructor(){super('Menu')}
 create(){
  this.begin();this.keepOnly(worldKeys(WORLDS[this.save.world].id));this.dance=5000
  void this.scenery(WORLDS[this.progress.worldOpen(this.save.world)?this.save.world:0])
  this.audio.music(null)
  if(sessionOver()){this.time.delayedCall(10,()=>this.go('Break'));return}
  const {l,r,t}=this.view,title=this.add.container(0,t+128).setDepth(40)
  title.add([this.text(0,-52,"Santa's",{size:58,color:'#ffe27a',shadow:true,stroke:11}).setAngle(-4),this.text(0,14,'Snowball Adventure',{size:76,shadow:true,stroke:14})])
  const flakes=[[-404,10,46],[402,-6,52],[-150,-74,34],[168,-70,38]].map(([x,y,s])=>this.fit(x,y,'icon_flake',s));title.add(flakes);flakes.forEach((f,i)=>this.tweens.add({targets:f,angle:i%2?360:-360,duration:14000+i*1500,repeat:-1}))
  this.tweens.add({targets:title,y:t+134,duration:1700,yoyo:true,repeat:-1,ease:'Sine.inOut'})
  // the player, who can be tapped
  const x=Math.max(l+190,-470);this.img(x,268,'shadow',1.5);this.rig=new Rig(this,x,262,1.02,this.look);this.pet=this.save.equipped.pets!=='none'?new Pet(this,x+142,274,.92,this.save.equipped.pets):null
  this.add.zone(x,120,250,330).setInteractive({useHandCursor:true}).on('pointerdown',()=>{this.audio.unlock();this.rig.cheer(1700);this.pet?.cheer(1700);this.audio.play(this.look.character==='santa'?'hoho':'cheer');this.fx.confetti(320,-60,22)})
  // big buttons
  const play=this.btn(-120,12,{w:330,h:136,icon:'icon_play',label:'Play',size:58,iconSize:84,color:COLORS.green},()=>this.go('Levels',{world:this.save.world}));wobble(this,play,.025,800)
  this.btn(236,12,{w:330,h:136,icon:'icon_kids',label:'Kids Mode',size:44,iconSize:98,color:COLORS.pink},()=>{const w=this.save.world;this.go('Game',{world:w,level:this.progress.nextLevel(w),mode:'kids'})})
  const small:[string,string,number,string,object][]=[['Choose World','icon_map',COLORS.teal,'Map',{}],['Characters','icon_characters',COLORS.red,'Shop',{cat:'characters'}],['Item Shop','icon_shop',COLORS.yellow,'Shop',{cat:'hats'}],['My Village','icon_village',COLORS.blue,'Village',{}],['Pets','icon_pets',COLORS.purple,'Shop',{cat:'pets'}],['Trophy Room','icon_trophy',COLORS.yellow,'Trophies',{}]]
  small.forEach(([label,icon,color,to,data],i)=>this.btn(-175+(i%3)*234,150+Math.floor(i/3)*122,{w:222,h:110,icon,label,size:28,iconSize:label.length>10?50:62,color},()=>this.go(to,data)))
  this.wallet()
  const y=t+48,chip=this.add.container(l+92,y,[this.plate(0,0,150,58,COLORS.purple,'button'),this.text(0,-3,'Level '+this.progress.level,{size:28})]);chip.setDepth(50)
  this.btn(r-60,this.view.b-60,{w:92,h:88,icon:'icon_settings',color:COLORS.grey,name:'Settings'},()=>this.go('Settings'))
  const a=this.save.audio,sound=this.btn(r-60,this.view.b-160,{w:92,h:88,icon:a.muted?'icon_soundoff':'icon_soundon',color:COLORS.blue,name:'Sound'},()=>{a.muted=!a.muted;this.audio.apply(a);this.progress.changed();sound.icon!.setTexture(a.muted?'icon_soundoff':'icon_soundon')})
  const notice=this.registry.get('notice') as string|undefined;if(notice){this.registry.remove('notice');this.time.delayedCall(500,()=>this.toast(notice,'icon_check'))}
  this.celebrateAchievements()
 }
 update(_:number,delta:number){
  if(!this.rig?.active)return
  const dt=Math.min(100,delta);this.rig.tick(dt);this.pet?.tick(dt);this.dance-=dt
  if(this.dance<0){this.dance=7000+Math.random()*4000;if(Math.random()<.5)this.rig.cheer(1600);else{this.rig.throwBall(1,this.save.equipped.snowballs)}this.pet?.jump()}
 }
}
