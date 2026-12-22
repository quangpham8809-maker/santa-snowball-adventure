import {chromium} from 'playwright-core'
export const URL=process.env.GAME_URL??'http://127.0.0.1:5188/'
export const DESKTOP={viewport:{width:1280,height:720}}
export const PHONE={viewport:{width:915,height:412},hasTouch:true,isMobile:true,deviceScaleFactor:2}
export const TABLET={viewport:{width:1024,height:768},hasTouch:true,isMobile:true}
/** Opens the game in an ordinary installed Chrome, with a new empty save. */
export async function open({before,...options}=DESKTOP,url=URL){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required',...(process.env.GAME_SOFTWARE?['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[])]})
 const context=await browser.newContext(options),page=await context.newPage(),errors=[],requests=[]
 if(before)await page.addInitScript(before)
 page.on('pageerror',e=>errors.push(String(e.stack??e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});context.on('request',r=>requests.push(r.url()))
 await page.goto(url)
 const g={browser,context,page,errors,requests,
  wait:ms=>page.waitForTimeout(ms),
  /** Waits until the round looks as expected. Slow computers get more time, but the result must still be right. */
  until:async(what,fn,x)=>{
   for(const end=Date.now()+(process.env.GAME_SOFTWARE?60000:15000);Date.now()<end;await page.waitForTimeout(25)){
    const s=await page.evaluateHandle(()=>game.scene.getScene('Game')),r=await page.evaluateHandle(()=>game.scene.getScene('Game').round??null)
    try{if(await r.evaluate(v=>!!v)&&await page.evaluate(fn,{r,s,x}))return}finally{await Promise.all([s.dispose(),r.dispose()])}
   }
   throw new Error('Did not happen: '+what+' '+JSON.stringify(await g.round()))
  },
  /** Remembers the round, so that a test can wait for the next one. */
  newRound:async action=>{await page.evaluate(()=>{window.oldRound=game.scene.getScene('Game').round});await action();await g.until('a new round starts',({r,s})=>r!==window.oldRound&&s.started)},
  on:async key=>{await page.waitForFunction(k=>window.game?.scene.isActive(k)&&artLoaded(),key,{timeout:20000});await page.waitForTimeout(650)},
  /** The centre of a named button in page pixels. */
  spot:name=>page.evaluate(n=>{const s=game.scene.getScenes(true)[0];let hit=null;const look=l=>{for(const o of l){if(o.name===n&&o.active)hit=o;if(o.list)look(o.list)}};look(s.children.list);if(!hit)return null;const m=hit.getWorldTransformMatrix(),r=game.canvas.getBoundingClientRect(),z=r.width/s.view.w;return {x:r.x+r.width/2+m.tx*z,y:r.y+r.height/2+m.ty*z}},name),
  tap:async name=>{let p=await g.spot(name);for(let i=0;!p&&i<60;i++){await page.waitForTimeout(150);p=await g.spot(name);if(p)await page.waitForTimeout(400)}if(!p)throw new Error('No button called '+name);await page.mouse.move(p.x,p.y);await page.mouse.down();await page.waitForTimeout(40);await page.mouse.up();await page.waitForTimeout(450)},
  at:(x,y)=>page.evaluate(([x,y])=>{const s=game.scene.getScenes(true)[0],r=game.canvas.getBoundingClientRect(),z=r.width/s.view.w;return {x:r.x+r.width/2+x*z,y:r.y+r.height/2+y*z}},[x,y]),
  go:async(key,data={})=>{await page.evaluate(([k,d])=>{game.scene.getScenes(true)[0].scene.start(k,d)},[key,data]);await g.on(key)},
  play:async(mode='easy',world=0,level=0)=>{await page.evaluate(()=>{services.progress.data.stats.rounds=9});await g.go('Game',{mode,world,level});await page.waitForFunction(()=>game.scene.getScene('Game').started)},
  round:()=>page.evaluate(()=>{const s=game.scene.getScene('Game'),r=s.round;return {t:r.t,live:r.live,left:r.left,score:r.score,lives:r.lives,hits:r.hits,ducked:r.ducked,x:s.player.x,paused:s.paused,effects:Object.keys(r.effects)}}),
  save:()=>page.evaluate(()=>JSON.parse(JSON.stringify(services.progress.data))),
  close:()=>browser.close()}
 if(!options.production)await g.on('Menu')
 return g
}
