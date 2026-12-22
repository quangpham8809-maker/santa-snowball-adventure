import test from 'node:test'
import assert from 'node:assert/strict'
import {open,PHONE} from './helper.mjs'
// Imitates a phone browser that repaints pages in dark mode: written text and drawn pictures become much darker.
const repaint=()=>{
 window.drawnPictures=0;const P=CanvasRenderingContext2D.prototype
 const dark=c=>{const m=/^#([0-9a-f]{6})$/i.exec(c);if(!m)return c;const n=parseInt(m[1],16);return '#'+[n>>16,n>>8&255,n&255].map(v=>Math.round(v*.68).toString(16).padStart(2,'0')).join('')}
 for(const [name,style] of [['fillText','fillStyle'],['strokeText','strokeStyle']]){const real=P[name];P[name]=function(...a){const c=this[style];this[style]=dark(c);real.apply(this,a);this[style]=c}}
 const draw=P.drawImage;P.drawImage=function(...a){if((a[0].naturalWidth||a[0].width)>10)window.drawnPictures++;const f=this.filter;this.filter='brightness(.5)';draw.apply(this,a);this.filter=f}
}
const look=async before=>{
 const g=await open({...PHONE,colorScheme:'dark',before});try{
  const r=await g.page.evaluate(async()=>{
   const s=game.scene.getScene('Menu'),texts=[],find=l=>{for(const o of l){if(o.type==='Text'&&o.text)texts.push(o);if(o.list)find(o.list)}};find(s.children.list)
   const words=texts.map(t=>{const d=t.context.getImageData(0,0,t.canvas.width,t.canvas.height).data,sum=[0,0,0];let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]===255){n++;for(let k=0;k<3;k++)sum[k]+=d[i+k]}return [t.text,...sum.map(v=>v/Math.max(1,n))]})
   // the same pictures as they are on the graphics chip
   const pixel=(key,u,v)=>new Promise(ok=>{const im=s.add.image(0,0,key).setDepth(1e6).setScale(1),x=game.canvas.width/2,y=game.canvas.height/2;im.setOrigin(u,v);game.renderer.snapshotPixel(x,y,c=>{im.destroy();ok([c.r,c.g,c.b])})})
   return {words,face:await pixel('head_santa',.5,.5),beard:await pixel('head_santa',.5,.86),snow:await pixel('w_village_ground',.5,.95),drawn:window.drawnPictures}
  });assert.deepEqual(g.errors,[]);return r
 }finally{await g.close()}
}
test('a browser that repaints dark pages cannot change the colours of the game',async()=>{
 const [normal,dark]=await Promise.all([look(),look(repaint)])
 assert.equal(dark.drawn,0,'no picture is drawn where the browser could repaint it')
 for(const k of ['face','beard','snow'])assert.deepEqual(dark[k],normal[k],k)
 assert.ok(normal.beard.every(v=>v>200)&&normal.snow.every(v=>v>170),'white is white: '+JSON.stringify(normal))
 assert.equal(dark.words.length,normal.words.length)
 // Letter edges are smoothed a little differently for darker ink. An unrepaired text is about 50 steps off.
 dark.words.forEach(([t,...c],i)=>c.forEach((v,k)=>assert.ok(Math.abs(v-normal.words[i][k+1])<12,t+' has its own colours: '+c+' / '+normal.words[i].slice(1))))
})
