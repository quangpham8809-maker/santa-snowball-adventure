import test from 'node:test'
import assert from 'node:assert/strict'
import {open,DESKTOP} from './helper.mjs'
test('several rounds in a row, with results, next level and saved rewards',async()=>{
 const g=await open(DESKTOP);try{
  await g.play('kids')
  for(let i=0;i<3;i++){
   await g.page.waitForFunction(()=>game.scene.getScene('Game').started)
   await g.page.evaluate(()=>{const s=game.scene.getScene('Game');s.round.score=20;s.round.flakes=12;s.round.t=s.round.cfg.duration-60});await g.until('the round ends',({r,s})=>!r.live&&s.done);await g.wait(300)
   const d=await g.save();assert.equal(d.stats.rounds,10+i);assert.equal(d.stars['0:'+i],3)
   await g.newRound(()=>g.tap('Next'))
  }
  assert.equal(await g.page.evaluate(()=>game.scene.getScene('Game').info.level),3)
  assert.equal(await g.page.evaluate(()=>game.scene.getScene('Game').round.lives),Infinity)
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
test('every power-up works on screen, waits during a pause and is gone in the next round',async()=>{
 const g=await open(DESKTOP);try{
  await g.play('easy')
  for(const p of ['shield','rapid','freeze','double','triple','magnet','giant','rainbow','golden','life']){await g.page.evaluate(p=>game.scene.getScene('Game').round.activate(p),p);await g.wait(120)}
  assert.equal((await g.round()).effects.length,8)
  await g.page.keyboard.press('Escape');await g.until('Escape pauses',({r,s})=>s.paused);const left=()=>g.page.evaluate(()=>game.scene.getScene('Game').round.remaining('double')),a=await left();await g.wait(400);assert.equal(await left(),a)
  await g.newRound(()=>g.tap('Restart'));assert.deepEqual((await g.round()).effects,[])
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
