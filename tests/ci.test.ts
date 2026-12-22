import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isProtected,problems,SUMMARY} from '../tools/ci.mjs'
const pull={type:'pull_request',parameters:{}},checks=(strict=true,context=SUMMARY,integration_id=15368)=>({type:'required_status_checks',parameters:{strict_required_status_checks_policy:strict,required_status_checks:[{context,integration_id}]}})
const needs=(o:Record<string,string>={},main='false')=>({build:{result:o.build??'success'},protection:{result:o.protection??'success',outputs:{protected:main}},'browser-tests':{result:o.tests??'success'}})
test('main counts as protected only with a pull request, the summary and an up-to-date branch',()=>{
 assert.equal(isProtected([pull,checks()]),true)
 for(const bad of [null,{},[],[pull],[checks()],[pull,checks(false)],[pull,checks(true,'build')],[pull,checks(true,SUMMARY,1)],[pull,{type:'code_scanning'}]])assert.equal(isProtected(bad),false,JSON.stringify(bad))
})
test('the summary passes only when every job has passed',()=>{
 for(const event of ['pull_request','push','schedule','workflow_dispatch'])assert.deepEqual(problems(needs(),event),[])
 for(const job of ['build','protection','tests'])for(const r of ['failure','cancelled','skipped'])assert.equal(problems(needs({[job]:r}),'pull_request').length,1,job+' '+r)
 assert.equal(problems({},'pull_request').length,3)
})
test('browser tests may be skipped only after a merge to a protected main',()=>{
 const skipped=(main:string,event:string)=>problems(needs({tests:'skipped'},main),event).length
 assert.equal(skipped('true','push'),0)
 assert.equal(skipped('false','push'),1)
 for(const event of ['pull_request','schedule','workflow_dispatch'])assert.equal(skipped('true',event),1,event)
 assert.equal(problems(needs({tests:'failure'},'true'),'push').length,1)
 assert.equal(problems(needs({tests:'skipped',protection:'failure'},'true'),'push').length,2)
})
test('the workflow keeps its promises',()=>{
 const y=readFileSync('.github/workflows/pages.yml','utf8')
 assert.ok(y.includes('name: '+SUMMARY));assert.ok(!/^\s*pull_request_target/m.test(y));assert.ok(/^permissions: \{\}/m.test(y));assert.ok(!y.includes('actions/cache@'))
 for(const [,ref] of y.matchAll(/uses: \S+@(\S+)/g))assert.match(ref,/^[0-9a-f]{40}$/)
})
