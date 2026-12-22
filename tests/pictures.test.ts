import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {ITEMS,VILLAGE} from '../src/config/items.ts'
import {WORLDS} from '../src/config/worlds.ts'
import {POWER_IDS} from '../src/config/powerups.ts'
import {ACHIEVEMENTS} from '../src/config/achievements.ts'
import {BALLS} from '../src/config/ballStyles.ts'
const has=(k:string)=>assert.ok(fs.existsSync(new URL(`../src/assets/art/${k}.svg`,import.meta.url)),'missing picture '+k)
test('everything in the game has its own pictures',()=>{
 for(const c of ITEMS.characters)for(const p of ['head','torso','arm','leg'])has(p+'_'+c.id)
 for(const c of ITEMS.characters)for(const f of ['blink','happy','ouch'])has(`head_${c.id}_${f}`)
 for(const h of ITEMS.hats)if(h.id!=='none')has('hat_'+h.id)
 for(const o of ITEMS.outfits)if(o.id!=='none')for(const p of ['torso','arm','leg'])has(p+'_'+o.id)
 for(const b of ITEMS.snowballs){has('ball_'+b.id);assert.ok(BALLS[b.id],'no effect for '+b.id);has(BALLS[b.id].trail);has(BALLS[b.id].hit)}
 for(const p of ITEMS.pets)if(p.id!=='none')for(const f of ['','_blink','_happy','_ouch'])has('pet_'+p.id+f)
 for(const v of VILLAGE)for(const l of v.building?[1,2,3]:[1])has(`v_${v.id}_${l}`)
 for(const w of WORLDS)for(const k of [`w_${w.id}_sky`,`w_${w.id}_mid`,`w_${w.id}_ground`,`foe_${w.id}`,`foe_${w.id}_hit`,`bank_${w.id}`,`map_${w.id}`])has(k)
 for(const p of POWER_IDS)has('icon_power_'+p)
 for(const a of ACHIEVEMENTS)has(a.art)
})
test('the finished pictures belong to the drawings (run npm run art after changing one)',()=>{
 const dir=new URL('../src/assets/',import.meta.url),names=fs.readdirSync(new URL('art/',dir)).filter(f=>f.endsWith('.svg')).map(f=>f.slice(0,-4)).sort(),index=JSON.parse(fs.readFileSync(new URL('pictures/index.json',dir),'utf8')),h=createHash('sha256')
 for(const n of names){h.update(n+fs.readFileSync(new URL(`art/${n}.svg`,dir),'utf8').replace(/\r/g,''));assert.ok(fs.statSync(new URL(`pictures/${n}.webp`,dir)).size>50);assert.equal(index.sizes[n].length,2)}
 assert.equal(index.drawings,h.digest('hex'));assert.equal(fs.readdirSync(new URL('pictures/',dir)).length,names.length+1)
})
test('trail and impact are different for all snowballs',()=>{const l=ITEMS.snowballs.map(b=>JSON.stringify(BALLS[b.id]));assert.equal(new Set(l).size,l.length)})
