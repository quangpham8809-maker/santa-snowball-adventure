import type Phaser from 'phaser'
import {quality} from '../utils/view.ts'
// All pictures are bundled as text inside the game, so nothing is ever downloaded.
const files=import.meta.glob('../assets/art/*.svg',{query:'?raw',import:'default',eager:true}) as Record<string,string>
const art:Record<string,string>={}
for(const [path,svg] of Object.entries(files))art[path.split('/').pop()!.slice(0,-4)]=svg
const isLarge=(k:string)=>/^(w_|mapbg|villageground)/.test(k)
async function raster(scene:Phaser.Scene,key:string){
 if(scene.textures.exists(key))return
 const svg=art[key]
 if(!svg)throw new Error('Missing picture '+key)
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})),img=new Image()
 try{
  img.src=url;await img.decode()
  const s=quality.res,c=document.createElement('canvas');c.width=Math.ceil(img.naturalWidth*s);c.height=Math.ceil(img.naturalHeight*s)
  c.getContext('2d')!.drawImage(img,0,0,c.width,c.height)
  if(!scene.textures.exists(key))scene.textures.addCanvas(key,c)
 }finally{URL.revokeObjectURL(url)}
}
/** Resolves when every small picture is ready. Scenes other than the menu wait for it. */
export let artReady:Promise<void>=Promise.resolve()
export let artDone=false
/** The menu only needs a few pictures, so it opens quickly. The others are prepared while it is shown. */
export async function loadSmall(scene:Phaser.Scene,first:string[],progress:(p:number)=>void){
 const small=Object.keys(art).filter(k=>!isLarge(k)),now=small.filter(k=>/^(icon_|p_|glow|shadow|shieldbubble)/.test(k)||first.some(f=>k===f||k.startsWith(f+'_'))),later=small.filter(k=>!now.includes(k)),load=async(keys:string[],n:number,tick=(_:number)=>{})=>{for(let i=0;i<keys.length;i+=n){await Promise.all(keys.slice(i,i+n).map(k=>raster(scene,k)));tick((i+n)/keys.length)}}
 await load(now,16,progress)
 artReady=load(later,6).then(()=>{artDone=true})
}
export const loadKeys=(scene:Phaser.Scene,keys:string[])=>Promise.all(keys.map(k=>raster(scene,k)))
export const worldKeys=(w:string)=>['sky','mid','ground'].map(l=>`w_${w}_${l}`)
/** Backgrounds are big, so only the one in use stays in memory. */
export function dropLarge(scene:Phaser.Scene,keep:string[]){for(const k of scene.textures.getTextureKeys())if(isLarge(k)&&!keep.includes(k))scene.textures.remove(k)}
/** Draws once into a texture and reuses it. */
export function drawn(scene:Phaser.Scene,key:string,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
 if(!scene.textures.exists(key)){
  const s=quality.res,cv=document.createElement('canvas');cv.width=Math.ceil(w*s);cv.height=Math.ceil(h*s)
  const c=cv.getContext('2d')!;c.scale(s,s);draw(c);scene.textures.addCanvas(key,cv)
 }
 return key
}
