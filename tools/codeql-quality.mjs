// Reads CodeQL's own measurements of a Java analysis and stops if the quality is too low.
import fs from 'node:fs'
const LIMIT=85,NEEDED=['Percentage of calls with call target','Percentage of expressions with known type']
const rows=new Map(fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/).map(l=>/^"?(.*?)"?,"?([\d.]+)"?$/.exec(l)).filter(Boolean).map(m=>[m[1],Number(m[2])]))
let bad=false
for(const name of NEEDED){
 const v=rows.get(name),ok=v!==undefined&&v>=LIMIT;bad||=!ok
 console.log(`::${ok?'notice':'error'} title=CodeQL Java quality::${name}: ${v===undefined?'not measured':v.toFixed(1)+' %'} (limit ${LIMIT} %)`)
}
process.exit(bad?1:0)
