import fs from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
const read=f=>fs.readFileSync(f,'utf8')
const art=Object.fromEntries(fs.readdirSync('public/art').map(f=>[f.slice(0,-4),'data:image/svg+xml;base64,'+fs.readFileSync('public/art/'+f).toString('base64')]))
const js=stripTypeScriptTypes(['rules.ts','sound.ts','play.ts'].map(read).join('\n').replace(/^import .*/gm,'').replace("'/art/'+k+'.svg'",'assets[k]')).replaceAll('export ','')
const code='const assets='+JSON.stringify(art)+';\n'+js+`
const canvas=document.createElement('canvas')
canvas.width=2200;canvas.height=1440
document.getElementById('stage').append(canvas)
const context=canvas.getContext('2d');context.scale(2,2)
boot(context,draw=>{function frame(){draw();requestAnimationFrame(frame)}frame()})
`
new Function(code)
fs.writeFileSync('Elf-Snowball-Fight.html',read('index.html').replace(/<script.*<\/script>/,()=>'<script>'+code+'</script>'))
