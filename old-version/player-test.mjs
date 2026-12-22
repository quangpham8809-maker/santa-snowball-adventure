import {boot} from './play.ts'
import assert from 'node:assert/strict'
let pos,events={};let t=0,frame,key,els={},buttons=[],circles=[],balls=[]
globalThis.performance={now:()=>t}
globalThis.Image=class{async decode(){}}
globalThis.localStorage={getItem(){},setItem(){}}
globalThis.window={addEventListener(n,f){(events[n]??=[]).push(f);key=e=>events.keydown.forEach(fn=>fn(e))}}
globalThis.document={getElementById(id){return els[id]??={parentElement:{append(b){buttons.push(b)}},style:{},append(b){buttons.push(b)},getBoundingClientRect(){return {width:1100,height:720,left:0,top:0}}}},createElement(){return {style:{},blur(){},append(){},setAttribute(){},getContext(){return c}}}}
const c=new Proxy({translate(x,y){if(y===718)pos=x},ellipse(...p){circles.push(p)},drawImage(img,...p){if(img.src?.includes('ball'))balls.push(p)}},{get:(o,k)=>o[k]??(()=>{})})
await boot(c,f=>frame=f)
function draw(n){t=n;circles=[];balls=[];frame();return circles.find(p=>p[2]===33)[1]}
buttons.find(b=>b.textContent==='Start').onclick()
const up=draw(200)
els.stage.onpointerdown({isPrimary:true,button:0,clientX:40,clientY:100})
draw(301);assert(balls[0][0]<550)
draw(400);assert(balls[0][0]<400)
draw(1050);key({code:'Space',preventDefault(){}})
assert(draw(1200)>up+40);draw(1510);assert.equal(els.life.innerHTML.match(/9829/g).length,3)
console.log('PASS throw, crouch and dodge')

key({code:'KeyA'});draw(1560);assert(pos<550)
events.keyup[0]({code:'KeyA'});key({code:'KeyD'});draw(1620);assert(pos>550)
const pause=buttons.find(b=>b.textContent==='Pause'),clock=els.clock.textContent,old=pos
pause.onclick();draw(40000);assert.equal(els.clock.textContent,clock);assert.equal(pos,old)
pause.onclick();draw(40100);assert.equal(els.clock.textContent,clock);assert.equal(pause.textContent,'Pause')
console.log('PASS A / D and pause / resume')
