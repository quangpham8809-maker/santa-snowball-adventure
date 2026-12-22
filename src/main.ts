import Phaser from 'phaser'
import './style.css'
import {services,startServices} from './managers/Services.ts'
import {BASE_H,BASE_W,chooseQuality,quality} from './utils/view.ts'
import {artDone} from './art/textures.ts'
import {keepTextColors} from './art/trueColors.ts'
import {BootScene} from './scenes/BootScene.ts'
import {MenuScene} from './scenes/MenuScene.ts'
import {MapScene} from './scenes/MapScene.ts'
import {LevelsScene} from './scenes/LevelsScene.ts'
import {GameScene} from './scenes/GameScene.ts'
import {ShopScene} from './scenes/ShopScene.ts'
import {VillageScene} from './scenes/VillageScene.ts'
import {TrophyScene} from './scenes/TrophyScene.ts'
import {ParentScene,SettingsScene} from './scenes/SettingsScene.ts'
import {BreakScene} from './scenes/BreakScene.ts'
async function start(){
 await startServices();chooseQuality(services.progress.data.effects==='reduced')
 try{await document.fonts.load('600 30px Fredoka')}catch{/* the fallback font is fine */}
 keepTextColors()
 const game=new Phaser.Game({
  type:Phaser.AUTO,parent:'stage',backgroundColor:'#2b2459',width:BASE_W*quality.res,height:BASE_H*quality.res,
  scale:{mode:Phaser.Scale.EXPAND,autoCenter:Phaser.Scale.CENTER_BOTH},
  // Four fingers: walk, throw, duck and one extra.
  input:{activePointers:4},audio:{noAudio:true},banner:false,disableContextMenu:true,
  render:{antialias:true,powerPreference:'default'},
  scene:[BootScene,MenuScene,MapScene,LevelsScene,GameScene,ShopScene,VillageScene,TrophyScene,SettingsScene,ParentScene,BreakScene]
 })
 // Silence in the background. The round itself also pauses and waits for the player, see GameScene.
 document.addEventListener('visibilitychange',()=>services.audio.setHidden(document.hidden))
 window.addEventListener('pointerdown',()=>services.audio.unlock(),{capture:true})
 // Phones report the new size a little late when they are turned or when the address bar moves, so measure again.
 const measure=()=>{for(const ms of [60,350,1000])setTimeout(()=>game.scale.refresh(),ms)}
 window.addEventListener('orientationchange',measure);window.addEventListener('pageshow',measure);window.visualViewport?.addEventListener('resize',measure)
 // Stops zooming and page movements while playing. Text boxes still work.
 const stop=(e:Event)=>{if(!(e.target as HTMLElement).closest?.('.copybox'))e.preventDefault()}
 for(const n of ['touchmove','gesturestart','dblclick','wheel'])document.addEventListener(n,stop,{passive:false})
 if(import.meta.env.MODE!=='production')Object.assign(window,{game,services,quality,artLoaded:()=>artDone})
}
void start()
