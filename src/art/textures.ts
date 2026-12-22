import type Phaser from 'phaser'
import {quality} from '../utils/view.ts'
import index from '../assets/pictures/index.json'
// All pictures are bundled inside the game, so nothing more is ever downloaded. They are finished pixels made from the
// drawings in assets/art, and go straight to the graphics chip: a browser's dark mode never gets to repaint them.
const files=import.meta.glob('../assets/pictures/*.webp',{query:'?inline',import:'default',eager:true}) as Record<string,string>
const sizes=index.sizes as unknown as Record<string,[number,number]>
const art:Record<string,string>={}
for(const [path,data] of Object.entries(files))art[path.split('/').pop()!.slice(0,-5)]=data
const isLarge=(k:string)=>/^(w_|mapbg|villageground)/.test(k)
/** The simple way, for iPhone and iPad, where nothing repaints the pictures. */
async function drawPicture(scene:Phaser.Scene,key:string,blob:Blob,w:number,h:number){
 const url=URL.createObjectURL(blob),img=new Image()
 try{
  img.src=url;await img.decode()
  const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);c.getContext('2d')!.drawImage(img,0,0,c.width,c.height)
  if(!scene.textures.exists(key))scene.textures.addCanvas(key,c)
 }finally{URL.revokeObjectURL(url)}
}
async function raster(scene:Phaser.Scene,key:string){
 if(scene.textures.exists(key))return
 const data=art[key]
 if(!data)throw new Error('Missing picture '+key)
 const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),ch=>ch.charCodeAt(0)),s=quality.res,[w,h]=sizes[key],blob=new Blob([bytes],{type:'image/webp'})
 if(document.documentElement.classList.contains('ios')||typeof createImageBitmap!=='function')return drawPicture(scene,key,blob,w*s,h*s)
 const bitmap=await createImageBitmap(blob,{resizeWidth:Math.ceil(w*s),resizeHeight:Math.ceil(h*s),resizeQuality:'high'})
 // Handing the bitmap over moves the pixels as they are. Drawing it on a canvas could change the colours.
 const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;c.getContext('bitmaprenderer')!.transferFromImageBitmap(bitmap)
 if(!scene.textures.exists(key))scene.textures.addImage(key,c as unknown as HTMLImageElement)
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
