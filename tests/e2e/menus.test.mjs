import test from 'node:test'
import assert from 'node:assert/strict'
import {withGame,DESKTOP} from './helper.mjs'
test('menu buttons lead to working screens',t=>withGame(t,DESKTOP,async g=>{
  for(const [name,scene] of [['Play','Levels'],['Choose World','Map'],['Characters','Shop'],['Item Shop','Shop'],['My Village','Village'],['Pets','Shop'],['Trophy Room','Trophies'],['Settings','Settings'],['Kids Mode','Game']]){await g.tap(name);await g.on(scene);await g.go('Menu')}
  assert.deepEqual(g.errors,[])
}))
test('buying, wearing, no double purchase, and everything is there after a reload',t=>withGame(t,DESKTOP,async g=>{
  await g.page.evaluate(()=>{services.progress.data.flakes=40;services.progress.changed()})
  await g.go('Shop',{cat:'characters'});const pic=id=>g.tap('item-'+id)
  await pic('snowman');assert.equal((await g.save()).flakes,40,'trying is free')
  await g.tap('Buy');await g.tap('Yes');let d=await g.save();assert.ok(d.owned.characters.includes('snowman'));assert.equal(d.equipped.characters,'snowman');const left=d.flakes
  assert.equal(await g.spot('Buy'),null,'cannot buy it again');await pic('dragon');assert.equal(await g.spot('Buy'),null,'cannot afford it')
  await pic('santa');await g.tap('Equip');assert.equal((await g.save()).equipped.characters,'santa')
  await g.go('Shop',{cat:'pets'});await pic('puppy');if(left>=20){await g.tap('Buy');await g.tap('Yes')}
  d=await g.save();assert.ok(d.flakes>=0);await g.saved();await g.page.reload();await g.on('Menu');const e=await g.save();assert.deepEqual(e.owned,d.owned);assert.deepEqual(e.equipped,d.equipped)
  assert.deepEqual(g.errors,[])
}))
