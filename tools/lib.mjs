// Small drawing helpers used by make-art.mjs. Everything is original vector art written as SVG.
import fs from 'node:fs'
export const OUT='src/assets/art/'
let uid=0,defs=''
export const f=n=>+(+n).toFixed(1)
const hex=c=>{c=c.replace('#','');if(c.length===3)c=[...c].map(x=>x+x).join('');return [0,2,4].map(i=>parseInt(c.slice(i,i+2),16))}
export const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')}
export const lt=(c,t=.3)=>mix(c,'#ffffff',t),dk=(c,t=.3)=>mix(c,'#1c1748',t)
const stops=st=>st.map((s,i)=>Array.isArray(s)?`<stop offset="${s[0]}" stop-color="${s[1]}"${s[2]!=null?` stop-opacity="${s[2]}"`:''}/>`:`<stop offset="${f(i/(st.length-1))}" stop-color="${s}"/>`).join('')
export const G=(...st)=>{const id='g'+(uid++).toString(36);defs+=`<linearGradient id="${id}" x2="0" y2="1">${stops(st)}</linearGradient>`;return `url(#${id})`}
export const H=(...st)=>{const id='g'+(uid++).toString(36);defs+=`<linearGradient id="${id}">${stops(st)}</linearGradient>`;return `url(#${id})`}
export const R=(...st)=>{const id='g'+(uid++).toString(36);defs+=`<radialGradient id="${id}" cx=".38" cy=".32" r=".8">${stops(st)}</radialGradient>`;return `url(#${id})`}
export const RC=(...st)=>{const id='g'+(uid++).toString(36);defs+=`<radialGradient id="${id}">${stops(st)}</radialGradient>`;return `url(#${id})`}
export const blur=n=>{const id='b'+(uid++).toString(36);defs+=`<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${n}"/></filter>`;return `url(#${id})`}
export const clip=(shape,body)=>{const id='c'+(uid++).toString(36);defs+=`<clipPath id="${id}">${shape}</clipPath>`;return `<g clip-path="url(#${id})">${body}</g>`}
export const ball=c=>R(lt(c,.45),c,dk(c,.28)),shade=c=>G(lt(c,.22),c,dk(c,.22))
export const INK='#2b2459'
export const P=(d,fill,sw=4,stroke=INK,x='')=>`<path d="${d}" fill="${fill}"${sw?` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`:''} ${x}/>`
export const L=(d,stroke,sw=4,x='')=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`
export const E=(x,y,rx,ry,fill,sw=0,stroke=INK,e='')=>`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${sw?` stroke="${stroke}" stroke-width="${sw}"`:''} ${e}/>`
export const C=(x,y,r,fill,sw=0,stroke=INK,e='')=>E(x,y,r,r,fill,sw,stroke,e)
export const B=(x,y,w,h,r,fill,sw=0,stroke=INK,e='')=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${fill}"${sw?` stroke="${stroke}" stroke-width="${sw}"`:''} ${e}/>`
export const T=(x,y,s,body,rot=0)=>`<g transform="translate(${f(x)} ${f(y)})${rot?` rotate(${rot})`:''}${s!==1?` scale(${s})`:''}">${body}</g>`
export const mirror=(cx,body)=>body+`<g transform="translate(${2*cx} 0) scale(-1 1)">${body}</g>`
export const star=(x,y,r,fill,sw=0,stroke=INK,k=.48)=>P(Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*k:r;return (i?'L':'M')+f(x+Math.cos(a)*q)+' '+f(y+Math.sin(a)*q)}).join('')+'Z',fill,sw,stroke)
export const spark=(x,y,r,fill='#fff',o=1)=>`<path fill="${fill}" opacity="${o}" d="M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}"/>`
export const flake=(x,y,r,c='#fff',w=4)=>T(x,y,1,[0,60,120].map(a=>`<g transform="rotate(${a})">${L(`M0 ${-r}V${r}M${-r*.28} ${-r*.8}L0 ${-r*.52}L${r*.28} ${-r*.8}M${-r*.28} ${r*.8}L0 ${r*.52}L${r*.28} ${r*.8}`,c,w)}</g>`).join(''))
export const heart=(x,y,s,fill,sw=0,st=INK)=>T(x,y,s,P('M0 30C-46 0 -34 -34 -14 -32C-5 -31 0 -24 0 -18C0 -24 5 -31 14 -32C34 -34 46 0 0 30Z',fill,sw,st))
export const fluff=(cx,cy,rx,ry,n,r,c='#fff',s='#d5e0f5')=>{let a='',b='';for(let i=0;i<n;i++){const t=i/n*Math.PI*2,x=cx+Math.cos(t)*rx,y=cy+Math.sin(t)*ry;a+=C(x,y+2.5,r+1.5,s);b+=C(x,y,r,c)}return a+E(cx,cy,rx+2,ry+2,c)+b}
export const fur=(x1,x2,y,r,c='#fff',s='#cfdcf2')=>{const n=Math.max(2,Math.round((x2-x1)/(r*1.05)));let a='',b='';for(let i=0;i<=n;i++){const x=x1+(x2-x1)*i/n,yy=y+(i%2)*r*.2;a+=C(x,yy+r*.28,r,s);b+=C(x,yy,r,c)}return a+b}
export function save(name,w,h,body){fs.writeFileSync(OUT+name+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs?`<defs>${defs}</defs>`:''}${body}</svg>`);defs=''}
export const takeDefs=()=>{const d=defs;defs='';return d}
export const withDefs=d=>{defs+=d}
let seed=7;export const reseed=n=>{seed=n};export const rnd=()=>(seed=seed*16807%2147483647)/2147483647
