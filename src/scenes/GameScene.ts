import Phaser from 'phaser'
import {BaseScene} from './BaseScene.ts'
import {Rig,STYLE} from '../characters/Rig.ts'
import {Pet} from '../characters/Pet.ts'
import {HudBar} from '../components/HudBar.ts'
import {TouchControls} from '../components/TouchControls.ts'
import {COLORS,wobble} from '../components/ui.ts'
import {PARTY} from '../components/Fx.ts'
import {WORLDS,type World} from '../config/worlds.ts'
import {BALLS} from '../config/ballStyles.ts'
import {LEVELS_PER_WORLD,roundConfig,starsFor,type Mode} from '../config/difficulty.ts'
import {POWERS,type Power} from '../config/powerups.ts'
import {BANKS,GROUND_Y,PLAYER_LIMIT,PLAYER_Y,Round,type RoundEvent} from '../systems/Round.ts'
import {services,sessionOver} from '../managers/Services.ts'
import {clamp,pick,quality} from '../utils/view.ts'
import {worldKeys} from '../art/textures.ts'
const PRAISE=['Amazing!','Great throw!','Well done!','Fantastic!',"You're a superstar!",'Ho Ho Ho!','Excellent!','Magical!']
interface Flying{img:Phaser.GameObjects.Image,t:number,dur:number,x0:number,y0:number,x1:number,y1:number,s0:number,s1:number,arc:number,style:(typeof BALLS)[string],land?:(x:number,y:number)=>void}
interface Ghost{img:Phaser.GameObjects.Image,t:number,bank:number,x:number,active:boolean}
export interface GameData{world:number,level:number,mode:Mode,round?:Round}
export class GameScene extends BaseScene{
 round!:Round;private world!:World;private info!:GameData
 private player!:Rig;private pet:Pet|null=null;private hud!:HudBar;private touch!:TouchControls
 private foe!:Phaser.GameObjects.Image;private ghosts:Ghost[]=[];private balls:Flying[]=[];private spare:Phaser.GameObjects.Image[]=[]
 private presentBox:Phaser.GameObjects.Container|null=null;private presentId=0;private pickups=new Map<number,Phaser.GameObjects.Image>()
 private shift:(x:number)=>void=()=>{};private keys=new Set<string>()
 paused=false;private started=false;private done=false;private pauseBox:{close():void}|null=null
 private bubble!:Phaser.GameObjects.Image;private aura!:Phaser.GameObjects.Image;private warnBox!:Phaser.GameObjects.Container
 private ready=false;private lastSecond=0;private slow=0;private frames=0
 constructor(){super('Game')}
 async create(data:GameData){
  this.begin();this.ready=this.started=this.done=this.paused=false;this.pauseBox=null;data.mode=this.progress.bestAllowed(data.mode);this.info={world:data.world,level:data.level,mode:data.mode};this.world=WORLDS[data.world]
  this.ghosts=[];this.balls=[];this.spare=[];this.presentBox=null;this.pickups=new Map();this.keys=new Set();this.praiseText=null;this.lastSecond=0;this.slow=this.frames=0
  this.save.mode=data.mode;this.save.world=data.world;this.progress.changed()
  this.keepOnly(worldKeys(this.world.id))
  const kept=data.round;this.round=kept??new Round(roundConfig(data.mode,data.world,data.level,this.save.parent.autoDuck))
  const e=this.edges()
  this.add.zone(0,0,e.r*2,e.b*2).setDepth(0).setInteractive({cursor:'crosshair'}).on('pointerdown',(p:Phaser.Input.Pointer)=>{if(p.button!==0||!this.canPlay())return;if(this.touch.isGround(p.worldX,p.worldY))this.touch.walk(p);else this.throwAt(p.worldX,p.worldY)})
  BANKS.forEach(([x,y],i)=>this.img(x,y+50,'bank_'+this.world.id).setDepth(i<3?11:21))
  this.foe=this.img(0,0,'foe_'+this.world.id).setOrigin(.5,0).setVisible(false)
  for(let i=0;i<3;i++)this.ghosts.push({img:this.img(0,0,'foe_'+this.world.id).setOrigin(.5,0).setVisible(false),t:0,bank:0,x:0,active:false})
  this.img(0,PLAYER_Y,'shadow',.9).setDepth(29).setName('playerShadow')
  this.aura=this.img(0,0,'glow',1).setDepth(28).setVisible(false).setBlendMode(Phaser.BlendModes.ADD)
  this.player=new Rig(this,0,PLAYER_Y,.64,this.look).setDepth(40)
  this.bubble=this.img(0,0,'shieldbubble',.95).setDepth(45).setVisible(false)
  if(this.save.equipped.pets!=='none')this.pet=new Pet(this,-120,PLAYER_Y+8,.6,this.save.equipped.pets).setDepth(39);else this.pet=null
  this.hud=new HudBar(this,this.round);this.touch=new TouchControls(this,()=>this.duck())
  this.btn(this.view.r-54,this.view.t+46,{w:84,h:74,icon:'icon_pause',color:COLORS.blue,name:'Pause'},()=>this.pause()).setDepth(610)
  this.warnBox=this.add.container(0,0,[this.fit(0,30,'icon_duck',54),this.text(0,-14,'Duck!',{size:38,color:'#ffe27a'})]).setDepth(300).setVisible(false)
  this.controls()
  const s=await this.scenery(this.world);if(!s||this.scene.key!=='Game')return
  this.shift=s.shift;this.audio.music(this.world);this.ready=true
  if(kept){this.started=true;this.pause()}else if(this.save.stats.rounds<2)this.howTo();else this.readyGo()
 }
 /** A new window size keeps the round, paused, and only draws everything again. */
 protected resized(){if(this.done)this.scene.start('Levels',{world:this.info.world});else this.scene.restart({...this.info,round:this.round.live?this.round:undefined})}
 private controls(){
  const kb=this.input.keyboard!
  kb.on('keydown',(e:KeyboardEvent)=>{
   this.audio.unlock()
   if(e.code==='Escape'&&!e.repeat){if(this.paused)this.resume();else this.pause()}
   if(e.code==='KeyM'&&!e.repeat){const a=this.save.audio;a.muted=!a.muted;this.audio.apply(a);this.progress.changed()}
   if(e.code==='Space'){e.preventDefault();if(!e.repeat)this.duck()}
   if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)){this.keys.add(e.code);this.touch.release()}
  })
  kb.on('keyup',(e:KeyboardEvent)=>this.keys.delete(e.code))
  const blur=()=>{this.keys.clear();this.touch.release()},hide=()=>{if(document.hidden){blur();this.pause()}}
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',hide);this.onAndroidBack(()=>{if(this.paused)this.resume();else this.pause()})
  this.events.once('shutdown',()=>{window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',hide)})
 }
 // ---- before the round
 private howTo(){
  const d=this.dialog(820,470,COLORS.blue),duck=!this.round.cfg.autoDuck
  d.add(this.text(0,-178,'How to play',{size:46,shadow:true}))
  const steps:[string,string,string][]=[['foe_'+this.world.id,'icon_hand','Tap your friend!'],['icon_move','icon_hand','Tap snow to walk!'],duck?['icon_duck','ball_classic','Duck!']:['icon_present','icon_hand','Tap presents!']]
  steps.forEach(([a,b,s],i)=>{const x=-256+i*256;d.add(this.plate(x,-30,232,214,COLORS.navy,'card'));d.add(this.fit(x-14,-52,a,124));const h=d.add(this.fit(x+52,-12,b,74));this.tweens.add({targets:h,y:-26,duration:520,yoyo:true,repeat:-1,ease:'Sine.inOut'});d.add(this.text(x,50,s,{size:25,wrap:220}))})
  d.add(this.btn(0,152,{w:270,h:98,icon:'icon_play',label:'Go!',size:42,color:COLORS.green,name:'Go'},()=>{d.close();this.readyGo()}))
 }
 private readyGo(){
  const t=this.text(0,-60,'Ready?',{size:92,shadow:true}).setDepth(850).setScale(.4);this.tweens.add({targets:t,scale:1,duration:260,ease:'Back.out'})
  this.time.delayedCall(750,()=>{t.setText('Go!').setScale(1.25);this.audio.play('start');this.tweens.add({targets:t,scale:1.6,alpha:0,duration:500,delay:200,onComplete:()=>t.destroy()});this.round.start();this.started=true;if(document.hidden)this.pause()})
 }
 // ---- the player's actions
 private canPlay(){return this.ready&&this.started&&!this.paused&&!this.done}
 duck(){
  if(!this.canPlay()||!this.round.duck())return
  const ms=this.round.ducked?this.round.until-this.round.t+160:460;this.player.duck(ms);this.pet?.duck(ms)
 }
 throwAt(x:number,y:number){
  if(!this.canPlay())return
  const sway=this.round.sway(),shot=this.round.shoot(x,y)
  if(!shot)return
  const r=this.round,rapid=r.has('rapid'),style=BALLS[this.save.equipped.snowballs]??BALLS.classic,dur=rapid?130:225
  this.player.throwBall(x-this.player.x,this.save.equipped.snowballs);this.audio.play('throw',.05)
  const st=STYLE[this.player.look.character];if(Math.random()<.5)this.fx.burst(this.player.x+this.player.aim*44,PLAYER_Y-150,st.fx,st.colors,4)
  const aims=r.has('triple')?[x,x-120,x+120]:[x]
  let ghost:Ghost|undefined
  if(shot.kind==='hit'){
   const [bx,by]=BANKS[shot.bank]
   // The ball that counts flies to the friend that was hit.
   if(aims.length>1&&Math.abs(x-bx)>140)aims.reverse()
   ghost=this.ghosts.find(g=>!g.active)??this.ghosts[0];Object.assign(ghost,{active:true,t:0,bank:shot.bank,x:bx+sway});ghost.img.setTexture('foe_'+this.world.id);this.drawFoe(ghost.img,ghost.x,by,0,shot.bank)
  }
  aims.forEach((ax,i)=>this.fly(this.player.hand(),[ax,y],dur,style,(hx,hy)=>{
   this.fx.burst(hx,hy,style.hit,r.has('rainbow')?PARTY:style.colors,i?6:12)
   if(i)return
   if(shot.kind==='hit'&&ghost){
    ghost.t=1e-3;ghost.img.setTexture('foe_'+this.world.id+'_hit');this.pop(hx,hy-50,'+'+shot.points,'#8dffc9');this.flakeFly(hx,hy,shot.flakes)
    this.pet?.jump();this.praise()
   }else if(shot.kind==='present')this.openPresent(hx,hy,shot.power!,shot.flakes)
   else if(shot.kind==='pickup'){this.audio.play('collect');this.flakeFly(hx,hy,shot.flakes)}
   else if(shot.points<0)this.pop(hx,hy-30,String(shot.points),'#ffb3a8')
  },(style.size??1)*(r.has('giant')?1.9:1),60))
  const land=dur/1000+.06
  if(shot.kind==='hit'){this.audio.play('hit',land);this.audio.worldHit(this.world.hit,land);this.audio.vibrate(18)}else if(shot.kind==='miss')this.audio.play('miss',land)
 }
 private fly([x0,y0]:[number,number],[x1,y1]:[number,number],dur:number,style:Flying['style'],land:Flying['land'],size=1,wait=0,ball=this.save.equipped.snowballs,back=false){
  const img=this.spare.pop()??this.img(0,0,'ball_classic');img.setTexture('ball_'+ball).setVisible(false).setDepth(back?46:200).setAlpha(1)
  this.balls.push({img,t:-wait,dur,x0,y0,x1,y1,s0:(back?.25:.42)*size,s1:(back?.8:.28)*size,arc:back?60:85,style,land})
 }
 private praise(){
  const r=this.round,kids=r.cfg.mode==='kids'
  if(r.streak>0&&(r.streak%5===0||(kids&&Math.random()<.35))){
   this.praiseText?.destroy();const t=this.praiseText=this.text(0,-190,pick(PRAISE),{size:58,color:'#ffe27a',shadow:true}).setDepth(640).setScale(.3).setAngle(-4)
   this.tweens.add({targets:t,scale:1,duration:240,ease:'Back.out'});this.tweens.add({targets:t,alpha:0,y:-240,delay:850,duration:300,onComplete:()=>{if(this.praiseText===t)this.praiseText=null;t.destroy()}})
   if(r.streak%5===0){this.fx.confetti(900,-220,26);this.audio.encourage(this.player.look.character==='santa')}
  }
 }
 private pop(x:number,y:number,s:string,color:string){const t=this.text(x,Math.max(y,this.view.t+130),s,{size:46,color:'#ffffff',stroke:9}).setDepth(630).setTint(Number('0x'+color.slice(1)));this.tweens.add({targets:t,y:t.y-64,alpha:{from:1,to:0},duration:850,ease:'Quad.out',onComplete:()=>t.destroy()})}
 private flakeFly(x:number,y:number,n:number){
  const [tx,ty]=this.hud.flakeSpot()
  for(let i=0;i<Math.min(n,5);i++){const f=this.fit(x,y,'icon_flake',38).setDepth(620);this.tweens.add({targets:f,x:tx,y:ty,scale:f.scale*.6,delay:i*70,duration:560,ease:'Quad.in',onComplete:()=>f.destroy()})}
 }
 private openPresent(x:number,y:number,p:Power,flakes:number){
  this.audio.play('power');this.audio.vibrate([20,40,20]);this.fx.burst(x,y,'p_star',PARTY,22);this.fx.burst(x,y,'p_paper',PARTY,12)
  const c=this.add.container(x,y,[this.fit(0,0,'icon_power_'+p,130),this.text(0,92,POWERS[p].name,{size:40,color:'#ffe27a',shadow:true})]).setDepth(640).setScale(.2)
  this.tweens.add({targets:c,scale:1,x:x*.4,y:-60,duration:320,ease:'Back.out'});this.tweens.add({targets:c,scale:.3,alpha:0,x:this.view.l+60,y:this.view.t+124,delay:950,duration:320,ease:'Quad.in',onComplete:()=>c.destroy()})
  if(flakes)this.flakeFly(x,y,flakes)
  this.pet?.jump()
 }
 // ---- what the rules report
 private react(e:RoundEvent){
  const r=this.round,kids=r.cfg.mode==='kids'
  switch(e.type){
   case 'warn':if(kids){if(!r.cfg.autoDuck)this.audio.play('present')}else this.audio.play('warn');break
   case 'autoduck':{const ms=r.until-r.t+260;this.player.duck(ms);this.pet?.duck(ms);break}
   case 'attack':case 'safe':{
    const [bx,by]=BANKS[this.lastBank],safe=e.type==='safe',blocked=r.has('shield'),px=this.player.x
    if(safe){this.player.duck(330);this.pet?.duck(330)}
    this.fly([bx,by-70],[safe?px*1.15:px,safe?PLAYER_Y-190:PLAYER_Y-130],safe?300:225,BALLS.classic,(hx,hy)=>{
     if(safe){this.audio.play('safe');this.pop(px,PLAYER_Y-230,'Safe!','#8dffc9');this.fx.burst(hx,hy+60,'p_circle',[0xffffff],8);return}
     this.fx.burst(hx,hy,'p_circle',[0xffffff,0xd8ecff],16)
     if(blocked){this.audio.play('safe');this.fx.burst(hx,hy,'p_spark',[0x8fe4ff,0xffffff],12);this.pop(hx,hy-90,'Blocked!','#9fe8ff');return}
     this.player.hurt();this.audio.vibrate(35)
     if(kids){this.audio.play('miss');this.pop(hx,hy-100,pick(['Oops!','Splat!','Hihi!','Brrr!']),'#ffffff')}
     else{this.audio.play('hurt');this.cameras.main.shake(160,.004);this.pop(hx,hy-100,'Ouch!','#ffb3a8')}
    },1,0,'classic',true);break}
   case 'collect':this.audio.play('collect');this.flakeFly(this.player.x,PLAYER_Y-120,e.amount);this.fx.burst(this.player.x,PLAYER_Y-110,'p_flake',[0xffffff,0x9fe4ff],8);break
   case 'present':this.audio.play('present');break
   case 'powerEnd':this.audio.play('powerEnd');break
   case 'time':case 'knockout':this.finish(e.type==='knockout');break
  }
 }
 private lastBank=0;private praiseText:Phaser.GameObjects.Text|null=null
 update(_:number,delta:number){
  const dt=Math.min(100,delta)
  if(!this.ready||this.paused)return
  const r=this.round
  if(this.canPlay()){
   services.session.ms+=dt
   const axis=clamp(this.touch.axis(this.player.x,dt*.49)+Number(this.keys.has('KeyD')||this.keys.has('ArrowRight'))-Number(this.keys.has('KeyA')||this.keys.has('ArrowLeft')),-1,1),old=this.player.x
   this.player.x=clamp(old+axis*dt*.49,-PLAYER_LIMIT,PLAYER_LIMIT);this.player.speed=(this.player.x-old)/dt*2
   this.lastBank=r.bank;for(const e of r.update(dt,this.player.x)){this.react(e);if(e.type==='move')this.lastBank=r.bank}
   const sec=Math.ceil(r.left/1000);if(r.cfg.mode!=='kids'&&r.live&&sec<=5&&sec!==this.lastSecond){this.lastSecond=sec;this.audio.play('tick')}
   this.watchSpeed(delta)
  }else this.player.speed=0
  this.player.tick(dt);if(this.pet){this.pet.side=this.player.speed>.05?-1:this.player.speed<-.05?1:this.pet.side;this.pet.follow(clamp(this.player.x+this.pet.side*112,-470,470),dt);this.pet.tick(dt)}
  this.shift(this.player.x);this.draw(dt)
 }
 /** Turns off heavy effects by itself on slow devices. */
 private watchSpeed(delta:number){this.frames++;if(delta>30)this.slow++;if(this.frames>=300){if(this.slow>150&&!quality.reduced)quality.reduced=true;this.frames=this.slow=0}}
 private drawFoe(img:Phaser.GameObjects.Image,x:number,by:number,drop:number,bank:number){
  const k=.92/quality.res,top=by-150+drop,visible=Math.max(0,by+52-top)/.92
  img.setPosition(x,top).setScale(k).setDepth(bank<3?10:20).setVisible(visible>4).setCrop(0,0,img.width,visible*quality.res)
 }
 private draw(dt:number){
  const r=this.round,t=r.t
  if(r.live){
   const [bx,by]=BANKS[r.bank],rise=Math.max(0,(r.ready-t)/150)**2*175,frozen=r.has('freeze')
   this.drawFoe(this.foe,bx+r.sway(),by,rise+(frozen?0:Math.sin(t/260)*2.5),r.bank);this.foe.setRotation(frozen?0:Math.sin(t/390)*.025).setTint(frozen?0x9fdcff:0xffffff)
   const warn=r.warning&&!frozen
   this.warnBox.setVisible(warn&&!r.ducked).setPosition(bx+r.sway(),Math.max(by-190,this.view.t+150)+Math.sin(t/90)*5);this.touch.duckButton.setAngle(warn&&!r.ducked?Math.sin(t/60)*4:0)
  }else{this.foe.setVisible(false);this.warnBox.setVisible(false)}
  for(const g of this.ghosts){if(!g.active)continue
   if(g.t>0)g.t+=dt
   const [,by]=BANKS[g.bank],drop=Math.max(0,(g.t-190)/210)**2*175;this.drawFoe(g.img,g.x,by,drop,g.bank);g.img.setRotation(g.t?Math.sin(g.t/28)*.07:0)
   if(g.t>420){g.active=false;g.img.setVisible(false)}
  }
  this.balls=this.balls.filter(b=>{
   b.t+=dt;if(b.t<0)return true
   const u=Math.min(1,b.t/b.dur),x=b.x0+(b.x1-b.x0)*u,y=b.y0+(b.y1-b.y0)*u-b.arc*Math.sin(u*Math.PI)
   b.img.setVisible(true).setPosition(x,y).setScale((b.s0+(b.s1-b.s0)*u)/quality.res).setRotation(b.t/90*(b.style.spin??.2))
   this.fx.trail(x,y,b.style.trail,r.has('rainbow')?PARTY:b.style.colors)
   if(u<1)return true
   b.img.setVisible(false);this.spare.push(b.img);b.land?.(b.x1,b.y1);return false
  })
  // presents on parachutes
  const p=r.present
  if(this.presentBox&&(!p||p.id!==this.presentId)){const c=this.presentBox;this.presentBox=null;this.tweens.add({targets:c,alpha:0,scale:.5,duration:160,onComplete:()=>c.destroy()})}
  if(p&&!this.presentBox){const gold=p.power==='golden';this.presentId=p.id;this.presentBox=this.add.container(p.x,p.y,[this.img(0,0,'glow',.62).setTint(0xffe27a).setAlpha(.7),this.img(0,-72,'parachute',.8),this.img(0,0,gold?'present_gold':'present',.78)]).setDepth(150)}
  if(p&&this.presentBox){const age=t-p.born,left=p.until-t;this.presentBox.setPosition(p.x+Math.sin(t/500)*7,p.y-Math.max(0,1-age/600)**2*380+Math.sin(t/330)*6).setRotation(Math.sin(t/480)*.07).setAlpha(left<1200?.55+.45*Math.sin(t/110):1)}
  // falling snowflakes
  for(const [id,i] of this.pickups)if(!r.pickups.some(f=>f.id===id)){i.destroy();this.pickups.delete(id)}
  for(const f of r.pickups){let i=this.pickups.get(f.id);if(!i){i=this.fit(f.x,f.y,'icon_flake',56).setDepth(35);this.pickups.set(f.id,i)}i.setPosition(f.x,f.y+(f.y>=GROUND_Y-21?Math.sin(t/250)*4:0)).setRotation(t/900).setAlpha(f.until-t<1500?.6+.4*Math.sin(t/100):1)}
  // effects around the player
  const px=this.player.x,mid=PLAYER_Y-95;(this.children.getByName('playerShadow') as Phaser.GameObjects.Image).setX(px)
  this.bubble.setVisible(r.has('shield')).setPosition(px,mid).setAngle(Math.sin(t/300)*4)
  const glow=(['rainbow','magnet','double','rapid','giant','triple'] as Power[]).find(e=>r.has(e));this.aura.setVisible(!!glow).setPosition(px,mid)
  if(glow){this.aura.setTint(glow==='rainbow'?PARTY[Math.floor(t/180)%PARTY.length]:POWERS[glow].color).setAlpha(.55+.15*Math.sin(t/160));if(glow==='rainbow'&&Math.random()<.25)this.fx.trail(px+(Math.random()-.5)*110,mid+(Math.random()-.5)*150,'p_star',PARTY)}
  this.hud.update(r.score?starsFor(r.cfg,r.score):0)
 }
 // ---- pause and end
 pause(){
  if(this.done||this.paused||!this.started)return
  this.paused=true;this.keys.clear();this.touch.release()
  const d=this.dialog(560,430);this.pauseBox=d
  d.add(this.text(0,-158,'Paused',{size:52,shadow:true}))
  d.add(this.btn(0,-54,{w:360,h:108,icon:'icon_play',label:'Resume',size:42,color:COLORS.green,name:'Resume'},()=>this.resume()))
  d.add(this.btn(-150,88,{w:130,h:120,icon:'icon_home',label:'Home',vertical:true,size:24,iconSize:58,color:COLORS.blue},()=>this.go('Menu')))
  d.add(this.btn(0,88,{w:130,h:120,icon:'icon_retry',label:'Restart',vertical:true,size:24,iconSize:58,color:COLORS.yellow},()=>this.go('Game',this.info)))
  const a=this.save.audio,s=d.add(this.btn(150,88,{w:130,h:120,icon:a.muted?'icon_soundoff':'icon_soundon',label:'Sound',vertical:true,size:24,iconSize:58,color:COLORS.purple},()=>{a.muted=!a.muted;this.audio.apply(a);this.progress.changed();s.icon!.setTexture(a.muted?'icon_soundoff':'icon_soundon')}))
 }
 resume(){if(!this.paused)return;this.paused=false;this.pauseBox?.close();this.pauseBox=null}
 private finish(knocked:boolean){
  this.done=true;this.touch.setVisible(false);const result=this.progress.finishRound(this.round,this.info.world,this.info.level)!,kids=this.info.mode==='kids',good=kids||result.stars>0
  this.audio.play(good?'win':'lose',.35);this.player.cheer(knocked&&!kids?0:4000);this.pet?.cheer(4000)
  if(good){this.fx.confetti(this.view.w,this.view.t+60,90);this.time.delayedCall(700,()=>this.fx.confetti(this.view.w,this.view.t+60,60));const st=STYLE[this.player.look.character];this.fx.burst(this.player.x,PLAYER_Y-130,st.fx,st.colors,24)}
  this.time.delayedCall(1500,()=>this.results(result,good,knocked))
 }
 private results(res:{stars:number,newStars:number,flakes:number,best:boolean},good:boolean,knocked:boolean){
  const kids=this.info.mode==='kids',d=this.dialog(860,520,COLORS.navy)
  const title=kids?pick(['Amazing!','Fantastic!',"You're a superstar!",'Magical!','Well done!','Excellent!']):good?(res.stars===3?'Perfect!':'Well done!'):'Good try!'
  d.add(this.text(110,-196,title,{size:54,color:'#ffe27a',shadow:true,stroke:9}))
  d.add(this.img(-268,56,'glow',1.7).setTint(0x9fc4ff).setAlpha(.5));d.add(this.img(-268,150,'shadow',1.2))
  const rig=new Rig(this,-268,146,.86,this.look);rig.cheer(1e9);d.add(rig);const pet=this.save.equipped.pets!=='none'?new Pet(this,-370,166,.72,this.save.equipped.pets):null;if(pet){pet.cheer(1e9);d.add(pet)}
  const spin=(_:number,dt:number)=>{rig.tick(dt);pet?.tick(dt)};this.events.on('update',spin);this.events.once('shutdown',()=>this.events.off('update',spin))
  for(let i=0;i<3;i++){d.add(this.fit(0+i*112,-92-(i===1?14:0),'icon_starempty',100));if(i<res.stars)this.time.delayedCall(350+i*330,()=>{if(this.busy)return;const s=d.add(this.fit(i*112,-92-(i===1?14:0),'icon_star',100)),k=s.scale;s.setScale(k*2.2);this.tweens.add({targets:s,scale:k,duration:240,ease:'Back.out'});this.audio.play('star');this.fx.burst(i*112,-92,'p_star',[0xffe27a,0xffffff],10)})}
  d.add(this.fit(-36,24,'icon_ball',52));d.add(this.text(2,22,String(this.round.score),{size:42}).setOrigin(0,.5));d.add(this.fit(158,24,'icon_flake',56));d.add(this.text(198,22,'+'+res.flakes,{size:42}).setOrigin(0,.5))
  d.add(this.text(110,82,res.best&&this.round.score?'New record!':kids?'You did a great job!':good?'You are getting better and better!':knocked?'Remember to duck. You can do it!':`Get ${this.round.cfg.goals[0]} points for a star!`,{size:27}))
  const again=()=>this.leave('Game',this.info),last=this.info.level===LEVELS_PER_WORLD-1,open=this.progress.levelStars(this.info.world,this.info.level)>0&&!last
  d.add(this.btn(-56,172,{w:120,h:106,icon:'icon_home',color:COLORS.blue,name:'Home'},()=>this.leave('Menu')));d.add(this.btn(76,172,{w:120,h:106,icon:'icon_retry',color:COLORS.yellow,name:'Again'},again))
  const next=d.add(this.btn(248,172,{w:200,h:106,icon:open?'icon_play':'icon_map',label:open?'Next':'Map',size:36,color:COLORS.green,name:'Next'},()=>open?this.leave('Game',{...this.info,level:this.info.level+1}):this.leave('Map')))
  wobble(this,next,.05,600);this.celebrateAchievements()
  const w=WORLDS.findIndex((_,i)=>this.progress.stars>=WORLDS[i].stars&&this.progress.stars-res.newStars<WORLDS[i].stars);if(w>0)this.time.delayedCall(1300,()=>this.toast('New world: '+WORLDS[w].name+'!','map_'+WORLDS[w].id))
 }
 private leave(scene:string,data:object={}){if(sessionOver())this.go('Break');else this.go(scene,data)}
}
