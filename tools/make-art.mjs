// Draws every picture in the game: node tools/make-art.mjs
import fs from 'node:fs'
import {OUT} from './lib.mjs'
import {figures} from './figures.mjs'
fs.mkdirSync(OUT,{recursive:true});for(const f of fs.readdirSync(OUT))fs.unlinkSync(OUT+f)
figures()
for(const m of ['things','worlds'])if(fs.existsSync(`tools/${m}.mjs`))(await import(`./${m}.mjs`)).default()
console.log(fs.readdirSync(OUT).length,'pictures')
