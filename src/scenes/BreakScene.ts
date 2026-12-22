import {BaseScene} from './BaseScene.ts'
import {Rig} from '../characters/Rig.ts'
import {COLORS} from '../components/ui.ts'
import {WORLDS} from '../config/worlds.ts'
import {services} from '../managers/Services.ts'
/** Shown when the play time chosen by a parent is over. */
export class BreakScene extends BaseScene{
 private rig!:Rig
 constructor(){super('Break')}
 create(){
  this.begin();void this.scenery(WORLDS[0]);this.audio.music(null);this.plate(0,20,820,480,COLORS.navy,'panel')
  this.rig=new Rig(this,-255,200,1.05,this.look);this.text(130,-110,'Time for a break!',{size:50,color:'#ffe27a',shadow:true});this.text(130,0,'You played so well today.\nSee you soon!',{size:32})
  this.btn(130,140,{w:330,h:84,icon:'icon_parent',label:'Play more',color:COLORS.purple},()=>this.parentGate(()=>{services.session.ms=0;this.go('Menu')}))
 }
 update(_:number,dt:number){this.rig?.tick(Math.min(100,dt))}
}
