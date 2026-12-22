import Phaser from 'phaser'
import {FONT,INK,hex} from '../utils/view.ts'
// Some phone browsers (Samsung Internet above all) recolour drawings and canvas text by themselves in dark mode, and
// pages cannot switch that off. Pictures are therefore shipped as finished pixels. Text is checked here: if the
// browser changes a colour, the finished text gets its right colours back, pixel by pixel.
type RGB=[number,number,number]
const seen=new Map<string,RGB>()
const parse=(c:string):RGB=>{const n=parseInt(c.slice(1),16);return [n>>16,n>>8&255,n&255]}
const far=(a:RGB,b:RGB)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
/** The colour that really appears when this browser writes text in the given colour. */
function shown(color:string,stroke:boolean):RGB{
 const key=color+stroke,known=seen.get(key);if(known)return known
 const cv=document.createElement('canvas');cv.width=cv.height=64
 const c=cv.getContext('2d')!;c.font='600 80px '+FONT;c.textBaseline='middle';c.textAlign='center'
 if(stroke){c.strokeStyle=color;c.lineWidth=16;c.strokeText('H',32,32)}else{c.fillStyle=color;c.fillText('H',32,32)}
 const d=c.getImageData(0,0,64,64).data,count=new Map<number,number>();let best=-1,most=0
 for(let i=0;i<d.length;i+=4)if(d[i+3]===255){const k=d[i]<<16|d[i+1]<<8|d[i+2],n=(count.get(k)??0)+1;count.set(k,n);if(n>most){most=n;best=k}}
 const rgb:RGB=best<0?parse(color):[best>>16,best>>8&255,best&255];seen.set(key,rgb);return rgb
}
/** True when the browser changes the colours of text. */
export const recoloured=()=>(['#ffffff','#ffe27a',hex(INK)] as const).some(c=>far(shown(c,false),parse(c))>6||far(shown(c,true),parse(c))>6)
function repair(t:Phaser.GameObjects.Text){
 const {width:w,height:h}=t.canvas,style=t.style,fill=String(style.color),edge=style.strokeThickness?String(style.stroke):fill
 if(!w||!h||!/^#[0-9a-f]{6}$/i.test(fill)||!/^#[0-9a-f]{6}$/i.test(edge))return
 const a=shown(edge,true),b=shown(fill,false),A=parse(edge),B=parse(fill),v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],len=v[0]*v[0]+v[1]*v[1]+v[2]*v[2]
 const img=t.context.getImageData(0,0,w,h),d=img.data
 for(let i=0;i<d.length;i+=4){
  if(!d[i+3])continue
  // How far this pixel is on the way from the outline to the letter.
  const k=len?Math.max(0,Math.min(1,((d[i]-a[0])*v[0]+(d[i+1]-a[1])*v[1]+(d[i+2]-a[2])*v[2])/len)):1
  for(let n=0;n<3;n++)d[i+n]=A[n]+(B[n]-A[n])*k
 }
 t.context.putImageData(img,0,0)
 const r=t.scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer
 if(r.gl)t.frame.source.glTexture=r.canvasToTexture(t.canvas,t.frame.source.glTexture!,true)
}
/** Call once when the font is ready. Does nothing in browsers that leave the colours alone. */
export function keepTextColors(){
 if(!recoloured())return false
 const p=Phaser.GameObjects.Text.prototype as unknown as {updateText(this:Phaser.GameObjects.Text):Phaser.GameObjects.Text},draw=p.updateText
 p.updateText=function(){draw.call(this);repair(this);return this}
 return true
}
