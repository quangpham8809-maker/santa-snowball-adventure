import test from 'node:test'
import assert from 'node:assert/strict'
import {open,PHONE,DESKTOP} from './helper.mjs'
test('keyboard, mouse, ducking, pause and hidden tab',async()=>{
 const g=await open(DESKTOP);try{
  await g.play('easy')
  await g.page.keyboard.down('KeyD');await g.wait(400);const moving=await g.round();await g.page.keyboard.up('KeyD');assert.ok(moving.x>60,'D walks right')
  await g.page.keyboard.down('KeyA');await g.wait(600);await g.page.keyboard.up('KeyA');assert.ok((await g.round()).x<moving.x,'A walks left')
  // throw at the visible elf
  const aim=await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round,B=[[-360,-51],[0,-31],[360,-51],[-360,113],[0,133],[360,113]][r.bank];r.until=r.t+2000;return [B[0],B[1]-60]}),p=await g.at(...aim)
  await g.wait(200);await g.page.mouse.click(p.x,p.y);assert.equal((await g.round()).score,1)
  // duck inside the warning
  await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round;r.ready=0;r.until=r.t+500});await g.wait(80);await g.page.keyboard.press('Space');assert.equal((await g.round()).ducked,true)
  // pause and resume with Escape
  await g.page.keyboard.press('Escape');const a=await g.round();await g.wait(500);const b=await g.round();assert.ok(a.paused);assert.equal(a.t,b.t,'the clock stands still')
  await g.page.keyboard.press('Escape');await g.wait(300);assert.ok((await g.round()).t>b.t)
  // hidden tab pauses and never resumes by itself
  await g.page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});assert.ok((await g.round()).paused)
  await g.page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await g.wait(400);assert.ok((await g.round()).paused)
  // a new window size keeps the round
  const s=(await g.round()).score;await g.page.setViewportSize({width:1000,height:700});await g.wait(1500);const c=await g.round();assert.ok(c.paused&&c.live);assert.equal(c.score,s)
  await g.tap('Resume');await g.wait(200);assert.equal((await g.round()).paused,false)
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
test('two fingers: walking with the joystick while throwing, and the duck button',async()=>{
 const g=await open(PHONE);try{
  await g.play('easy');const cdp=await g.context.newCDPSession(g.page),touch=(type,...pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([p,id])=>({x:p.x,y:p.y,id}))})
  const v=await g.page.evaluate(()=>{const v=game.scene.getScene('Game').view;return {l:v.l,b:v.b}}),c=await g.at(v.l+104,v.b-96),far={x:c.x+45,y:c.y}
  await touch('touchStart',[c,1]);await touch('touchMove',[far,1]);await g.wait(250);const a=await g.round();assert.ok(a.axis>.5&&a.x>30,'joystick walks')
  const aim=await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round,B=[[-360,-51],[0,-31],[360,-51],[-360,113],[0,133],[360,113]][r.bank];r.ready=0;r.until=r.t+2000;return [B[0],B[1]-60]}),e=await g.at(...aim)
  await touch('touchStart',[far,1],[e,2]);await g.wait(60);await g.wait(150);const b=await g.round();assert.equal(b.score,1,'the other finger throws');assert.ok(b.axis>.5&&b.x>a.x,'still walking')
  await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round;r.ready=0;r.until=r.t+700});const d=await g.spot('Duck');await touch('touchStart',[far,1],[e,2],[d,3]);await g.wait(60);assert.equal((await g.round()).ducked,true)
  await touch('touchEnd');await g.wait(100);assert.equal((await g.round()).axis,0)
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
