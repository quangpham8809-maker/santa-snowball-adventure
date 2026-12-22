import test from 'node:test'
import assert from 'node:assert/strict'
import {open,PHONE,DESKTOP} from './helper.mjs'
test('keyboard, mouse, ducking, pause and hidden tab',async()=>{
 const g=await open(DESKTOP);try{
  await g.play('easy')
  await g.page.keyboard.down('KeyD');await g.until('D walks right',(r,s)=>s.player.x>60);await g.page.keyboard.up('KeyD');const moving=await g.round()
  await g.page.keyboard.down('KeyA');await g.until('A walks left',(r,s,x)=>s.player.x<x-60,moving.x);await g.page.keyboard.up('KeyA')
  // throw at the visible elf
  const aim=await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round,B=[[-360,-51],[0,-31],[360,-51],[-360,113],[0,133],[360,113]][r.bank];r.ready=0;r.until=r.t+2000;return [B[0],B[1]-60]}),p=await g.at(...aim)
  await g.page.mouse.click(p.x,p.y);await g.until('a hit gives one point',r=>r.score===1)
  // duck inside the warning
  await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round;r.ready=0;r.until=r.t+840});await g.page.keyboard.press('Space');await g.until('Space ducks',r=>r.ducked)
  // pause and resume with Escape
  await g.page.keyboard.press('Escape');await g.until('Escape pauses',(r,s)=>s.paused);const a=await g.round();await g.wait(500);const b=await g.round();assert.ok(a.paused);assert.equal(a.t,b.t,'the clock stands still')
  await g.page.keyboard.press('Escape');await g.until('Escape resumes',(r,s,t)=>!s.paused&&r.t>t,b.t)
  // hidden tab pauses and never resumes by itself
  await g.page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});assert.ok((await g.round()).paused)
  await g.page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await g.wait(400);assert.ok((await g.round()).paused)
  // a new window size keeps the round
  const s=(await g.round()).score;await g.page.setViewportSize({width:1000,height:700});await g.until('the round is drawn again',(r,s)=>s.paused&&r.live&&s.view.w<1200||s.view.h>800);await g.wait(1500);const c=await g.round();assert.ok(c.paused&&c.live);assert.equal(c.score,s)
  await g.tap('Resume');await g.until('Resume continues',(r,s)=>!s.paused)
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
test('two fingers: walking with the joystick while throwing, and the duck button',async()=>{
 const g=await open(PHONE);try{
  await g.play('easy');const cdp=await g.context.newCDPSession(g.page),touch=(type,...pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([p,id])=>({x:p.x,y:p.y,id}))})
  const v=await g.page.evaluate(()=>{const v=game.scene.getScene('Game').view;return {l:v.l,b:v.b}}),c=await g.at(v.l+104,v.b-96),far={x:c.x+45,y:c.y}
  await touch('touchStart',[c,1]);await touch('touchMove',[far,1]);await g.until('joystick walks',(r,s)=>s.touch.axis>.5&&s.player.x>30);const a=await g.round()
  const aim=await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round,B=[[-360,-51],[0,-31],[360,-51],[-360,113],[0,133],[360,113]][r.bank];r.ready=0;r.until=r.t+2000;return [B[0],B[1]-60]}),e=await g.at(...aim)
  await touch('touchStart',[far,1],[e,2]);await g.until('the other finger throws while walking',(r,s,x)=>r.score===1&&s.touch.axis>.5&&s.player.x>x,a.x)
  await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round;r.ready=0;r.until=r.t+840});const d=await g.spot('Duck');await touch('touchStart',[far,1],[e,2],[d,3]);await g.until('the Duck button ducks',r=>r.ducked)
  await touch('touchEnd');await g.until('the joystick stops',(r,s)=>s.touch.axis===0)
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
