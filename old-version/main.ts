import Phaser from 'phaser'
import {boot} from './play.ts'
class Winter extends Phaser.Scene{
 renderBoard?:()=>void
 create(){
 const surface=this.textures.createCanvas('winter',2200,1440)!
 // Twice the pixels keeps the art sharp on large screens. The game still thinks in 1100 x 720.
 surface.context.scale(2,2)
 this.add.image(1100,720,'winter')
 boot(surface.context,draw=>{this.renderBoard=()=>{draw();surface.refresh()}})
 }
 update(){this.renderBoard?.()}
}
new Phaser.Game({type:Phaser.CANVAS,width:2200,height:1440,parent:'stage',scene:Winter,backgroundColor:'#15284a'})
