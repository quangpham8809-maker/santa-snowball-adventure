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
const run=spawn(process.execPath,['--test','--test-concurrency=3',...(process.argv.length>2?process.argv.slice(2):all)],{stdio:'inherit'})
run.on('exit',code=>{void server.close();process.exit(code??1)})
