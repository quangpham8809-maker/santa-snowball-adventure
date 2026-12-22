import test from 'node:test'
import assert from 'node:assert/strict'
import {open,PHONE,TABLET} from './helper.mjs'
test('village: drag out, move, no overlap, upgrade, put away with a question',async()=>{
 const g=await open(TABLET);try{
  await g.page.evaluate(()=>{const d=services.progress.data;d.inventory={santahouse:1,xmastree:2};d.flakes=300})
  await g.go('Village');const drag=async(from,x,y)=>{const to=await g.at(x,y);await g.page.mouse.move(from.x,from.y);await g.page.mouse.down();await g.page.mouse.move((from.x+to.x)/2,(from.y+to.y)/2);await g.page.mouse.move(to.x,to.y,{steps:4});await g.page.mouse.up();await g.wait(500)}
  await drag(await g.spot('tray-santahouse'),-200,100);let d=await g.save();assert.equal(d.village.length,1);const [h]=d.village
  await drag(await g.spot('tray-xmastree'),h.x,h.y);assert.equal((await g.save()).village.length,1,'things never overlap')
  await drag(await g.spot('tray-xmastree'),250,150);assert.equal((await g.save()).village.length,2)
  await drag(await g.at(h.x,h.y-40),150-0,h.y-60);const moved=(await g.save()).village.find(v=>v.uid===h.uid);assert.notEqual(moved.x,h.x,'moves freely')
  const p=await g.at(moved.x,moved.y-40);await g.page.mouse.click(p.x,p.y);await g.wait(300);await g.tap('Upgrade');assert.equal((await g.save()).village.find(v=>v.uid===h.uid).level,2)
  await g.page.mouse.click(p.x,p.y);await g.wait(300);await g.tap('Put away');assert.equal((await g.save()).village.length,2,'asks first');await g.tap('Yes');d=await g.save();assert.equal(d.village.length,1);assert.equal(d.inventory.santahouse,1)
  await g.wait(600);await g.page.reload();await g.on('Menu');const spots=v=>v.map(({item,x,y,level})=>({item,x,y,level}));assert.deepEqual(spots((await g.save()).village),spots(d.village))
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
test('sound settings, parent gate, limits, export and import',async()=>{
 const g=await open(PHONE);try{
  await g.go('Settings');const before=(await g.save()).audio.music;await g.tap('music-');await g.tap('Mute all');let a=(await g.save()).audio;assert.ok(a.music<before);assert.equal(a.muted,true)
  await g.tap('Grown-ups');await g.tap('gate-wrong');assert.equal(await g.page.evaluate(()=>game.scene.isActive('Parent')),false);await g.tap('Grown-ups');await g.tap('gate-right');await g.on('Parent')
  await g.tap('Only Kids Mode');await g.tap('choice-15');await g.page.evaluate(()=>{services.progress.data.flakes=77})
  await g.tap('Export');const text=await g.page.locator('textarea').inputValue();assert.equal(JSON.stringify(JSON.parse(text)).includes('77'),true);await g.page.getByText('Close').click()
  await g.tap('Reset');assert.equal((await g.save()).flakes,77);await g.tap('gate-right');assert.equal((await g.save()).flakes,77,'asks once more');await g.tap('Yes');assert.equal((await g.save()).flakes,0)
  await g.tap('Import');await g.page.locator('textarea').fill('{"bad":1');await g.page.getByText('Load',{exact:true}).click();assert.match(await g.page.locator('.copybox p').textContent(),/Nothing was changed/)
  await g.page.locator('textarea').fill(text);await g.page.getByText('Load',{exact:true}).click();await g.on('Menu');assert.equal((await g.save()).flakes>=77,true)
  await g.go('Levels',{world:0});await g.tap('mode-hard');await g.tap('level-1');await g.on('Game');assert.equal(await g.page.evaluate(()=>game.scene.getScene('Game').round.cfg.mode),'kids','the limit set by a parent is kept')
  await g.page.evaluate(()=>{services.session.ms=16*60000});await g.go('Break').catch(()=>{});assert.ok(await g.spot('Play more'))
  assert.deepEqual(g.errors,[])
 }finally{await g.close()}
})
