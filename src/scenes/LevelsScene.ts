import {BaseScene} from './BaseScene.ts'
import {COLORS} from '../components/ui.ts'
import {WORLDS} from '../config/worlds.ts'
import {LEVELS,LEVELS_PER_WORLD,MODES,modeName,type Mode} from '../config/difficulty.ts'
import {worldKeys} from '../art/textures.ts'
export class LevelsScene extends BaseScene{
 constructor(){super('Levels')}
 create({world=0}:{world?:number}){
  if(!this.progress.worldOpen(world))world=0
  this.begin();const w=WORLDS[world];this.keepOnly(worldKeys(w.id));void this.scenery(w);this.audio.music(w)
  this.header(w.name,'Map');this.wallet()
  let mode=this.progress.bestAllowed(this.save.mode)
  const icons:Record<Mode,string>={kids:'icon_kids',easy:'icon_star',medium:'icon_ball',hard:'icon_target'},colors:Record<Mode,number>={kids:COLORS.pink,easy:COLORS.green,medium:COLORS.yellow,hard:COLORS.red}
  this.plate(0,-108,760,42,COLORS.navy,'card').setAlpha(.75);const note=this.text(0,-109,'',{size:26}),marks:Record<string,Phaser.GameObjects.Image>={}
  const describe=()=>{const m=mode;note.setText(m==='kids'?'60 seconds, never game over, double snowflakes!':`${LEVELS[m].hearts} hearts, 30 seconds .   Best score: ${this.save.bests[m]}`);for(const k of MODES)marks[k]?.setVisible(k===m)}
  MODES.forEach((m,i)=>{const x=-345+i*230,ok=this.progress.allowed(m);const b=this.btn(x,-182,{w:214,h:92,icon:ok?icons[m]:'icon_lock',label:modeName(m),size:32,color:ok?colors[m]:COLORS.grey,name:'mode-'+m},()=>{mode=m;this.save.mode=m;this.progress.changed();describe()}).setEnabled(ok);marks[m]=this.fit(92,-34,'icon_check',52);b.add(marks[m])})
  describe()
  this.plate(0,118,930,350,COLORS.navy,'panel').setAlpha(.82)
  for(let l=0;l<LEVELS_PER_WORLD;l++){
   const x=-365+(l%6)*146,y=42+Math.floor(l/6)*152,open=this.progress.levelOpen(world,l),stars=this.progress.levelStars(world,l),next=open&&!stars
   const b=this.btn(x,y,{w:126,h:128,color:open?(next?COLORS.green:COLORS.blue):COLORS.grey,...(open?{label:String(l+1),size:48}:{icon:'icon_lock',iconSize:62}),name:'level-'+(l+1)},()=>this.go('Game',{world,level:l,mode})).setEnabled(open)
   if(open){b.label!.y=-20;for(let i=0;i<3;i++)b.add(this.fit(-34+i*34,34,i<stars?'icon_star':'icon_starempty',32))}
   if(next)this.tweens.add({targets:b,y:y-7,duration:600,yoyo:true,repeat:-1,ease:'Sine.inOut'})
  }
 }
}
