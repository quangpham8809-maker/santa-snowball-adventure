import test from 'node:test'
import assert from 'node:assert/strict'
import {open,DESKTOP} from './helper.mjs'
test('menu buttons lead to working screens',async()=>{
 const g=await open(DESKTOP);try{
  for(const [name,scene] of [['Play','Levels'],['Choose World','Map'],['Characters','Shop'],['Item Shop','Shop'],['My Village','Village'],['Pets','Shop'],['Trophy Room','Trophies'],['Settings','Settings'],['Kids Mode','Game']]){await g.tap(name);await g.on(scene);await g.go('Menu')}
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
test('buying, wearing, no double purchase, and everything is there after a reload',async()=>{
 const g=await open(DESKTOP);try{
  await g.page.evaluate(()=>{services.progress.data.flakes=40;services.progress.changed()})
  await g.go('Shop',{cat:'characters'});const pic=async id=>{const p=await g.spot('item-'+id);await g.page.mouse.click(p.x,p.y);await g.wait(500)}
  await pic('snowman');assert.equal((await g.save()).flakes,40,'trying is free')
  await g.tap('Buy');await g.tap('Yes');await g.wait(400);let d=await g.save();assert.ok(d.owned.characters.includes('snowman'));assert.equal(d.equipped.characters,'snowman');const left=d.flakes
  assert.equal(await g.spot('Buy'),null,'cannot buy it again');await pic('dragon');assert.equal(await g.spot('Buy'),null,'cannot afford it')
  await pic('santa');await g.tap('Equip');assert.equal((await g.save()).equipped.characters,'santa')
  await g.go('Shop',{cat:'pets'});await pic('puppy');if(left>=20){await g.tap('Buy');await g.tap('Yes')}
  d=await g.save();assert.ok(d.flakes>=0);await g.wait(700);await g.page.reload();await g.on('Menu');const e=await g.save();assert.deepEqual(e.owned,d.owned);assert.deepEqual(e.equipped,d.equipped)
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
