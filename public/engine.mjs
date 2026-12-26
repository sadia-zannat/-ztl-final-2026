import {today,shift,mandatory,checks} from './data.mjs'
export const levels=['LOW','MEDIUM','HIGH','CRITICAL']
export const weights={cyber:25,evidence:20,financial:15,continuity:15,data:15,concentration:10}
export const norm=x=>x.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
export const duplicate=(list,v)=>list.find(i=>norm(i.name)===norm(v.name)&&norm(i.country)===norm(v.country))
export const classify=(s,t=[30,60,80])=>levels[t.filter(n=>s>=n).length]
export function validPolicy(p){
 return p.thresholds.length===3&&p.thresholds.every((n,i,a)=>Number.isInteger(n)&&n>(a[i-1]??0)&&n<=100)&&Number.isInteger(p.renewalAlertDays)&&p.renewalAlertDays>0&&p.renewalAlertDays<=365&&p.mandatoryEvidence.includes('identity')&&p.mandatoryEvidence.every(k=>Object.hasOwn(checks,k))
}
export function deadline(c,days=30,date=today()){
 const due=shift(-c.noticeDays,c.endDate)
 return {due,status:due<date?'OVERDUE':due<=shift(days,date)?'DUE SOON':'UPCOMING'}
}
export function validate(e,q,required=true,date=today()){
 let state=e.verificationStatus
 if(state==='missing'||!e.expiryDate||!e.issueDate)state='missing'
 else if(e.expiryDate<date)state='expired'
 else if(e.issueDate>date||!q.evidenceIds.includes(e.id)||q.vendorId!==e.vendorId||q.questionId!==e.type)state='unverified'
 const supported=state==='verified'&&q.answer==='MET'
 let status=supported?'MET':q.answer==='NOT_APPLICABLE'&&!required?'NOT_APPLICABLE':q.answer==='NOT_MET'&&state==='verified'?'NOT_MET':'UNKNOWN'
 if(!supported&&state==='verified')state=status==='NOT_MET'?'not met':'unsupported'
 return {...q,state,status,required,risk:supported?0:state==='unverified'?50:100,evidenceId:e.id,explanation:supported?'Current verified support':status==='NOT_APPLICABLE'?'Outside policy scope':'Requires review · '+state}
}
export const credit=ids=>Math.min(.35,new Set(ids).size*.1)
export function assess(s,v,date=today()){
 const required=mandatory(v,s.policy)
 const entries=s.questionnaires.filter(q=>q.vendorId===v.id).map(q=>validate(s.evidence.find(e=>e.vendorId===v.id&&e.type===q.questionId)??{id:'MISSING-'+q.questionId},q,required.includes(q.questionId),date))
 const applicable=required.map(type=>entries.find(e=>e.questionId===type)??{questionId:type,risk:100,status:'UNKNOWN',state:'missing',evidenceId:'MISSING-'+type})
 const passed=applicable.filter(e=>e.status==='MET'),evidenceCoverage=100*passed.length/required.length
 const components={cyber:100-v.cybersecurityMaturity,evidence:applicable.reduce((a,e)=>a+e.risk,0)/required.length,financial:100-v.financialResilience,continuity:100-v.continuityMaturity,data:{none:5,limited:35,confidential:65,restricted:90}[v.dataAccess],concentration:v.dependencyPercent}
 const score=Math.round(Object.keys(weights).reduce((a,k)=>a+components[k]*weights[k],0)/100)
 const controls=passed.filter(e=>e.questionId!=='identity'&&s.evidence.find(x=>x.id===e.evidenceId)?.testedControl).map(e=>e.evidenceId)
 const controlEffectiveness=credit(controls),residualRisk=Math.round(score*(1-controlEffectiveness)),level=classify(residualRisk,s.policy.thresholds)
 const findings=[],blockers=[]
 function add(finding,recommendedAction,evidenceIds,policyIds,severity='HIGH',block=true){
 findings.push({finding,recommendedAction,evidenceIds,policyIds,severity})
 if(block)blockers.push(finding)
 }
 for(const e of applicable.filter(e=>e.status!=='MET')){
 const type=e.questionId
 const policy={identity:'PR02',insurance:'PR03',security:v.dataAccess==='restricted'?'PR05':'PR03',processing:'PR05',continuity:'PR07'}[type]
 add(type+' · '+e.state,(e.state==='expired'?'Renew':e.state==='contradictory'?'Reconcile':'Collect and verify')+' '+type+' evidence and confirm the answer.',[e.evidenceId],[policy,e.state==='expired'?'PR04':'PR06'])
 }
 if(evidenceCoverage<80)add('Coverage below 80%','Resolve all open mandatory checks.',applicable.map(e=>e.evidenceId),['PR06'])
 if(v.dependencyPercent>60)add('Dependency at '+v.dependencyPercent+'%','Qualify a second supplier.',[v.id],['PR08'],'MEDIUM',false)
 if(['HIGH','CRITICAL'].includes(level))add('Residual risk is '+level,'Improve weak controls or document administrator review.',[v.id,...applicable.map(e=>e.evidenceId)],['PR09'],level,false)
 return {vendorId:v.id,components,score,residualRisk,controls,controlEffectiveness,level,evidenceCoverage,entries,findings,blockers,policyVersion:s.policy.version,date}
}
export const officer='Procurement officer',reviewer='Compliance reviewer',admin='Demo administrator'
export function gate(a,role,reason,p,exception=false){
 if(![reviewer,admin].includes(role))return 'A human compliance reviewer or administrator is required.'
 if(!a?.id||a.policyVersion!==p.version||a.date!==today())return 'Run a current assessment first.'
 if(!reason?.trim())return 'A decision reason is required.'
 if(a.blockers.length)return a.blockers.join(' / ')
 if(['HIGH','CRITICAL'].includes(a.level)&&!(role===admin&&p.exceptions&&exception&&reason.trim().length>=15))return 'Document an administrator exception (15+ characters) or remediate.'
 return ''
}
export function fallback(a,c){
 return {summary:a.vendorId+' · '+a.level+' residual risk ('+a.residualRisk+'/100). '+a.blockers.length+' approval blockers. '+(c?'Notice deadline '+deadline(c).due+'.':'No active contract.'),findings:a.findings,contractTerms:c?.clauses.map(x=>({type:x.type,value:x.text,sourceReference:x.id}))||[],uncertainties:a.entries.filter(e=>e.required&&e.status==='UNKNOWN').map(e=>e.evidenceId+' · '+e.state),humanReviewRequired:true}
}
async function digest(event){
 if(!globalThis.crypto?.subtle)return null
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(event)))
 return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
}
export async function record(s,actorRole,action,entityId,before,after,reason,evidenceIds=[]){
 if(s.audit.length>=500)throw Error('Workspace full. Export and reset the demo.')
 const event=JSON.parse(JSON.stringify({id:'L'+(s.audit.length+1),timestamp:new Date().toISOString(),actorRole,action,entityId,before,after,reason,evidenceIds,previousHash:s.audit.at(-1)?.eventHash??'START'}))
 event.eventHash=await digest(event)
 s.audit.push(event)
}
export async function verify(log){
 if(!log.length||log.some(e=>!e.eventHash))return 'Hash check unavailable'
 let last='START'
 for(const [i,{eventHash,...event}] of log.entries()){
 if(event.id!=='L'+(i+1)||last!==event.previousHash||await digest(event)!==eventHash)return 'Mismatch at '+event.id
 last=eventHash
 }
 return 'Verified '+log.length+' local events'
}
export function csv(rows){
 const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))]
 const cell=x=>{let s=typeof x==='object'?JSON.stringify(x):String(x??'');return '"'+(/^[\s=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'}
 return [keys,...rows.map(r=>keys.map(k=>r[k]))].map(r=>r.map(cell).join(',')).join('\r\n')
}
