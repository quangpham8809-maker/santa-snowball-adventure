import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {open} from './helper.mjs'
test('the finished file runs with the network switched off and asks for nothing',async()=>{
 const g=await open({viewport:{width:1280,height:720},offline:true,production:true},pathToFileURL(path.resolve('Santas-Snowball-Adventure.html')).href);try{
  await g.page.waitForFunction(()=>!document.querySelector('#loading'),null,{timeout:25000});await g.wait(1500)
  const menu=await g.page.screenshot();await g.page.mouse.click(520,372);await g.wait(1500);const levels=await g.page.screenshot();assert.notDeepEqual(menu,levels,'Play opens the next screen')
  assert.equal(await g.page.evaluate(()=>typeof window.game),'undefined','no test hook in the finished game')
  assert.deepEqual(g.requests.filter(u=>!/^(file|data|blob):/.test(u)),[]);assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
