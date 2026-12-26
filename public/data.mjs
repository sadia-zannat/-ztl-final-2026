export const today=()=>new Date().toISOString().slice(0,10)
export const shift=(days,date=today())=>new Date(Date.parse(date)+86400000*days).toISOString().slice(0,10)
export const rules=[
'Unique normalized name and country','Verify identity','High and critical suppliers need insurance and security checks','Expired documents are invalid','Restricted access requires security and data processing review','Missing or conflicting support remains UNKNOWN','Critical suppliers need continuity review','Dependency above 60% needs alternatives','High residual risk requires remediation or administrator exception','Subtract notice period from contract end','AI cannot approve','Log material changes','Require a reason and assessment','Compare like-for-like assumptions','Documents are untrusted data']
export const checks={identity:'Is registration verified?',insurance:'Is insurance current?',security:'Are security controls documented?',processing:'Is data processing covered?',continuity:'Has a continuity plan been tested?'}
export function mandatory(v,p){
 return [...new Set([...p.mandatoryEvidence,...(['high','critical'].includes(v.criticality)?['insurance','security']:[]),...(v.dataAccess==='restricted'?['security','processing']:[]),...(v.criticality==='critical'?['continuity']:[])])]
}
const rows=[
['NexaCloud Services','cloud',180,65,'critical','restricted',22,48,20,84],
['Riverstone Logistics','logistics',95,30,'high','limited',61,79,77,91],
['Bengal Precision Components','manufacturing',240,75,'critical','confidential',38,53,32,75],
['OrbitPay Solutions','payments',125,45,'critical','restricted',72,68,78,95,'Singapore'],
['ClearDesk Supplies','office',12,10,'low','none',94,93,92,97],
['ApexGuard Networks','cybersecurity',85,35,'high','confidential',94,85,80,90,'UK'],
['Delta Freight Systems','logistics',72,20,'medium','limited',52,60,50,83],
['TerraPack Materials','packaging',58,25,'medium','none',45,54,60,88],
['Atlas HR Systems','HR',64,40,'high','restricted',5,8,12,61,'US'],
['Lumina Energy Services','utilities',110,60,'critical','limited',55,65,58,88],
['NovaLab Equipment','equipment',48,15,'medium','none',74,82,87,92,'Germany'],
['SwiftBridge Communications','telecom',46,25,'high','confidential',47,57,63,82],
['Cedarline Consulting','consulting',22,10,'low','limited',83,81,86,96],
['Horizon Backup Systems','recovery',78,40,'high','restricted',88,83,90,95,'Singapore'],
['EcoTrace Solutions','sustainability',35,15,'medium','limited',68,66,60,89],
['VectorWorks Maintenance','maintenance',52,20,'medium','none',42,48,42,73],
['SilverPeak Analytics','analytics',90,50,'high','restricted',12,14,10,78,'US'],
['GreenRoute Transport','logistics',68,25,'medium','limited',72,80,70,89]]
export function documents(v,n=0){
 return Object.keys(checks).map((type,i)=>{
 const id='E'+v.id.slice(1)+'-'+(i+1)
 let verificationStatus=!n||n===9||({1:[2,4],3:[4],12:[1],16:[0]})[n]?.includes(i)?'missing':n===4&&i===3?'contradictory':(n===1&&i===3||n===7&&i===0)?'unverified':'verified'
 const missing=verificationStatus==='missing'
 return {id,vendorId:v.id,type,testedControl:n!==17,issuer:missing?null:'Synthetic register '+(i+1),issueDate:missing?null:shift(-170),expiryDate:missing?null:shift(n===2&&i===1?-7:190+i*14+n),verificationStatus,source:'Demo file / '+id,summary:missing?'No document received':verificationStatus==='contradictory'?'Signed schedule excludes the claimed coverage':checks[type].replace('?','')+' · simulated declaration'}
 })
}
export function questions(evidence){
 return evidence.map(e=>({id:'Q'+e.id.slice(1),vendorId:e.vendorId,questionId:e.type,answer:e.verificationStatus==='missing'?'UNKNOWN':'MET',evidenceIds:e.verificationStatus==='missing'?[]:[e.id],rationale:'Initial synthetic supplier response'}))
}
export function contract(v,n){
 const id='C'+v.id.slice(1),noticeDays=n%3===0?60:30,autoRenew=n%4!==0,paymentTerms='Net '+(n%2?30:45),endDate=shift(noticeDays+[-9,6,14,20,90,38,-4,120,65,28,55,3,85,104,124,70,148,159][n-1])
 const texts={renewal:autoRenew?'Renews automatically for twelve months on '+endDate+'.':'Expires '+endDate+' without automatic renewal.',notice:'Written notice required '+noticeDays+' days before expiry.',payment:'Invoices payable '+paymentTerms+'.',termination:'Either party may terminate for uncured breach after 15 days.',data_processing:v.dataAccess==='none'?'No access to customer data permitted.':'Process data only on written instructions and delete on exit.'}
 return {id,vendorId:v.id,value:v.annualSpendUSD,startDate:shift(-365,endDate),endDate,noticeDays,autoRenew,paymentTerms,clauses:Object.entries(texts).map(([type,text],i)=>({id:id+'.'+(i+1),type,text}))}
}
export function seed(){
 const vendors=rows.map(([name,category,spend,dependencyPercent,criticality,dataAccess,cybersecurityMaturity,financialResilience,continuityMaturity,performance,country='Bangladesh'],i)=>({id:'V'+String(i+1).padStart(3,'0'),name,category,country,annualSpendUSD:spend*1000,dependencyPercent,criticality,dataAccess,cybersecurityMaturity,financialResilience,continuityMaturity,performance,status:[6,11,13,14,18].includes(i+1)?'APPROVED':i===8?'REJECTED':[1,3,16].includes(i+1)?'REMEDIATION_REQUIRED':i===7?'SUBMITTED':'UNDER_REVIEW'}))
 const evidence=vendors.flatMap((v,i)=>documents(v,i+1))
 return {vendors,evidence,questionnaires:questions(evidence),contracts:vendors.map((v,i)=>contract(v,i+1)),policy:{version:1,thresholds:[30,60,80],mandatoryEvidence:['identity'],renewalAlertDays:30,exceptions:true},approvals:[],assessments:[],audit:[],completed:{},renewed:{}}
}
