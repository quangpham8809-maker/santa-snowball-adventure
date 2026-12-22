import {BaseScene} from './BaseScene.ts'
import {loadSmall} from '../art/textures.ts'
import {services} from '../managers/Services.ts'
export class BootScene extends BaseScene{
 constructor(){super('Boot')}
 async create(){
  const label=document.getElementById('loading')
  const e=services.progress.data.equipped,suits=['head','torso','arm','leg','back'].flatMap(p=>[p+'_'+e.characters,p+'_'+e.outfits])
  await loadSmall(this,[...suits,'hat_santahat','hat_'+e.hats,'pet_'+e.pets,'ball_'+e.snowballs],p=>{if(label)label.style.setProperty('--p',Math.min(100,Math.round(p*100))+'%')})
  label?.remove()
  if(services.loadedFrom==='previous')this.registry.set('notice','Your last save was repaired!')
  this.scene.start('Menu')
 }
}
