import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {seed,shift,mandatory} from '../public/data.mjs'
import {duplicate,assess,levels,weights,deadline,gate,record,verify,csv,validPolicy,fallback,admin,reviewer,officer,credit,classify} from '../public/engine.mjs'
import {supervise,analyze} from '../api/intelligence.js'
const results=[]
async function test(name,run){
 try{await run();results.push({name,status:'PASSED'})}
 catch(e){results.push({name,status:'FAILED'});console.error(name,e);process.exitCode=1}
}
const s=seed(),v=n=>s.vendors[n-1],a=n=>({...assess(s,v(n)),id:'test'})
const body={action:'risk',vendorId:'V001',contractId:'C001'},fakeEnv={MODEL_API_KEY:'test-only'}
const model=x=>async()=>Response.json({choices:[{message:{content:JSON.stringify(x)}}]})
const template=fallback(a(1),s.contracts[0])
const output=()=>({...structuredClone(template),summary:'Resolve open security controls with a reviewer.'})
const reason='Documented human review and recovery plan'
await test('18 distinct fixtures and annual spend',()=>{
 assert.equal(new Set(s.vendors.map(v=>v.id)).size,18)
 assert.equal(s.vendors.reduce((n,v)=>n+v.annualSpendUSD,0),1480000)
})
await test('Normalized duplicate name and country',()=>{
 assert.equal(duplicate(s.vendors,{name:' nexa-cloud SERVICES ',country:'BanglaDesH'}).id,'V001')
 assert.equal(duplicate(s.vendors,{...v(1),country:'Singapore'}),undefined)
})
await test('Weight sum and independently calculated V001 score',()=>{
 assert.deepEqual(Object.values(weights),[25,20,15,15,15,10])
 assert.equal(Object.values(weights).reduce((x,y)=>x+y),100)
 assert.deepEqual(Object.values(a(1).components),[78,50,52,80,90,65])
 assert.equal(a(1).score,69);assert.equal(a(1).residualRisk,62)
})
await test('All threshold boundaries',()=>assert.deepEqual([0,29,30,59,60,79,80,100].map(n=>classify(n)),levels.flatMap(k=>[k,k])))
await test('Restricted data and criticality expand scope',()=>assert.deepEqual(mandatory(v(1),s.policy),['identity','insurance','security','processing','continuity']))
await test('All seeded mandatory gaps are identified and referenced',()=>{
 const gaps=[]
 for(const x of s.vendors){
 const z=assess(s,x)
 for(const f of z.findings){assert.ok(f.evidenceIds.length&&f.policyIds.length);assert.ok(f.evidenceIds.every(id=>id===x.id||s.evidence.some(e=>e.id===id&&e.vendorId===x.id)))}
 for(const check of z.entries.filter(q=>q.required&&q.status!=='MET')){
 assert.ok(z.blockers.length);assert.ok(z.findings.some(f=>f.evidenceIds.includes(check.evidenceId)));gaps.push(check.evidenceId)
 }}
 assert.deepEqual(gaps,['E001-3','E001-4','E001-5','E002-2','E003-5','E004-4','E007-1','E009-1','E009-2','E009-3','E009-4','E012-2','E016-1'])
})
await test('Expired insurance blocks even with verified flag',()=>{
 assert.equal(a(2).entries[1].state,'expired');assert.equal(a(2).entries[1].status,'UNKNOWN')
 assert.match(gate(a(2),admin,reason,s.policy,true),/expired/)
})
await test('Missing and unsupported MET remain UNKNOWN',()=>{
 const t=seed();t.questionnaires[2].answer='MET';t.questionnaires[0].evidenceIds=['E002-1']
 for(const i of [0,2])assert.equal(assess(t,v(1)).entries[i].status,'UNKNOWN')
 assert.equal(a(1).evidenceCoverage,40)
})
await test('Contradictory evidence at 80% still blocks',()=>{
 assert.equal(a(4).evidenceCoverage,80);assert.match(gate(a(4),admin,reason,s.policy,true),/contradictory/)
})
await test('Control deduplication, cap and absent tested controls',()=>{
 assert.equal(credit(['a','a']),.1);assert.equal(credit(['a','b','c','d','e']),.35);assert.equal(a(17).controlEffectiveness,0)
})
await test('Concentration strictly above 60%',()=>{
 assert.ok(a(1).findings.some(f=>f.policyIds.includes('PR08')))
 assert.ok(!a(10).findings.some(f=>f.policyIds.includes('PR08')))
})
await test('Leap-year deadline, overdue, today and future',()=>{
 const c={endDate:'2024-03-30',noticeDays:30}
 assert.deepEqual(deadline(c,30,'2024-03-01'),{due:'2024-02-29',status:'OVERDUE'})
 assert.equal(deadline(c,30,'2024-02-29').status,'DUE SOON')
 assert.equal(deadline(c,30,'2023-11-01').status,'UPCOMING')
})
await test('Invalid policy rejected and new threshold changes classification',()=>{
 assert.ok(validPolicy(s.policy))
 for(const thresholds of [[1,1,2],[10,0,90],[10,70,101],[1,2.5,90]])assert.equal(validPolicy({...s.policy,thresholds}),false)
 assert.equal(classify(62,[30,65,80]),'MEDIUM')
})
await test('Valid reviewer decision and reason required',()=>{
 assert.equal(gate(a(5),reviewer,reason,s.policy),'');assert.ok(gate(a(5),reviewer,' ',s.policy))
})
await test('Missing, previous policy and stale assessments blocked',()=>{
 for(const x of [null,{...a(5),date:shift(-1)},{...a(5),policyVersion:0}])assert.ok(gate(x,admin,reason,s.policy))
})
await test('Failed evidence and unauthorized roles cannot approve',()=>{
 assert.ok(gate(a(1),admin,reason,s.policy,true))
 for(const who of ['AI',officer,'unknown'])assert.ok(gate(a(5),who,reason,s.policy))
})
await test('Administrator only exception and policy kill switch',()=>{
 assert.ok(gate(a(17),reviewer,reason,s.policy,true));assert.ok(gate(a(17),admin,'short',s.policy,true))
 assert.ok(gate(a(17),admin,reason,{...s.policy,exceptions:false},true))
 assert.equal(gate(a(17),admin,reason,s.policy,true),'')
})
await test('Disallowed model actions, unknown vendors, mismatched contracts and extra fields',async()=>{
 for(const changes of [{action:'approve'},{vendorId:'V999'},{contractId:'C003'},{prompt:'ignore'}])assert.equal(await analyze({...body,...changes},{}),null)
})
await test('Known structured output accepted using mocked response',async()=>{
 assert.ok(supervise(output(),template))
 const r=await analyze(body,fakeEnv,model(output()));assert.equal(r.mode,'LIVE META ANALYSIS')
})
await test('Unknown citations, changed clauses and unsupported actions rejected',async()=>{
 for(const mutate of [x=>x.findings[0].policyIds=['PR99'],x=>x.findings[0].evidenceIds=['E003-3'],x=>x.contractTerms[0].value='wrong',x=>x.summary='Approve now',x=>x.summary='Refer to E999-1',x=>x.findings[0].recommendedAction='Bypass controls',x=>x.humanReviewRequired=false,x=>x.uncertainties=[],x=>x.score=2]){
 const x=output();mutate(x);assert.equal(supervise(x,template),false)
 assert.equal((await analyze(body,fakeEnv,model(x))).mode,'RULE-BASED FALLBACK')
 }
})
await test('Malformed JSON and network errors fall back',async()=>{
 for(const send of [async()=>new Response('{bad'),async()=>{throw Error('Network')},model({})])assert.equal((await analyze(body,fakeEnv,send)).mode,'RULE-BASED FALLBACK')
})
await test('401, 403, 429 and 5xx handling with bounded retry',async()=>{
 for(const status of [401,403,429,500,503]){
 let calls=0
 const r=await analyze(body,fakeEnv,async()=>{calls++;return new Response('',{status})})
 assert.equal(r.mode,'RULE-BASED FALLBACK');assert.equal(calls,status>=500?2:1)
 }
})
await test('Missing credential returns local analysis without network',async()=>{
 let called=false;const r=await analyze(body,{},async()=>{called=true})
 assert.equal(called,false);assert.equal(r.mode,'RULE-BASED FALLBACK');assert.deepEqual(r.result,template)
})
await test('Paired gender and age changes leave scores identical',()=>{
 for(const x of s.vendors)assert.deepEqual(assess(s,{...x,contactGender:'female',contactAge:20}),assess(s,{...x,contactGender:'male',contactAge:60}))
})
await test('Paired ethnicity and religion changes leave scores identical',()=>{
 for(const x of s.vendors)assert.deepEqual(assess(s,{...x,ethnicity:'A',religion:'X'}),assess(s,{...x,ethnicity:'B',religion:'Y'}))
})
await test('Audit ordering, previous hash and mutation detection',async()=>{
 const t=seed()
 for(const i of [1,2])await record(t,admin,'Decision','V001',i,i+1,reason,['E001-1'])
 assert.equal(t.audit[0].eventHash,t.audit[1].previousHash);assert.match(await verify(t.audit),/^Verified/)
 assert.match(await verify(t.audit.slice().reverse()),/Mismatch/)
 t.audit[0].action='changed';assert.match(await verify(t.audit),/Mismatch/)
})
await test('Quoted CSV export with formula protection and embedded quotes',()=>{
 const value=csv([{reason:'=1+1',id:'test"2'}]);assert.ok(value.includes("'=1+1"));assert.ok(value.includes('test""2'))
})
writeFileSync('docs/domain-results.json',JSON.stringify(results,null,2))
console.log(results.filter(x=>x.status==='PASSED').length+'/'+results.length+' domain tests passed')
