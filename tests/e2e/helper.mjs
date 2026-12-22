import {mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
export const URL=process.env.GAME_URL??'http://127.0.0.1:5188/'
export const DESKTOP={viewport:{width:1280,height:720}}
export const PHONE={viewport:{width:915,height:412},hasTouch:true,isMobile:true,deviceScaleFactor:2}
export const TABLET={viewport:{width:1024,height:768},hasTouch:true,isMobile:true}
/** Opens the game in an ordinary installed Chrome, with a new empty save. */
export async function open({before,...options}=DESKTOP,url=URL){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required',...(process.env.GAME_SOFTWARE?['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[])]})
 const context=await browser.newContext(options),page=await context.newPage(),errors=[],requests=[],log=[]
 if(before)await page.addInitScript(before)
 page.on('pageerror',e=>errors.push(String(e.stack??e)));page.on('console',m=>{if(log.push(m.type()+': '+m.text())>200)log.shift();if(m.type()==='error')errors.push(m.text())});context.on('request',r=>requests.push(r.url()))
 // GAME_FRAME_MS=400 shows one picture every 400 ms, like the computers without a graphics card that run the tests on GitHub.
 if(process.env.GAME_FRAME_MS)await page.addInitScript(ms=>{let last=0;window.requestAnimationFrame=fn=>{const at=Math.max(performance.now(),last+ms);if(at-last>=ms)last=at;return setTimeout(()=>fn(performance.now()),Math.max(0,at-performance.now()))};window.cancelAnimationFrame=clearTimeout},+process.env.GAME_FRAME_MS)
 // Runs in the page. Tells why a named button cannot be pressed yet, or gives its place when it can.
 // A new button is drawn, and can be pressed, from the next picture on. On a slow computer that can take a second.
 await page.addInitScript(()=>{window.lookFor=name=>{
  const s=game.scene.getScenes(true)[0];if(!s?.children||!s.view)return {why:'no screen is ready'}
  let hit=null;const look=l=>{for(const o of l){if(o.name===name&&o.active)hit=o;if(o.list)look(o.list)}};look(s.children.list)
  if(!hit)return {why:'does not exist'}
  const m=hit.getWorldTransformMatrix(),r=game.canvas.getBoundingClientRect(),z=r.width/s.view.w,spot={x:r.x+r.width/2+m.tx*z,y:r.y+r.height/2+m.ty*z},no=why=>({why,spot})
  if(s.busy)return no('the screen is changing');if(s.cameras.main.fadeEffect.isRunning)return no('the screen is fading in')
  for(let o=hit;o;o=o.parentContainer){if(!o.visible||o.alpha<.5)return no('is not visible');if(s.tweens.getTweensOf(o).some(t=>t.isPlaying()&&!t.isInfinite&&!t.data?.some(d=>d.repeat===-1)))return no('is moving')}
  const target=hit.input?hit:hit.bg??hit.list?.find(o=>o.input);if(!target?.input?.enabled)return no('cannot be pressed')
  if(!s.input.enabled)return no('the screen does not take touches');if(!s.input._list.includes(target))return no('is not drawn yet')
  const cam=s.cameras.main,p={x:(spot.x-r.x)*game.canvas.width/r.width,y:(spot.y-r.y)*game.canvas.height/r.height,camera:cam},over=s.input.sortGameObjects(s.input.manager.hitTest(p,s.input._list,cam),p)
  return over[0]===target?{spot}:no('something covers it')
 }})
 // A browser left open would keep the test run waiting for ever.
 await page.goto(url).catch(async e=>{await browser.close();throw e})
 // Below five pictures per second Phaser moves the game about 17 ms per picture, so half a game second takes 30 pictures.
 /** Limits are counted in drawn pictures, not in seconds: a slow computer gets the time it needs, a real fault still ends the test. */
 const PICTURES=500
 const g={browser,context,page,errors,requests,
  /** Only for watching that nothing happens during a time. Use until, ready or pictures to wait for something. */
  wait:ms=>page.waitForTimeout(ms),
  picture:()=>page.evaluate(()=>window.game?.loop?.frame??0),
  /** Waits until this many new pictures have been drawn. */
  pictures:async(n=2)=>{const from=await g.picture();await page.waitForFunction(v=>game.loop.frame>=v,from+n,{polling:20,timeout:60000})},
  /** Asks until the answer is true. */
  poll:async(ask,describe)=>{
   const from=await g.picture();let seen=from,since=Date.now()
   for(;;){
    if(await ask())return
    const now=await g.picture();if(now!==seen){seen=now;since=Date.now()}
    if(now-from>PICTURES)throw new Error(await describe());if(Date.now()-since>30000)throw new Error('The game stopped drawing. '+await describe())
    await page.waitForTimeout(25)
   }
  },
  /** Waits until the round looks as expected. */
  until:(what,fn,x)=>g.poll(async()=>{
   const s=await page.evaluateHandle(()=>game.scene.getScene('Game')),r=await page.evaluateHandle(()=>game.scene.getScene('Game').round??null)
   try{return await r.evaluate(v=>!!v)&&await page.evaluate(fn,{r,s,x})}finally{await Promise.all([s.dispose(),r.dispose()])}
  },async()=>'Did not happen: '+what+' '+JSON.stringify(await g.round())),
  /** Waits until a button is drawn, has stopped moving, is not covered and can be pressed. Gives its place. */
  ready:async name=>{let r;await g.poll(async()=>{r=await page.evaluate(n=>lookFor(n),name);return !r.why},()=>`Button "${name}": ${r.why}`);return r.spot},
  /** Presses and lets go, with a picture between, as a finger does. */
  press:async p=>{await page.mouse.move(p.x,p.y);await page.mouse.down();await g.pictures(1);await page.mouse.up();await g.pictures(2)},
  /** Remembers the round, so that a test can wait for the next one. */
  newRound:async action=>{await page.evaluate(()=>{window.oldRound=game.scene.getScene('Game').round});await action();await g.until('a new round starts',({r,s})=>r!==window.oldRound&&s.started)},
  /** Waits until a screen is open, completely shown and drawn. */
  on:async key=>{
   await page.waitForFunction(()=>window.game?.loop&&window.artLoaded,null,{timeout:60000})
   await g.poll(()=>page.evaluate(k=>{const s=game.scene.getScene(k);return game.scene.isActive(k)&&artLoaded()&&!!s.view&&!s.busy&&!s.cameras.main.fadeEffect.isRunning&&(k!=='Game'||s.ready)},key),async()=>'The screen '+key+' did not open. Open now: '+await page.evaluate(()=>game.scene.getScenes(true).map(s=>s.scene.key).join()))
   await g.pictures(2)
  },
  /** The centre of a named button in page pixels. */
  spot:name=>page.evaluate(n=>lookFor(n).spot??null,name),
  tap:async name=>g.press(await g.ready(name)),
  at:(x,y)=>page.evaluate(([x,y])=>{const s=game.scene.getScenes(true)[0],r=game.canvas.getBoundingClientRect(),z=r.width/s.view.w;return {x:r.x+r.width/2+x*z,y:r.y+r.height/2+y*z}},[x,y]),
  go:async(key,data={})=>{await page.evaluate(([k,d])=>{game.scene.getScenes(true)[0].scene.start(k,d)},[key,data]);await g.on(key)},
  play:async(mode='easy',world=0,level=0)=>{await page.evaluate(()=>{services.progress.data.stats.rounds=9});await g.go('Game',{mode,world,level});await g.until('the round starts',({s})=>s.started)},
  round:()=>page.evaluate(()=>{const s=game.scene.getScene('Game'),r=s.round;return {t:r.t,live:r.live,left:r.left,score:r.score,lives:r.lives,hits:r.hits,ducked:r.ducked,x:s.player.x,paused:s.paused,effects:Object.keys(r.effects)}}),
  save:()=>page.evaluate(()=>JSON.parse(JSON.stringify(services.progress.data))),
  /** Waits until everything is written to the device, so that a reload finds it. */
  saved:()=>g.poll(()=>page.evaluate(()=>localStorage.getItem('santa-save')===JSON.stringify(services.progress.data)),async()=>'The save was not written'),
  /** Saves a picture and what the game was doing, for finding out why a test failed. */
  report:async error=>{
   const dir='test-results/',name=(error.testName??'test').replace(/[^a-z0-9]+/gi,'-').slice(0,60);mkdirSync(dir,{recursive:true})
   const state=await page.evaluate(()=>({picture:game.loop.frame,fps:game.loop.actualFps,scenes:game.scene.getScenes(true).map(s=>({key:s.scene.key,busy:s.busy,buttons:s.children.list.flatMap(function f(o){return [...(o.name?[o.name]:[]),...(o.list??[]).flatMap(f)]}).map(n=>[n,lookFor(n).why??'ready'])}))})).catch(e=>String(e))
   writeFileSync(dir+name+'.json',JSON.stringify({error:String(error.stack??error),state,errors,log},null,1));await page.screenshot({path:dir+name+'.png'}).catch(()=>{})
  },
  close:()=>browser.close()}
 if(!options.production)await g.on('Menu').catch(async e=>{await g.report(Object.assign(e,{testName:'start-'+Date.now()})).catch(()=>{});await browser.close();throw e})
 return g
}
/** Opens the game, plays and always closes it. A failure leaves a picture and a log in test-results. */
export async function withGame(t,options,play,url){
 const g=await open(options,url)
 try{return await play(g)}catch(e){await g.report(Object.assign(e,{testName:t.name})).catch(()=>{});throw e}finally{await g.close()}
}
