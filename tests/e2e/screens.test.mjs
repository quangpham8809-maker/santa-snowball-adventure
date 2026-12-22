import test from 'node:test'
import assert from 'node:assert/strict'
import {withGame,PHONE,TABLET} from './helper.mjs'
for(const [name,o] of Object.entries({phone:PHONE,tablet:TABLET,wide:{viewport:{width:1680,height:720}},'16:10':{viewport:{width:1280,height:800}}}))test('fits the screen without stretching: '+name,t=>withGame(t,o,async g=>{await g.play('easy');const r=await g.page.evaluate(()=>{const c=game.canvas.getBoundingClientRect(),s=game.scene.getScene('Game'),d=s.touch.duckButton,k=c.width/s.view.w;return {w:c.width,h:c.height,W:innerWidth,H:innerHeight,ratio:(c.width/game.canvas.width)/(c.height/game.canvas.height),duck:164*k,inside:d.x+82<=s.view.r&&d.y+75<=s.view.b,scroll:document.documentElement.scrollHeight<=innerHeight}})
  assert.ok(Math.abs(r.w-r.W)<3&&Math.abs(r.h-r.H)<3,JSON.stringify(r));assert.ok(Math.abs(r.ratio-1)<.01);assert.ok(r.duck>=80);assert.ok(r.inside&&r.scroll);assert.deepEqual(g.errors,[])
}))
test('iPhone: a low, wide page, turned back and forth, always filled to the edges',t=>{
 const ua='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.0.0 Mobile/15E148 Safari/604.1'
 return withGame(t,{viewport:{width:788,height:294},hasTouch:true,isMobile:true,deviceScaleFactor:3,userAgent:ua},async g=>{
  const check=async()=>{const r=await g.page.evaluate(()=>{const c=game.canvas.getBoundingClientRect(),s=game.scene.getScene('Menu'),v=s.view,out=[];for(const o of s.children.list)if(['Settings','Sound'].includes(o.name)&&(o.x+46>v.r||o.y+44>v.b))out.push(o.name);return {page:[innerWidth,innerHeight],canvas:[c.x,c.y,c.width,c.height].map(Math.round),shape:Math.abs(v.w/v.h-innerWidth/innerHeight),out,fit:document.querySelector('meta[name=viewport]').content}})
   assert.deepEqual(r.canvas,[0,0,...r.page]);assert.ok(r.shape<.02,'not stretched');assert.deepEqual(r.out,[]);assert.ok(!r.fit.includes('cover'))}
  await check();await g.page.setViewportSize({width:390,height:664});await g.wait(300);await g.page.setViewportSize({width:844,height:340});await g.wait(150);await g.page.setViewportSize({width:788,height:294});await g.poll(()=>g.page.evaluate(()=>{const c=game.canvas.getBoundingClientRect(),s=game.scene.getScene('Menu');return Math.round(c.width)===innerWidth&&Math.round(c.height)===innerHeight&&s.sys.isActive()&&Math.abs(s.view.w/s.view.h-innerWidth/innerHeight)<.02}),async()=>'The game did not take the new size');await g.ready('Settings');await check()
  assert.deepEqual(g.errors,[])
 })
})
