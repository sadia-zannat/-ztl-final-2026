import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const domain=JSON.parse(readFileSync('docs/domain-results.json'))
const port=process.env.SMOKE_PORT||4294
const base=process.env.SMOKE_URL||'http://127.0.0.1:'+port
const local=!process.env.SMOKE_URL
const server=local?spawn(process.execPath,['tests/server.mjs'],{env:{...process.env,PORT:port,MODEL_API_KEY:''}}):null
const routes=[],features={},errors=[],checks=[]
const report={environment:local?'Local Chromium · synthetic data · no model key':'Remote Chromium · '+base,domain,routes,features,checks,errors,liveProvider:'NOT TESTED'}
let browser,p
const text=()=>p.locator('body').innerText()
const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('procureshield-v1')))
const go=async path=>{
 const r=await p.goto(base+path)
 assert.equal(r.status(),200)
 await p.locator('main h1').waitFor()
}
const button=label=>p.getByRole('button',{name:label,exact:true})
const click=async label=>button(label).first().click()
const contains=async value=>assert.ok((await text()).includes(value),'Missing '+value)
const waitText=async value=>p.getByText(value,{exact:false}).first().waitFor()
const filter=async value=>p.locator('#search').fill(value)
async function run(name,fn,entry={}){
 try{
 await fn();entry.status='PASSED';console.log('PASS',name)
 }catch(e){
 entry.status='FAILED';entry.error=e.message.split('\n')[0].slice(0,150);console.error('FAIL',name,e.message.slice(0,260));process.exitCode=1
 }
 return entry
}
async function feature(id,name,fn){
 features[id]=await run(id+' '+name,async()=>{
 await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()})
 await fn()
 },{name})
}
const check=async(name,fn)=>checks.push(await run(name,fn,{name}))
try{
 if(server)await once(server.stdout,'data')
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']})
 report.browser=browser.version()
 p=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true})
 p.setDefaultTimeout(local?3500:15000)
 p.on('pageerror',e=>errors.push('Page: '+e.message.slice(0,160)))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
 p.on('requestfailed',r=>errors.push('Failed '+new URL(r.url()).pathname))
 const expected={
 '/':'Know your vendors.','/app':'Vendor overview','/demo-user':'Procurement walkthrough','/demo-admin':'Administrator walkthrough','/features':'F10 · Audit and export.',
 '/admin':'Approval controls','/data':'Evidence lineage','/security':'Security & responsible AI','/architecture':'Application architecture','/presentation':'01 / 10','/pitchdeck':'01 / 12','/audit':'Workspace events'}
 for(const [path,marker] of Object.entries(expected)){
 routes.push(await run(path,async()=>{
 await go(path);await contains(marker)
 const r=await p.reload();assert.equal(r.status(),200);await p.locator('main h1').waitFor();await contains(marker)
 },{path,marker,directAndRefresh:true}))
 }
 await feature('F1','Create, normalize and block duplicate after reload',async()=>{
 await go('/app?view=vendors')
 for(const name of ['Mango Works',' mango-WORKS ']){
 await click('Add vendor');await p.fill('[name=name]',name);await click('Submit request')
 if(name.startsWith('M')){await waitText('Mango Works');await p.reload();await waitText('Mango Works')}
 else await waitText('Duplicate blocked')
 }
 const s=await state();assert.equal(s.vendors.length,19);assert.equal(s.audit.at(-1).action,'Duplicate blocked')
 })
 await feature('F2','Save assessment and verify component, coverage and references',async()=>{
 await go('/app?view=risk&vendor=V001');await click('Run Assessment');await waitText('A0019')
 for(const x of ['62 · HIGH','40%','69/100','E001-3','PR05','Collect and verify security'])await contains(x)
 assert.equal((await state()).assessments.at(-1).score,69)
 })
 await feature('F3','Questionnaire answers, gate change and expired evidence',async()=>{
 await go('/app?view=questionnaires&vendor=V007')
 const save=async(answer,verification)=>{
 await p.selectOption('#answerQ007-1',answer)
 await p.selectOption('#evidenceQ007-1',verification)
 await click('Save check');await p.waitForTimeout(130)
 }
 await contains('UNKNOWN');await save('NOT_MET','verified');await contains('NOT_MET')
 await save('MET','verified');await contains('Eligible for review');await contains('100%')
 assert.equal((await state()).assessments.at(-1).entries[0].status,'MET')
 assert.equal((await state()).assessments.at(-1).residualRisk,33)
 await go('/app?view=questionnaires&vendor=V002');await button('Save check').nth(1).click();await waitText('Check saved')
 await contains('expired');await contains('Blocked')
 })
 await feature('F4','Analyze contract and inspect five cited clauses and notice date',async()=>{
 await go('/app?view=contracts');await click('Analyze Contract');await p.locator('#analysis table').waitFor({timeout:14000})
 const t=await p.locator('#analysis').innerText()
 for(const x of ['PR10','Net 30','C001.1','C001.2','C001.3','C001.4','C001.5','30 days'])assert.ok(t.includes(x))
 })
 await feature('F5','Approve eligible record and block expired evidence and officer',async()=>{
 await go('/app?view=approvals')
 await p.fill('textarea','Officer attempt');await click('Approve');await waitText('Select Compliance reviewer')
 await p.selectOption('#role','Compliance reviewer')
 await p.fill('textarea','Validated registration');await click('Approve');await waitText('Decision recorded')
 assert.equal((await state()).vendors[4].status,'APPROVED')
 await go('/app?view=approvals&vendor=V002');await p.fill('textarea','Insurance check');await click('Approve');await waitText('Blocked · insurance')
 const s=await state()
 assert.notEqual(s.vendors[1].status,'APPROVED');assert.equal(s.audit.at(-1).action,'Decision blocked')
 })
 await feature('F6','Change three comparison selectors and verify financial and risk values',async()=>{
 await go('/app?view=compare')
 for(const [i,id] of ['V002','V006','V017'].entries())await p.selectOption('#v'+(i+1),id)
 for(const x of ['Riverstone Logistics','ApexGuard Networks','SilverPeak Analytics','$95,000','67 · HIGH','E017-3','Performance','Dependency'])await contains(x)
 })
 await feature('F7','Filter overdue, close follow-up and record renewal outcome',async()=>{
 await go('/app?view=renewals');await p.selectOption('#filter','Overdue')
 const n=await button('Mark complete').count();assert.ok(n>0)
 await click('Mark complete');await waitText('Follow-up updated');assert.equal(await button('Mark complete').count(),n-1)
 assert.equal((await state()).audit.at(-1).action,'Task completed')
 await click('Record review');await p.fill('dialog [name=reason]','Review before rollover');await click('Save review');await waitText('Review saved')
 assert.equal((await state()).audit.at(-1).action,'Renewal reviewed')
 })
 await feature('F8','Vendor-specific Copilot, citations, uncertainty and mode',async()=>{
 await go('/app?view=copilot&vendor=V001');await click('Explain Risks and Next Actions')
 await p.locator('#analysis .callout').waitFor({timeout:14000})
 const t=await p.locator('#analysis').innerText()
 for(const x of ['E001-3','PR05','Uncertainty','Human review required'])assert.ok(t.includes(x))
 if(local)assert.ok(t.includes('RULE-BASED FALLBACK'))
 report.copilotMode=t.split('\n')[0].slice(0,90)
 if(t.includes('LIVE META ANALYSIS'))report.liveProvider='PASSED'
 })
 await feature('F9','Reject invalid thresholds, save and reassess with new policy',async()=>{
 await go('/admin');await p.selectOption('#role','Demo administrator')
 await p.fill('[name=t1]','25');await click('Save policy');await waitText('Invalid thresholds')
 await p.fill('[name=t1]','65');await click('Save policy');await waitText('Policy v2 saved')
 assert.equal((await state()).policy.version,2)
 await go('/app?view=risk&vendor=V001');await click('Run Assessment');await waitText('A0019')
 await contains('62 · MEDIUM');await contains('Blocked')
 })
 await feature('F10','Filter, inspect, verify hashes and parse both downloads',async()=>{
 await go('/audit');await click('Check integrity');await waitText('Verified 7 local events')
 await filter('V006');await click('Inspect');await contains('eventHash');await contains('E006-1');await click('Close')
 for(const kind of ['CSV','JSON']){
 const [file]=await Promise.all([p.waitForEvent('download'),click(kind)])
 const content=readFileSync(await file.path(),'utf8')
 assert.ok(content.includes('previousHash')&&content.includes('V006'))
 if(kind==='JSON')assert.equal(JSON.parse(content).length,1)
 }
 })
 await check('Walkthrough roles, tour link and reset',async()=>{
 await go('/demo-admin');await click('Start walkthrough');await waitText('Next →')
 assert.equal(await p.locator('#role').inputValue(),'Demo administrator')
 await p.locator('main a').filter({hasText:'Next →'}).first().click();await waitText('Weighted components');await click('End tour')
 await go('/demo-user');await click('Start walkthrough');await waitText('Add vendor')
 await click('Reset demo');await click('Reset workspace');await waitText('Demo restored')
 assert.equal((await state()).vendors.length,18)
 })
 await check('Administrator exception with reason and evidence change reopening',async()=>{
 await go('/app?view=approvals&vendor=V017');await p.selectOption('#role','Demo administrator')
 await p.fill('textarea','Temporary exception during transition');await click('Approve');await waitText('Document an administrator exception')
 await p.check('[name=exception]');await click('Approve');await waitText('Decision recorded')
 assert.equal((await state()).approvals.at(-1).exception,true)
 await go('/app?view=questionnaires&vendor=V017');await p.selectOption('#evidenceQ017-1','missing');await click('Save check');await waitText('Check saved')
 assert.equal((await state()).vendors[16].status,'REMEDIATION_REQUIRED')
 })
 await check('Data explorer filters, CSV and reference lookup',async()=>{
 await go('/data?ref=C001.4');await contains('uncured breach')
 await p.selectOption('#dataset','Rules');await filter('PR11');await contains('AI cannot approve')
 const [file]=await Promise.all([p.waitForEvent('download'),click('CSV')])
 assert.ok(readFileSync(await file.path(),'utf8').includes('PR11'))
 })
 await check('Both decks, full navigation and projected arithmetic',async()=>{
 for(const [path,count] of [['/presentation',10],['/pitchdeck',12]]){
 await go(path)
 for(let i=2;i<=count;i++){
 await p.getByRole('link',{name:'Next →',exact:true}).click()
 await waitText(String(i).padStart(2,'0')+' / '+count)
 if(path==='/pitchdeck'&&i===8)for(const x of ['$708,000','$4,440,000','$18,240,000','$48,120,000','$100,800,000','$50,400,000'])await contains(x)
 }
 await p.getByRole('link',{name:'Restart'}).click();await waitText('01 / '+count)
 }
 })
 await check('390px viewport across 12 routes and 8 workspace views',async()=>{
 await p.setViewportSize({width:390,height:844})
 const overflow=[]
 for(const path of [...Object.keys(expected),...['vendors','risk','questionnaires','contracts','approvals','compare','renewals','copilot'].map(k=>'/app?view='+k)]){
 await go(path)
 const width=await p.evaluate(()=>document.documentElement.scrollWidth)
 if(width>391)overflow.push([path,width])
 }
 await click('Menu');await p.locator('aside.open').waitFor()
 assert.deepEqual(overflow,[])
 })
 await check('Health endpoint and API input rejection',async()=>{
 const api=p.request
 const health=await api.get(base+'/api/health')
 assert.equal((await health.json()).service,'ProcureShield AI')
 const r=await api.post(base+'/api/intelligence',{data:{action:'approve',vendorId:'V001',contractId:'C001'}})
 assert.equal(r.status(),400)
 })
 await check('No browser console, request or page errors',()=>assert.deepEqual(errors,[]))
}finally{
 if(browser)await browser.close()
 server?.kill()
 report.generatedAt=new Date().toISOString()
 const data=JSON.stringify(report,null,2)
 if(local)for(const file of ['docs/test-report.json','public/test-report.json'])writeFileSync(file,data)
 else writeFileSync('docs/remote-test-report.json',data)
}
