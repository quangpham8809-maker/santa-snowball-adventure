import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {withGame} from './helper.mjs'
test('the finished file runs with the network switched off and asks for nothing',t=>withGame(t,{viewport:{width:1280,height:720},offline:true,production:true},async g=>{
  // The finished game has no test hook, so this counts pictures drawn by the browser as well as time.
  const settle=async()=>{await g.wait(1500);await g.page.evaluate(()=>new Promise(ok=>{let n=20;const next=()=>n--?requestAnimationFrame(next):ok();next()}))}
  await g.page.waitForFunction(()=>!document.querySelector('#loading'),null,{timeout:25000});await settle()
  const menu=await g.page.screenshot();await g.page.mouse.click(520,372);await settle();const levels=await g.page.screenshot();assert.notDeepEqual(menu,levels,'Play opens the next screen')
  assert.equal(await g.page.evaluate(()=>typeof window.game),'undefined','no test hook in the finished game')
  assert.deepEqual(g.requests.filter(u=>!/^(file|data|blob):/.test(u)),[]);assert.deepEqual(g.errors,[])
},pathToFileURL(path.resolve('Santas-Snowball-Adventure.html')).href))
