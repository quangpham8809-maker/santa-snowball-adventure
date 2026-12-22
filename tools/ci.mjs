// Decisions for the GitHub workflow, kept here so that they have ordinary tests.
//   node tools/ci.mjs protected            does main demand the summary before a merge?
//   node tools/ci.mjs summary              have all jobs that must pass really passed?
import {appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export const SUMMARY='CI summary'
const GITHUB_ACTIONS=15368
/** True only if nobody can change main without a pull request, brought up to date with main, whose summary has passed. */
export function isProtected(rules){
 if(!Array.isArray(rules))return false
 const checks=rules.filter(r=>r?.type==='required_status_checks').map(r=>r.parameters??{})
 return rules.some(r=>r?.type==='pull_request')&&checks.some(p=>p.strict_required_status_checks_policy===true)&&
  checks.some(p=>p.required_status_checks?.some(c=>c.context===SUMMARY&&c.integration_id===GITHUB_ACTIONS))
}
/** Gives a list of problems. An empty list means that everything needed has passed. Skipped is not passed. */
export function problems(needs,event){
 const out=[]
 for(const job of ['build','protection','browser-tests']){
  const result=needs?.[job]?.result??'missing'
  if(result==='success')continue
  // The one exception: after a merge, when main demands that the same tests have passed on the pull request.
  if(job==='browser-tests'&&result==='skipped'&&event==='push'&&needs?.protection?.result==='success'&&needs.protection.outputs?.protected==='true')continue
  out.push(job+': '+result)
 }
 return out
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv[2]==='protected'){
  let rules=null
  try{
   const r=await fetch(`${process.env.GITHUB_API_URL}/repos/${process.env.GITHUB_REPOSITORY}/rules/branches/main`,{headers:{accept:'application/vnd.github+json',authorization:'Bearer '+process.env.GITHUB_TOKEN}})
   if(r.ok)rules=await r.json();else console.log('::warning::The rules for main could not be read: '+r.status)
  }catch(e){console.log('::warning::The rules for main could not be read: '+e.message)}
  const ok=isProtected(rules);appendFileSync(process.env.GITHUB_OUTPUT,`protected=${ok}\n`)
  console.log(ok?`main demands "${SUMMARY}" before a merge.`:`::notice::main does not demand an up-to-date pull request with "${SUMMARY}" yet, so the browser tests also run after a merge.`)
 }else if(process.argv[2]==='summary'){
  const list=problems(JSON.parse(process.env.NEEDS),process.env.GITHUB_EVENT_NAME)
  for(const p of list)console.log('::error::Not passed: '+p)
  if(!list.length)console.log('Everything that must pass has passed.')
  process.exitCode=list.length?1:0
 }else throw new Error('Say protected or summary')
}
