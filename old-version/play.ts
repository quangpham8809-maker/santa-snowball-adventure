import {LEVELS,Round,Wallet,type Level} from './rules.ts'
import {Sfx} from './sound.ts'
export async function boot(c:CanvasRenderingContext2D,loop:(draw:()=>void)=>void){
const r=new Round(),w=new Wallet(),sfx=new Sfx(),$=(id:string)=>document.getElementById(id)!,panel=$('panel'),duck=$('duck')
const img:Record<string,HTMLImageElement>={}
const url=(k:string)=>'/art/'+k+'.svg'
await Promise.all('village bank elf elfhit ball hat0 hat1 hat2 hat3 coat0 coat1 coat2 coat3'.split(' ').map(async k=>{const a=img[k]=new Image();a.src=url(k);await a.decode()}))
// The village is detailed, so draw it once at double size and reuse that picture every frame.
const village=document.createElement('canvas');village.width=2200;village.height=1440
village.getContext('2d')!.drawImage(img.village,0,0,2200,1440)
let persistent=true
try{w.load(JSON.parse(localStorage.getItem('polar4')||'{}'))}catch{persistent=false}
sfx.setMuted(w.muted)
function save(){try{localStorage.setItem('polar4',JSON.stringify(w))}catch{persistent=false}}
function hud(t:number){
 if(!r.live&&!result)r.lives=LEVELS[w.level].hearts
 $('score').textContent='Score  '+r.score
 $('life').innerHTML='&#9829; '.repeat(r.lives)+'&#9825; '.repeat(LEVELS[r.live||result?r.level:w.level].hearts-r.lives)
 $('clock').textContent=(r.live?Math.ceil((r.end-t)/1000):result?remaining:30)+' s'
 $('money').innerHTML='&#10052; '+w.flakes
}
let result='',remaining=0,shots:{x:number,y:number,t:number,kind:string,ox?:number,oy?:number,bank?:number}[]=[]
function button(label:string,fn:()=>void,parent:HTMLElement=panel,style=''){
 const b=document.createElement('button');b.textContent=label;b.onclick=()=>{sfx.unlock();if(label!=='Start'&&label!=='Play again'&&label!=='Buy & wear')sfx.play('click');fn()};b.className=style;parent.append(b);return b
}
function menu(){
 panel.hidden=false
 panel.innerHTML='<small>NORTH POLE &nbsp; / &nbsp; '+LEVELS[w.level].name.toUpperCase()+' BEST '+w.bests[w.level]+'</small><h1>'+(result||'Elf Snowball Fight')+'</h1><p>'+(result?'Final score &nbsp; '+r.score+' &nbsp; &middot; &nbsp; '+w.flakes+' snowflakes':'Tap the elf for a point and a snowflake. A miss costs a point.<br>Run out of hearts and you are out!<br>A / D to move Santa. Space to duck. M for sound.')+'</p>'
 const levels=document.createElement('nav');panel.append(levels)
 for(const key of Object.keys(LEVELS) as Level[]){
 const l=LEVELS[key]
 const b=button('',()=>{w.level=key;save();result='';menu()},levels,'level '+key)
 b.innerHTML=l.name+'<span>'+l.hearts+' &#9829; &middot; '+l.stay/1000+' s per elf</span>'
 b.setAttribute('aria-pressed',String(w.level===key))
 }
 button(result?'Play again':'Start',()=>{if(r.live)return;px=550;keys.clear();last=now();pause.hidden=false;panel.hidden=true;shots=[];dip=-1000;throwAt=-1000;warned=ticked=0;r.start(now(),w.level);result='';sfx.play('start')})
 button('Winter Wardrobe',()=>shop('hat'),panel,'cool')
 if(!persistent)panel.insertAdjacentHTML('beforeend','<p>Progress lasts for this session only.</p>')
}
function shop(tab:'hat'|'coat'){
 panel.innerHTML='<small>'+w.flakes+' SNOWFLAKES</small><h1>Winter Wardrobe</h1>'
 button('Hats',()=>shop('hat'),panel,tab==='hat'?'cool':'')
 button('Outfits',()=>shop('coat'),panel,tab==='coat'?'cool':'')
 const cards=document.createElement('article');panel.append(cards)
 const names=tab==='hat'?['Berry Cap','Plum Beanie','Royal Crown']:['Candy Coat','Twilight','Honey Gold']
 names.forEach((name,j)=>{
 const i=j+1,price=[5,12,25][j],key=tab+i,owned=w.owned.includes(key),card=document.createElement('div')
 cards.append(card);card.innerHTML='<img class="'+tab+'" src="'+url(key)+'">'+name+'<br>'+price+' &#10052;<br>'
 button(w[tab]===i?'Equipped':owned?'Equip':w.flakes<price?'Locked':'Buy & wear',()=>{if(!owned)sfx.play('buy');w.buy(tab,i);save();shop(tab)},card).disabled=w[tab]===i||(!owned&&w.flakes<price)
 })
 button('Back',menu);button('Wear classic',()=>{w[tab]=0;save();shop(tab)},panel,'cool')
}
const xy=(i:number)=>[190+360*(i%3),(i<3?309:473)+(i%3===1?20:0)]
function step(t:number){
 const [x,y]=xy(r.bank),action=r.tick(t)
 if(action==='attack'){shots.push({x,y:y-70,t,kind:'attack',ox:px,oy:604});hurtAt=t+225;sfx.play('hurt',.22)}
 if(action==='safe')sfx.play('safe')
 if(action&&!r.live){
 pause.hidden=true;remaining=Math.max(0,Math.ceil((r.end-t)/1000));result=r.lives?"Time's up!":'Knockout!'
 w.record(r.level,r.score);save();duck.hidden=true;sfx.play(r.lives?'win':'lose',.45)
 setTimeout(menu,450)
 }
}

let dip=-1000,throwAt=-1000,aim=1,releaseX=0,releaseY=0

let warned=0,ticked=0,hurtAt=-1000

let px=550,last=0,paused=false,freeze=0,delay=0,walk=0,stride=0
const keys=new Set<string>()
const now=()=> (paused?freeze:performance.now())-delay
const pause=button('Pause',toggle,$('money').parentElement!)
pause.style.cssText='pointer-events:auto;margin:0;padding:0 2cqw'
pause.hidden=true
const mute=button('',()=>setMuted(!w.muted),$('money').parentElement!)
mute.style.cssText=pause.style.cssText
function setMuted(muted:boolean){
 w.muted=muted;save();sfx.setMuted(muted);mute.textContent='Sound '+(muted?'off':'on');mute.blur()
}
setMuted(w.muted)
function toggle(){
 if(!r.live)return
 keys.clear()
 if(paused){
 delay+=performance.now()-freeze
 paused=false;panel.hidden=true;pause.textContent='Pause'
 }else{
 freeze=performance.now();paused=true;pause.textContent='Resume'
 panel.innerHTML='<small>ELF SNOWBALL FIGHT</small><h1>Paused</h1><p>A / D to move &middot; Click to throw &middot; Space to duck</p>'
 button('Resume',toggle);panel.hidden=false;duck.hidden=true
 }
 pause.blur()
}
window.addEventListener('keydown',e=>{
 sfx.unlock()
 if(e.code==='KeyM'&&!e.repeat)setMuted(!w.muted)
 if(!r.live)return
 if(e.code==='Escape'&&!e.repeat)toggle()
 if(!paused&&(e.code==='KeyA'||e.code==='KeyD'))keys.add(e.code)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>keys.clear())
function moveSanta(t:number){
 const old=px,dt=Math.min(60,t-last);last=t
 if(!r.live||paused)return
 px=Math.max(124,Math.min(976,px+dt*.49*(Number(keys.has('KeyD'))-Number(keys.has('KeyA')))))
 walk+=Math.abs(px-old)*.04
 stride=old===px?0:Math.sin(walk)*7
 duck.style.left=px>550?'15%':'85%'
}

function dodge(){
 if(paused)return;const t=now();step(t)
 if(!r.live)return
 dip=t
 r.duck(t)
}
function crouch(t:number){
 const elapsed=t-dip
 return Math.max(0,Math.min(1,elapsed/105,r.ducked?1:(460-elapsed)/140))
}
function localHand(t:number){
 const phase=Math.min(1,Math.max(0,(t-throwAt)/115))
 const arc=phase*Math.PI/2
 return [550+aim*(71-29*phase),651+51*crouch(t)-59*Math.sin(arc)]
}
function hand(t:number){
 const [x,y]=localHand(t)
 return [px+(x-550)*1.36,718+(y-718)*1.36]
}
function player(t:number){
 const down=crouch(t),age=t-throwAt
 const swing=Math.max(0,Math.min(1,age/115,(280-age)/165))
 const [hx,hy]=localHand(Math.min(t,throwAt+115))
 const y=652+down*51
 function oval(x:number,y:number,a:number,b:number,color:string){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()
 }
 function stroke(points:number[],color:string,width:number){
 c.beginPath();c.moveTo(points[0],points[1])
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 c.save();c.translate(px,718);c.scale(1.36,1.36);c.translate(-550,-718);c.lineCap='round';c.lineJoin='round'
 oval(550,707,93,12,'#9bbeda')
 stroke([531,y+26,523+stride,708,510+stride,708],'#172c50',20)
 stroke([569,y+26,577-stride,708,590-stride,708],'#172c50',20)
 stroke([550-aim*24,y,550-aim*49,y+21],'#ad1b35',23)
 oval(550-aim*50,y+22,13,13,'#152c51')
 oval(550,y+10,41,40,'#81132d')
 oval(550,y+8,38,38,'#c81d38')
 oval(546,y+3,31,32,'#df2a44')
 oval(537,y-5,14,17,'#f0506166')
 stroke([550,y-8,550,y+34],'#a3152f',2)
 stroke([525,y+37,575,y+37],'#fff9e8',11)
 stroke([516,y+20,584,y+20],'#251e30',11)
 stroke([548,y+20,553,y+20],'#ffc34c',10)
 for(let j=-3;j<=3;j++)oval(550+j*9,y-20+Math.abs(j)*2,10,12,'#fff8e4')
 stroke([524,y-15,576,y-15],'#fff7df',16)
 const x=550+aim*swing*9
 oval(x,y-38,33,30,'#e6e2de')
 for(let j=-3;j<=3;j++)oval(x+j*9,y-27+Math.abs(j),9,11,'#fffae9')
 c.fillStyle='#ab1436';c.beginPath();c.moveTo(x-34,y-40)
 c.bezierCurveTo(x-26,y-99,x+34,y-95,x+50,y-49)
 c.lineTo(x+27,y-61);c.lineTo(x+32,y-39);c.closePath();c.fill()
 oval(x-2,y-54,29,21,'#e02440')
 oval(x-11,y-60,14,10,'#ff6a7a88')
 stroke([x-31,y-41,x+31,y-41],'#fff4d7',14)
 for(let j=-3;j<=3;j++)oval(x+j*10,y-40+Math.abs(j)%2,8,8,'#fffaea')
 oval(x+49,y-47,12,12,'#d9d3c8')
 oval(x+48,y-49,11,11,'#fffaea')
 const ax=age<115?hx:550+aim*(71-29*swing)
 const ay=age<115?hy:y-59*swing
 const arm=[550+aim*29,y,550+aim*(57+7*swing),y+9-27*swing,ax,ay]
 stroke(arm,'#831533',24);stroke(arm,'#ea3045',17)
 oval(ax,ay+9,15,10,'#fff6dc');oval(ax,ay,14,14,'#142d54');oval(ax-4,ay-4,5,5,'#3d5f9599')
 if(age>280)c.drawImage(img.ball,ax-14,ay-22,28,28)
 c.restore()
}

duck.onclick=dodge
window.addEventListener('keydown',e=>{if(r.live&&e.code==='Space'){e.preventDefault();if(!e.repeat)dodge()}})
$('stage').onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 if(paused)return;const t=now();step(t);if(!r.live)return
 const rect=$('stage').getBoundingClientRect(),x=(e.clientX-rect.left)*1100/rect.width,y=(e.clientY-rect.top)*720/rect.height
 const bank=r.bank,[a,b]=xy(bank),kind=r.shoot(t,Math.abs(x-a)<85&&y>b-153&&y<b+16)
 if(!kind)return
 if(kind==='hit'){w.flakes++;w.record(r.level,r.score);save()}
 sfx.play('throw',.09);sfx.play(kind==='hit'?'hit':'miss',.34)
 aim=x<px?-1:1;throwAt=t
 ;[releaseX,releaseY]=hand(t+115)
 shots.push({x,y,t,kind,ox:releaseX,oy:releaseY,bank})
}
function label(s:string,x:number,y:number,color:string){
 c.font='900 33px system-ui';c.textAlign='center';c.strokeStyle='#112447';c.lineWidth=7;c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y)
}
const blink=['#ff6b6b','#ffe066','#5cf2c8','#7db8ff']
function dot(x:number,y:number,radius:number,color:string){
 c.fillStyle=color;c.beginPath();c.arc(x,y,radius,0,7);c.fill()
}
function scenery(t:number){
 c.drawImage(village,0,0,1100,720)
 // smoke from the four chimneys
 for(const [x,y] of [[142,212],[615,228],[790,228],[1036,206]])for(let j=0;j<5;j++){
 const u=(t/4200+j/5)%1
 c.globalAlpha=.3*Math.sin(u*Math.PI);dot(x+Math.sin(u*4+x)*8+u*18,y-u*62,4+u*11,'#eef3ff')
 }
 // blinking lights on the big tree
 for(const [y,half,n] of [[318,46,6],[280,38,5],[242,29,4],[205,18,3]])for(let j=0;j<n;j++){
 const u=j/(n-1)*2-1,color=blink[(j+n)%4],on=.5+.5*Math.sin(t/420+j*2.1+y)
 const lx=372+u*half,ly=y-14*u*u
 c.globalAlpha=.4*on;dot(lx,ly,8,color);c.globalAlpha=.6+.4*on;dot(lx,ly,3.2,color)
 }
 c.globalAlpha=1
}
function snow(t:number,front:boolean){
 for(let i=0;i<130;i++){
 const near=i%13===0
 if(near!==front)continue
 const speed=near?.085:.018+i%4*.012
 c.globalAlpha=near?.55:.45+i%3*.2
 dot((i*179+(near?34:20)*Math.sin(t/1800+i)+1100)%1100,(i*71+t*speed)%740-10,near?4.5:1+i%3*.8,'#fff')
 }
 c.globalAlpha=1
}
function elf(x:number,y:number,drop:number,face='elf',tilt=0){
 c.save();c.beginPath();c.rect(x-110,y-175,220,225);c.clip()
 c.translate(x,y+drop);c.rotate(tilt)
 for(const k of ['coat'+w.coat,face,'hat'+w.hat])c.drawImage(img[k],-90,-150)
 c.restore()
}
menu()
loop(()=>{
 const t=now();moveSanta(t);if(!paused)step(t);hud(t)
 const pain=t<hurtAt?0:Math.max(0,1-(t-hurtAt)/350)
 c.save()
 // scaling slightly hides the edges while the picture shakes
 if(pain){c.translate(550+Math.sin(t/14)*7*pain,360);c.scale(1.02,1.02);c.translate(-550,-360)}
 scenery(t);snow(t,false)
 const warn=r.live&&r.until-t<=LEVELS[r.level].warn
 if(warn&&!paused&&warned!==r.until){warned=r.until;sfx.play('warn')}
 const left=Math.ceil((r.end-t)/1000)
 if(r.live&&!paused&&left<=5&&left!==ticked){ticked=left;sfx.play('tick')}
 duck.hidden=paused||!warn||r.ducked
 for(let i=0;i<6;i++){
 const [x,y]=xy(i)
 if(i===(r.live?r.bank:3)){
 const rise=r.live?Math.max(0,(r.ready-t)/150)**2*165:0
 elf(x,y,rise+Math.sin(t/260)*2,'elf',Math.sin(t/390)*.025)
 if(warn&&!r.ducked){
 // the elf shows the snowball it is about to throw
 const u=1-(r.until-t)/LEVELS[r.level].warn,bx=x+84,by=y-34-46*u,size=26+14*u
 dot(bx,by+size/2,13,'#c02a35');c.drawImage(img.ball,bx-size/2,by-size/2,size,size)
 }
 if(warn)label(r.ducked?'Safe!':'DUCK!',x,y-164,r.ducked?'#94ffce':'#ffce53')
 }
 else{
 // an elf that was hit stays until the snowball lands, then drops out of sight
 const s=shots.find(s=>s.kind==='hit'&&s.bank===i)
 if(s){const age=t-s.t-340;elf(x,y,Math.max(0,(age-130)/200)**2*175,age<0?'elf':'elfhit',age<0?0:Math.sin(age/28)*.07)}
 }
 c.drawImage(img.bank,x-160,y)
 }
 if(r.live||panel.hidden)player(t)
 shots=shots.filter(s=>t-s.t<685)
 for(const s of shots){
 const back=s.kind==='attack',age=t-s.t-(back?0:115)
 if(age<0){const [x,y]=hand(t);s.ox=x;s.oy=y;c.drawImage(img.ball,x-15,y-15,30,30);continue}
 const u=Math.min(1,age/225),v=back?1-u:u
 const x=(s.ox??550)*(1-v)+v*s.x,y=(s.oy??626)*(1-v)+v*s.y-85*Math.sin(v*Math.PI),size=back?30+80*u:30-12*u
 if(age>=570)continue
 if(u<1)c.drawImage(img.ball,x-size/2,y-size/2,size,size)
 else{
 c.save();c.globalAlpha=Math.max(0,1-(age-225)/345)
 for(let j=0;j<9;j++)c.drawImage(img.ball,x+Math.sin(j*7)*(t-s.t)/7,y+Math.cos(j*7)*(t-s.t)/7,12,12)
 label(back?'Heart lost':s.kind==='hit'?'+1':'Miss',x,Math.max(44,y-(age-225)/6),s.kind==='hit'?'#86ffda':'#ff9b94');c.restore()
 }
 }
 snow(t,true)
 if(pain){c.globalAlpha=.3*pain;c.fillStyle='#ff2d4a';c.fillRect(0,0,1100,720);c.globalAlpha=1}
 c.restore()
})
}
