import test from 'node:test'
import assert from 'node:assert/strict'
import {open,PHONE,TABLET} from './helper.mjs'
for(const [name,o] of Object.entries({phone:PHONE,tablet:TABLET,wide:{viewport:{width:1680,height:720}},'16:10':{viewport:{width:1280,height:800}}}))test('fits the screen without stretching: '+name,async()=>{
 const g=await open(o);try{await g.play('easy');const r=await g.page.evaluate(()=>{const c=game.canvas.getBoundingClientRect(),s=game.scene.getScene('Game'),d=s.touch.duckButton,k=c.width/s.view.w;return {w:c.width,h:c.height,W:innerWidth,H:innerHeight,ratio:(c.width/game.canvas.width)/(c.height/game.canvas.height),duck:164*k,inside:d.x+82<=s.view.r&&d.y+75<=s.view.b,scroll:document.documentElement.scrollHeight<=innerHeight}})
  assert.ok(Math.abs(r.w-r.W)<3&&Math.abs(r.h-r.H)<3,JSON.stringify(r));assert.ok(Math.abs(r.ratio-1)<.01);assert.ok(r.duck>=80);assert.ok(r.inside&&r.scroll);assert.deepEqual(g.errors,[])}finally{await g.close()}
})
