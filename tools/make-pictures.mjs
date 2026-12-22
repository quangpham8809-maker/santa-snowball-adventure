// Turns the drawings in src/assets/art into finished pictures in src/assets/pictures: node tools/make-pictures.mjs
// The game only shows finished pictures. Some browsers recolour drawings (SVG) in dark mode, but never decoded pictures.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
const FROM='src/assets/art/',TO='src/assets/pictures/',names=fs.readdirSync(FROM).filter(f=>f.endsWith('.svg')).map(f=>f.slice(0,-4)).sort()
fs.mkdirSync(TO,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true}),sizes={}
const work=names.slice()
await Promise.all([1,2,3].map(async()=>{
 const page=await browser.newPage()
 for(let name;(name=work.pop());){
  const svg=fs.readFileSync(FROM+name+'.svg','utf8'),large=/^(w_|mapbg|villageground)/.test(name)
  const r=await page.evaluate(async([svg,scale,q])=>{const i=new Image();i.src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));await i.decode();const c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*scale);c.height=Math.round(i.naturalHeight*scale);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return {w:i.naturalWidth,h:i.naturalHeight,url:c.toDataURL('image/webp',q)}},[svg,large?1.2:1.6,large?.8:.82])
  fs.writeFileSync(TO+name+'.webp',Buffer.from(r.url.split(',')[1],'base64'));sizes[name]=[r.w,r.h]
 }
}))
await browser.close()
for(const f of fs.readdirSync(TO))if(f.endsWith('.webp')&&!names.includes(f.slice(0,-5)))fs.unlinkSync(TO+f)
// The tests compare this fingerprint with the drawings, so that the two can never drift apart. Line endings do not count.
const hash=createHash('sha256');for(const n of names)hash.update(n+fs.readFileSync(FROM+n+'.svg','utf8').replace(/\r/g,''))
fs.writeFileSync(TO+'index.json',JSON.stringify({drawings:hash.digest('hex'),sizes:Object.fromEntries(names.map(n=>[n,sizes[n]]))})+'\n')
console.log(names.length,'pictures,',Math.round(names.reduce((s,n)=>s+fs.statSync(TO+n+'.webp').size,0)/1024),'kB')
