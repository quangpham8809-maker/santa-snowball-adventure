// Builds a test version of the game (same code, plus a hook for the tests), serves it on this computer only,
// runs the browser tests in the installed Chrome, and stops again. Give file names to run only some tests.
import {build,preview} from 'vite'
import {readdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
const outDir='node_modules/.cache/e2e'
await build({mode:'test',logLevel:'error',build:{outDir,emptyOutDir:true,minify:false}})
const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:5190},logLevel:'error'})
process.env.GAME_URL='http://127.0.0.1:'+server.httpServer.address().port+'/'
const all=readdirSync('tests/e2e').filter(f=>f.endsWith('.test.mjs')).map(f=>'tests/e2e/'+f)
// --part=2/4 runs the second of four parts of about the same length. Every test file always ends up in exactly one part.
const args=process.argv.slice(2),part=args.map(a=>/^--part=(\d+)\/(\d+)$/.exec(a)).find(Boolean),WEIGHT={screens:4,menus:3,'village-settings':3},weight=f=>WEIGHT[f.slice(10,-9)]??2
let files=args.filter(a=>!a.startsWith('--'));if(!files.length)files=all
if(part){
 const parts=Array.from({length:+part[2]},()=>({sum:0,files:[]}));for(const f of [...files].sort((a,b)=>weight(b)-weight(a)||a.localeCompare(b))){const p=parts.reduce((a,b)=>b.sum<a.sum?b:a);p.sum+=weight(f);p.files.push(f)}
 files=parts[part[1]-1].files;console.log('part',part[1],'of',part[2]+':',files.join(' '))
}
// This test opens the finished game file, so it must be made from the code as it is now.
if(files.some(f=>f.includes('offline')))await build({logLevel:'error'})
const run=spawn(process.execPath,['--test','--test-concurrency='+(process.env.CI?1:3),...files],{stdio:['ignore','pipe','inherit']})
let out='';run.stdout.on('data',d=>{out+=d;process.stdout.write(d)})
run.on('close',code=>{
 if(process.env.GITHUB_ACTIONS)for(const l of new Set(out.split('\n').filter(l=>/^✖ (?!failing)|^  \S*Error/.test(l))))console.log('::error::'+l.trim())
 void server.close();process.exit(code??1)})
