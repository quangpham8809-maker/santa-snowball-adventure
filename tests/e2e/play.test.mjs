import test from 'node:test'
import assert from 'node:assert/strict'
import {open,PHONE,DESKTOP} from './helper.mjs'
test('keyboard, mouse, ducking, pause and hidden tab',async()=>{
 const g=await open(DESKTOP);try{
  await g.play('easy')
  await g.page.keyboard.down('KeyD');await g.until('D walks right',({r,s})=>s.player.x>60);await g.page.keyboard.up('KeyD');const moving=await g.round()
  await g.page.keyboard.down('KeyA');await g.until('A walks left',({r,s,x:x})=>s.player.x<x-60,moving.x);await g.page.keyboard.up('KeyA')
  // throw at the visible elf
  const aim=await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round,B=[[-360,-51],[0,-31],[360,-51],[-360,113],[0,133],[360,113]][r.bank];r.ready=0;r.until=r.t+2000;return [B[0],B[1]-60]}),p=await g.at(...aim)
  await g.page.mouse.click(p.x,p.y);await g.until('a hit gives one point',({r})=>r.score===1)
  // duck inside the warning
  await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round;r.ready=0;r.until=r.t+840});await g.page.keyboard.press('Space');await g.until('Space ducks',({r})=>r.ducked)
  // pause and resume with Escape
  await g.page.keyboard.press('Escape');await g.until('Escape pauses',({r,s})=>s.paused);const a=await g.round();await g.wait(500);const b=await g.round();assert.ok(a.paused);assert.equal(a.t,b.t,'the clock stands still')
  await g.page.keyboard.press('Escape');await g.until('Escape resumes',({r,s,x:t})=>!s.paused&&r.t>t,b.t)
  // hidden tab pauses and never resumes by itself
  await g.page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});assert.ok((await g.round()).paused)
  await g.page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await g.wait(400);assert.ok((await g.round()).paused)
  // a new window size keeps the round
  const s=(await g.round()).score;await g.page.setViewportSize({width:1000,height:700});await g.until('the round is drawn again',({r,s})=>s.paused&&r.live&&s.view.w<1200||s.view.h>800);await g.wait(1500);const c=await g.round();assert.ok(c.paused&&c.live);assert.equal(c.score,s)
  await g.tap('Resume');await g.until('Resume continues',({r,s})=>!s.paused)
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
test('touch: tap or hold the snow beside the player to walk, throw with another finger, and duck',async()=>{
 const g=await open({...PHONE,deviceScaleFactor:1});try{
  await g.play('easy');const cdp=await g.context.newCDPSession(g.page),touch=(type,...pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([p,id])=>({x:p.x,y:p.y,id}))}),tap=async p=>{await touch('touchStart',[p,1]);await g.wait(40);await touch('touchEnd')}
  await g.page.evaluate(()=>{game.scene.getScene('Game').round.until=1e6})
  // a tap to the right and one to the left walk there, stop there and throw nothing
  await tap(await g.at(220,250));await g.until('a tap to the right walks there',({r,s})=>Math.abs(s.player.x-220)<2)
  await g.wait(300);assert.ok(Math.abs((await g.round()).x-220)<2,'stays there')
  await tap(await g.at(-300,210));await g.until('a tap to the left walks there',({r,s})=>Math.abs(s.player.x+300)<2)
  await tap(await g.at(-180,110));await g.until('the gap between the snow heaps is for walking too',({r,s})=>Math.abs(s.player.x+180)<2)
  assert.equal(await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round;return r.hits+r.misses}),0,'walking throws nothing')
  // the player follows a finger that is held, while another finger throws and a third ducks
  const near=await g.at(-100,260),far=await g.at(380,260);await touch('touchStart',[near,1]);await g.until('walks to the finger',({r,s})=>Math.abs(s.player.x+100)<2);await touch('touchMove',[far,1])
  const aim=await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round,B=[[-360,-51],[0,-31],[360,-51],[-360,113],[0,133],[360,113]][r.bank];r.ready=0;r.until=r.t+2000;return [B[0],B[1]-60]}),e=await g.at(...aim)
  await touch('touchStart',[far,1],[e,2]);await g.until('the other finger throws and the walk goes on',({r,s})=>r.score===1&&Math.abs(s.player.x-380)<2)
  await g.page.evaluate(()=>{const r=game.scene.getScene('Game').round;r.ready=0;r.until=r.t+840});const d=await g.spot('Duck');await touch('touchStart',[far,1],[e,2],[d,3]);await g.until('the Duck button ducks',({r})=>r.ducked)
  await touch('touchEnd');assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
