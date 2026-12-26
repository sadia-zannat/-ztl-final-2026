import {today,shift,seed,documents,questions,checks,rules} from './data.mjs'
import {norm,duplicate,assess,levels,weights,deadline,gate,record,verify,csv,validPolicy,fallback,admin,reviewer,officer} from './engine.mjs'
import {deck,details,claims} from './guide.mjs'
const $=s=>document.querySelector(s),root=$('#root'),modal=$('#modal')
const path=location.pathname.replace(/\/$/,'')||'/',query=new URLSearchParams(location.search)
const storeKey='procureshield-v1',roles=[officer,reviewer,admin]
let s,role=localStorage.getItem('ps-role')||officer,bn=localStorage.getItem('ps-language')==='bn',report={},busy=false,timer
const h=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const money=n=>'$'+n.toLocaleString('en-US'),pct=n=>Math.round(n)+'%',title=x=>x.replaceAll('_',' ').replace(/^./,x=>x.toUpperCase())
const icons={
 dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 vendors:'M2 21h20M5 21V3h10v18m0-14h5v14M9 7h2m-2 4h2m-2 4h2',
 risk:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
 questionnaires:'M9 5H5v17h14V5h-4M9 3h6v4H9zM8 12h8m-8 5h5',
 contracts:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h5',
 approvals:'M21 12a9 9 0 1 1-6-8M9 11l3 3 9-10',
 renewals:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4m-9 7h3m4 0h3',
 compare:'M4 20V9m8 11V3m8 17V7',
 copilot:'M10 3q0 8 8 9-8 1-8 9-1-8-8-9 7-1 8-9M19 2v6m-3-3h6',
 audit:'M4 6a9 9 0 1 1-1 10M3 2v6h6m3 0v5l3 2',
 admin:'M3 6h10m4 0h4M13 4h4v4h-4zM3 17h4m4 0h10M7 15h4v4H7z',
 features:'M4 4h16v16H4zM9 4v16m-5-9h16',arrow:'M4 12h16m-6-6 6 6-6 6',plus:'M4 12h16M12 4v16',menu:'M3 6h18M3 12h18M3 18h18',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',play:'M8 5v14l11-7Z',warning:'M12 3 2 21h20ZM12 10v4m0 3v.2',coins:'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0'}
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]||icons.features}"/></svg>`
const brand=`<a class="brand" href="/"><img src="/logo.svg" alt="">ProcureShield <b>AI</b></a>`
const btn=(label,act,cl='',data='')=>`<button type="button" class="${cl}" ${act==='menu'?'aria-label="Menu" aria-controls="sidebar" aria-expanded="false"':''} data-act="${act}" data-id="${h(data)}">${label}</button>`
const link=(label,url,cl='')=>`<a class="${cl}" href="${h(url)}">${label}</a>`
const go=(view,id='')=>'/app?view='+view+(id?'&vendor='+id:'')
const select=(items,value)=>items.map(x=>`<option ${x===value?'selected':''} value="${h(x)}">${h(x)}</option>`).join('')
const opts=(name,items,selected,label)=>`<label>${label}<select name="${name}" id="${name}">${select(items,selected)}</select></label>`
const field=(name,label,value='',type='text',attrs='')=>`<label>${label}<input name="${name}" type="${type}" value="${h(value)}" required maxlength="75" ${attrs}></label>`
const num=(name,label,val,max=100,min=0)=>field(name,label,val,'number',`min="${min}" max="${max}"`)
const panel=(heading,body,right='',cl='')=>`<section class="panel ${cl}"><div class="row"><h2>${heading}</h2>${right}</div>${body}</section>`
const table=(headers,rows)=>`<div class="scroll"><table><thead><tr>${headers.split('|').map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="12">No matching records.</td></tr>'}</tbody></table></div>`
const badge=(x,cl=x)=>`<span class="badge ${h(cl.split(' ')[0])}">${h(x.replaceAll('_',' '))}</span>`
const heading=(x,p,right='')=>`<div class="row heading"><div><h1>${x}</h1><p>${p}</p></div><div class="actions">${right}</div></div>`
const vendor=id=>s.vendors.find(v=>v.id===id),current=()=>vendor(query.get('vendor'))||vendor(view==='approvals'?'V005':'V001')
const vendorSelect=(id,name='pick')=>`<select id="${name}" aria-label="Choose vendor ${name}">${s.vendors.map(v=>`<option value="${v.id}" ${id===v.id?'selected':''}>${v.id} · ${h(v.name)}</option>`).join('')}</select>`
const vendorName=v=>`<a class="company" href="${go('risk',v.id)}"><i class="av av${Number(v.id.slice(1))%5}">${h(v.name.split(/\s+/).map(k=>k[0]).join('').slice(0,2).toUpperCase())}</i><span>${h(v.name)}<small>${v.id} · ${h(v.category)}</small></span></a>`
const risk=a=>badge(a.residualRisk+' · '+a.level,a.level)
const meter=(n,cls='')=>`<div class="meter ${cls}"><i style="width:${Math.min(n,100)}%"></i></div>`
const intro=(x,sub,v=current())=>heading(x,sub,vendorSelect(v.id))
const exportsUI=btn(icon('down')+' CSV','csv')+btn(icon('down')+' JSON','json')
const nav={dashboard:'Dashboard',vendors:'Vendors',risk:'Risk assessment',questionnaires:'Questionnaires',contracts:'Contracts',approvals:'Approvals',compare:'Comparison',renewals:'Renewals',copilot:'AI Copilot'}
const labels=['ড্যাশবোর্ড','সরবরাহকারী','ঝুঁকি মূল্যায়ন','প্রশ্নমালা','চুক্তি','অনুমোদন','তুলনা','নবায়ন','এআই সহকারী']
const view=Object.hasOwn(nav,query.get('view'))?query.get('view'):'dashboard'
const extra={audit:'Audit log',admin:'Policy settings',features:'Feature guide',data:'Data explorer',security:'Security',architecture:'Architecture',presentation:'Presentation',pitchdeck:'Pitch deck','demo-user':'Officer demo','demo-admin':'Admin demo'}
const viewName=k=>bn?labels[Object.keys(nav).indexOf(k)]:nav[k]
const reset=btn('Reset demo','reset','small')
const testStatus=id=>badge(report.features?.[id]?.status||'NOT TESTED')
function landing(){
 return `<div class="landing"><header>${brand}<nav>${link('Features','/features')}${link('Security','/security')}${link('Presentation','/presentation')}${link('Pitch deck','/pitchdeck')}</nav>${link('Open workspace '+icon('arrow'),'/app','button dark')}</header>
 <main><section class="hero"><div><div class="eyebrow"><i></i> Vendor risk & procurement intelligence</div>
 <h1>Know your vendors.<br><em>Control your risk.</em></h1>
 <p>Procure with confidence. Bring supplier evidence, risk assessments and contract renewals into one workspace.</p>
 <div class="actions">${link('Explore live demo '+icon('arrow'),'/demo-user','button primary')}${link(icon('play')+' Admin walkthrough','/demo-admin','button')}</div>
 <div class="fine">${icon('approvals')} No sign-in required <b>·</b> Synthetic data only</div></div>
 <img class="art" src="/network.svg" alt="A shield connecting supplier, document, access and analytics checks"></section>
 <div class="row sectionTitle"><h2>From intake to renewal</h2>${link('View all features '+icon('arrow'),'/features','inline')}</div>
 <section class="three">${[['vendors','Onboard suppliers','Screen duplicates and check evidence before review.'],['risk','Explain risk','Trace every risk score to its inputs and policy rules.'],['contracts','Monitor contracts','Find notice deadlines and review the source clauses.']].map(([k,t,d])=>`<a class="step" href="${go(k)}"><span class="tile">${icon(k)}</span><div><h3>${t}</h3><p>${d}</p></div>${icon('arrow')}</a>`).join('')}</section>
 <footer>${brand}<div class="actions">${link('Data','/data')}${link('Architecture','/architecture')}${link('Audit log','/audit')}</div></footer></main></div>`
}
function shell(content){
 const slug=path.slice(1),label=path==='/app'?viewName(view):extra[slug]
 const item=(k,t,url,on)=>link(icon(k)+t,url,on?'active':'')
 return `<aside id="sidebar">${brand}<div class="group">Workspace</div>${Object.keys(nav).map(k=>item(k,viewName(k),go(k,['risk','contracts','questionnaires','copilot'].includes(k)?query.get('vendor')?.match(/^V\d{3}$/)?.[0]:'') ,path==='/app'&&k===view)).join('')}
 <div class="group">Governance</div>${['audit','admin','features'].map(k=>item(k,extra[k],'/'+k,slug===k)).join('')}
 <div class="sidefoot"><i></i> Synthetic workspace<small>Dhaka · Policy v${s.policy.version}</small></div></aside>
 <div class="page"><div class="top">${btn(icon('menu')+'<span>Menu</span>','menu','mobile')}<div class="crumb">Workspace <b>/</b> <strong>${label}</strong></div>
 <div class="actions">${btn(bn?'EN':'বাংলা','lang','small')}<span class="avatar">${role.split(' ').map(a=>a[0]).join('').toUpperCase()}</span><select aria-label="Demo role" id="role">${select(roles,role)}</select></div></div>
 <main>${content}<footer>${['data','security','architecture','presentation','pitchdeck','demo-user','demo-admin'].map(k=>link(extra[k],'/'+k)).join('')}${reset}</footer></main></div>`
}
function metrics(rows){return `<div class="metrics">${rows.map(([ic,t,n,d,url])=>`<a class="stat" href="${url}"><div class="row">${t}<span class="tile">${icon(ic)}</span></div><strong>${n}</strong><small>${d}</small></a>`).join('')}</div>`}
function deadlines(){
 return s.contracts.map(c=>({...c,...deadline(c,s.policy.renewalAlertDays)})).sort((a,b)=>a.due.localeCompare(b.due))
}
function dashboard(){
 const pairs=s.vendors.map(v=>[v,assess(s,v)]).sort((a,b)=>b[1].residualRisk-a[1].residualRisk)
 const count=level=>pairs.filter(([,a])=>a.level===level).length
 const due=deadlines().filter(c=>c.status!=='UPCOMING'&&!s.renewed[c.id]),n=pairs.length,blocked=pairs.filter(([,a])=>a.blockers.length).length
 let angle=0
 const colors=['#0ba786','#e9ac38','#ef794c','#d74560']
 const chart=levels.map((l,i)=>{let start=angle;angle+=360*count(l)/n;return colors[i]+' '+start+'deg '+angle+'deg'}).join(',')
 return heading(bn?'সরবরাহকারীর ঝুঁকি':'Vendor overview','Supplier risk and upcoming decisions · '+today(),link(icon('copilot')+' AI Copilot',go('copilot'),'button')+btn(icon('plus')+' Add vendor','new','primary'))+
 metrics([['vendors','Total vendors',n,s.vendors.filter(v=>v.status==='APPROVED').length+' approved',go('vendors')],['coins','Annual spend',money(s.vendors.reduce((a,b)=>a+b.annualSpendUSD,0)),'Across all vendors',go('compare')],['warning','High & critical',count('HIGH')+count('CRITICAL'),blocked+' with evidence gaps',go('risk')],['renewals','Renewal alerts',due.length,due.filter(c=>c.status==='OVERDUE').length+' overdue notices',go('renewals')]])+
 `<div class="split">${panel('Risk distribution',`<div class="distribution"><div class="donut" style="background:conic-gradient(${chart})"><div>${n}<small>Vendors</small></div></div><div>${levels.map((k,i)=>`<div><i style="background:${colors[i]}"></i>${title(k.toLowerCase())}<b>${count(k)}</b></div>`).join('')}</div></div>`,badge('Residual risk'))}
 ${panel('Renewal watch',due.slice(0,3).map(c=>`<a class="watch" href="${go('contracts',c.vendorId)}">${vendorNamePlain(vendor(c.vendorId))}<span>${badge(c.status)}<small>${c.due}</small></span></a>`).join('')||'<p>No open notices in this window.</p>',link('View all →',go('renewals')))}</div>`+
 panel('Priority reviews',table('Vendor|Criticality|Residual risk|Evidence coverage|Workflow|',pairs.slice(0,6).map(([v,a])=>[vendorName(v),title(v.criticality),risk(a),pct(a.evidenceCoverage)+meter(a.evidenceCoverage),badge(v.status),link('Review →',go('risk',v.id))])),link('All vendors →',go('vendors')))
}
const vendorNamePlain=v=>`<strong>${h(v.name)}<small>${v.id} · ${h(v.category)}</small></strong>`
function registry(){
 return heading('Vendor registry','Review supplier profiles or submit a new request.',btn(icon('plus')+' Add vendor','new','primary'))+
 panel('All vendors',`<div id="rows"></div>`,'<input type="search" aria-label="Search vendors" id="search" placeholder="Search vendors or status">')
}
function registryRows(){
 const q=$('#search').value.toLowerCase()
 $('#rows').innerHTML=table('Vendor|Country|Spend / yr|Dependency|Risk|Status|',s.vendors.filter(v=>Object.values(v).join(' ').toLowerCase().includes(q)).reverse().map(v=>[vendorName(v),h(v.country),money(v.annualSpendUSD),v.dependencyPercent+'%',risk(assess(s,v)),badge(v.status),link('Evidence →',go('questionnaires',v.id))]))
}
function openModal(label,content){
 modal.innerHTML=`<div class="row"><h2>${label}</h2>${btn('Close','close','small')}</div>${content}`
 modal.showModal()
}
function newVendor(){
 openModal('Add vendor',`<p>Use synthetic information only. Adjust the sample maturity inputs to match your scenario.</p><form id="create"><div class="fields">
 ${field('name','Vendor name')}${field('country','Country','Bangladesh')}${field('category','Category','Technology')}${num('annualSpendUSD','Annual spend · USD',25000,1000000000)}
 ${opts('criticality',['low','medium','high','critical'],'medium','Criticality')}${opts('dataAccess',['none','limited','confidential','restricted'],'limited','Data access')}
 ${num('dependencyPercent','Dependency %',20)}${num('performance','Performance / 100',75)}${num('cybersecurityMaturity','Cyber maturity',50)}${num('financialResilience','Financial resilience',50)}${num('continuityMaturity','Continuity maturity',50)}</div>
 <div class="actions"><button class="primary" value="SUBMITTED">Submit request</button><button value="DRAFT">Save draft</button></div><p class="error" role="alert"></p></form>`)
}
const latest=id=>s.assessments.findLast(a=>a.vendorId===id)
const ids=a=>a.entries.filter(q=>q.required).map(q=>q.evidenceId)
const statusLine=a=>a.blockers.length?badge('Blocked','HIGH'):['HIGH','CRITICAL'].includes(a.level)?badge('Exception required','MEDIUM'):badge('Eligible for review','LOW')
function summary(v,a){
 return `<div class="summary"><div>${vendorName(v)}${badge(v.status)}</div><div><small>Inherent risk</small><b>${a.score}/100</b></div><div><small>Residual risk</small>${risk(a)}</div><div><small>Verified checks</small><b>${pct(a.evidenceCoverage)}</b></div><div><small>Approval gate</small>${statusLine(a)}</div></div>`
}
function findings(list){
 return list.map(f=>`<article class="finding">${badge(f.severity)} <strong>${h(title(f.finding))}</strong><p>${h(f.recommendedAction)}</p><div class="refs">${f.evidenceIds.map(id=>link(h(id),'/data?ref='+encodeURIComponent(id))).join(' ')} ${f.policyIds.map(id=>link(h(id),'/data?ref='+encodeURIComponent(id))).join(' ')}</div></article>`).join('')||'<p>All mandatory checks have current support. Continue to human review.</p>'
}
function riskPage(){
 const v=current(),a=assess(s,v),last=latest(v.id)
 return intro('Risk assessment','Live calculation · Policy v'+s.policy.version)+summary(v,a)+
 `<div class="toolbar">${btn('Run Assessment','assess','primary')}${link('Review evidence',go('questionnaires',v.id),'button')}${link('Human decision',go('approvals',v.id),'button')}${link(icon('copilot')+' Explain risks',go('copilot',v.id),'button')}</div>
 <div class="two">${panel('Weighted components',table('Factor|Risk|Weight|Points',Object.entries(weights).map(([k,w])=>[title(k)+meter(a.components[k]),+a.components[k].toFixed(2),w+'%',(w*a.components[k]/100).toFixed(2)]))+`<p>Round the sum of points to <b>${a.score}</b>. Maturity risk equals 100 minus maturity. Evidence risk averages mandatory checks. Data access scores 5, 35, 65 or 90. Concentration equals dependency.</p>
 <h3>Control credit · ${pct(a.controlEffectiveness)}</h3><p>10% per distinct tested control with current support, capped at 35%. Identity earns no credit. ${h(a.controls.join(', ')||'No controls credited.')}</p><div class="callout">Residual = round(${a.score} × (1 − ${+a.controlEffectiveness.toFixed(2)})) = <b>${a.residualRisk}</b></div>`)}
 ${panel('Findings & actions',findings(a.findings)+`<p>Last saved assessment · ${last?h(last.id)+' / v'+last.policyVersion+' / '+last.date:'None yet'}</p>`,badge(String(a.findings.length)))}</div>`+
 panel('Supplier profile',table('Country|Criticality|Data access|Dependency|Spend|Performance',[ [h(v.country),v.criticality,v.dataAccess,pct(v.dependencyPercent),money(v.annualSpendUSD),v.performance+'/100'] ]),btn('Review performance','performance'))
}
function questionnaire(){
 const v=current(),a=assess(s,v)
 return intro('Questionnaires','Validate supplier answers against simulated evidence.')+summary(v,a)+
 panel('Evidence review',`<p>For a missing document, set Answer to MET and Verification to verified, then save. Both are required. Verifying an expired document leaves its expiry intact. Use “Replace with current” for a new simulated document.</p>`+
 a.entries.map(q=>{
 const e=s.evidence.find(e=>e.id===q.evidenceId)
 return `<form class="check" data-q="${q.id}"><div class="row"><strong>${checks[q.questionId]}</strong>${badge(q.status,q.status==='MET'?'LOW':q.required?'HIGH':'')}</div>
 <p>${q.required?'Mandatory':'Optional'} · ${link(e.id,'/data?ref='+e.id)} · ${q.explanation} · Expires ${e.expiryDate||'—'} · ${q.required?q.risk+' risk points':'Excluded from scoring'}</p>
 <div class="fields four">${opts('answer'+q.id,['MET','NOT_MET','UNKNOWN','NOT_APPLICABLE'],q.answer,'Answer')}${opts('evidence'+q.id,['verified','unverified','missing','contradictory','Replace with current'],e.verificationStatus,'Verification')}
 ${field('reason','Rationale',q.rationale)}<button class="primary">Save check</button></div></form>`
 }).join(''),link('View assessment →',go('risk',v.id)))
}
function contracts(){
 const v=current(),c=s.contracts.find(c=>c.vendorId===v.id)
 if(!c)return intro('Contract intelligence','Review the signed terms.')+panel('No contract linked','<p>New requests have no executed contract. Choose a seeded vendor to analyze its terms.</p>')
 return intro('Contract intelligence','Inspect notice periods and trace each term to a source clause.')+
 panel(c.id+' · '+h(v.name),`<div class="summary"><div>Annual value<b>${money(c.value)}</b></div><div>Contract end<b>${c.endDate}</b></div><div>Auto-renewal<b>${c.autoRenew?'Yes':'No'}</b></div><div>Notice deadline<b>${deadline(c).due}</b></div></div>
 <div id="analysis" aria-live="polite"></div>`,btn(icon('copilot')+' Analyze Contract','contract','primary'))+
 panel('Source agreement',c.clauses.map(x=>`<article class="finding">${link(x.id,'/data?ref='+x.id)} · ${title(x.type)}<p>“${h(x.text)}”</p></article>`).join(''),link('Renewal tracker →',go('renewals')))
}
function copilot(){
 const v=current(),a=assess(s,v)
 return intro('AI Copilot','Evidence-based recommendations for human review.')+summary(v,a)+panel(icon('copilot')+' Vendor briefing',
 `<p>Review ${h(v.name)} against policy v${s.policy.version}. Only approved synthetic IDs can reach the model. Modified records use local rules.</p>
 ${btn('Explain Risks and Next Actions','explain','primary')}<div id="analysis" aria-live="polite"></div>`,link('Open evidence →',go('questionnaires',v.id)))
}
async function explain(action,button){
 const v=current(),a=assess(s,v),c=s.contracts.find(c=>c.vendorId===v.id),dest=$('#analysis')
 let mode='RULE-BASED FALLBACK',reason='Local changes or unseeded vendor',result=fallback(a,c)
 button.disabled=true
 dest.innerHTML='<p>Checking evidence and source references…</p>'
 try{
 if(c&&s.policy.version===1&&!s.audit.some(e=>e.entityId===v.id&&['Evidence updated','Performance reviewed'].includes(e.action))){
 const r=await fetch('/api/intelligence',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,vendorId:v.id,contractId:c.id}),signal:AbortSignal.timeout(11500)})
 if(!r.ok)throw Error()
 const data=await r.json()
 if(!['LIVE META ANALYSIS','RULE-BASED FALLBACK'].includes(data.mode)||!data.result?.humanReviewRequired)throw Error()
 mode=data.mode;reason=data.reason
 if(mode==='LIVE META ANALYSIS')result=data.result
 }
 }catch{reason='Provider or endpoint unavailable. Calculated locally.'}
 button.disabled=false
 dest.innerHTML=`<div class="callout">${badge(mode,mode.startsWith('LIVE')?'LOW':'MEDIUM')} ${h(reason)}<h3>${h(result.summary)}</h3>Human review required · PR11</div>`+
 (action==='contract'?`<p>PR10 · ${c.endDate} − ${c.noticeDays} days = <b>${deadline(c).due}</b></p>`+table('Term|Source text|Clause',result.contractTerms.map(t=>[title(t.type),h(t.value),link(h(t.sourceReference),'/data?ref='+encodeURIComponent(t.sourceReference))])):'')+
 findings(result.findings)+'<p><b>Uncertainty</b> · '+h(result.uncertainties.join(' / ')||'No unsupported mandatory answers detected. Synthetic evidence only.')+'</p>'
}
function approvals(){
 const v=current(),a=assess(s,v),last=latest(v.id)
 return intro('Human approvals','Review the evidence before recording a decision.')+summary(v,a)+
 `<div class="two">${panel('Decision record',`<p>${last?'Saved assessment '+last.id+' · Policy v'+last.policyVersion:'Run Assessment to create a decision record.'} · ${link('Review scoring',go('risk',v.id))}</p>
 ${btn('Run Assessment','assess')}<form id="decision"><label>Decision reason<textarea name="reason" maxlength="350" required placeholder="Document the evidence and your reasoning"></textarea></label>
 <label class="inline"><input name="exception" type="checkbox" ${role!==admin||!s.policy.exceptions?'disabled':''}> Administrator exception for high risk</label>
 <div class="actions"><button class="primary" value="APPROVED">Approve</button><button value="REMEDIATION_REQUIRED">Request changes</button><button value="REJECTED">Reject</button></div>
 <p class="error" role="alert"></p></form><p>Switch the demo role above to Compliance reviewer or Demo administrator to decide. Exceptions require 15+ characters and complete checks.</p>`)}
 ${panel('Policy checks',findings(a.findings),link('Fix evidence →',go('questionnaires',v.id)))}</div>`+
 panel('Decision history',table('Vendor|Decision|Reviewer|Reason|Assessment',s.approvals.slice().reverse().map(e=>[link(e.vendorId,go('approvals',e.vendorId)),badge(e.decision),e.reviewerRole,h(e.reason),e.assessmentId])))
}
function compare(){
 const list=[1,2,3].map((i,j)=>vendor(query.get('v'+i))||vendor(['V001','V003','V005'][j]))
 return heading('Supplier comparison','Select three suppliers for a side-by-side review.')+
 panel('Compare suppliers',`<form id="compare"><div class="three">${list.map((v,i)=>vendorSelect(v.id,'v'+(i+1))).join('')}</div><p>Changes apply immediately. All amounts in USD per year. Maturity and performance are synthetic scores out of 100.</p></form>`+
 table('Measure|'+list.map(v=>v.id).join('|'),[['Supplier',vendorName],['Residual risk',v=>risk(assess(s,v))],['Annual spend',v=>money(v.annualSpendUSD)],['Verified evidence',v=>pct(assess(s,v).evidenceCoverage)+meter(assess(s,v).evidenceCoverage)],['Performance',v=>v.performance+meter(v.performance)],['Dependency',v=>pct(v.dependencyPercent)+(v.dependencyPercent>60?' · PR08':'')],['Approval gate',v=>statusLine(assess(s,v))],['Evidence IDs',v=>ids(assess(s,v)).map(id=>link(id,'/data?ref='+id)).join(' ')]].map(([t,fn])=>[t,...list.map(fn)]))+'<p>PR14 · Same policy version and control cap for all suppliers. Different criticality or data access changes mandatory checks. Spend does not determine risk.</p>')
}
function tasks(){
 return s.vendors.flatMap(v=>assess(s,v).findings.map((f,i)=>{
 const id=v.id+'-'+f.evidenceIds[0]+'-'+f.policyIds[0]
 const due=shift((Number(v.id.slice(1))+i)%4*5-4,s.created)
 return {id,vendorId:v.id,due,...f,status:s.completed[id]?'COMPLETE':due<today()?'OVERDUE':'OPEN'}
 }))
}
function renewals(){
 return heading('Renewals & remediation','Track notice decisions and evidence follow-up separately.',opts('filter',['All','Overdue','Open','Complete'],'All','Status'))+'<div id="rows"></div>'
}
function renewRows(){
 const filter=$('#filter').value
 const visible=x=>filter==='All'||(filter==='Open'?x.status!=='COMPLETE':x.status===filter.toUpperCase())
 const queue=deadlines().map(c=>s.renewed[c.id]?{...c,status:'COMPLETE'}:c)
 const work=tasks()
 $('#rows').innerHTML=panel('Contract notices · '+queue.filter(c=>c.status==='OVERDUE').length+' overdue',table('Vendor|End date|Notice by|Auto-renew|Status|Action',queue.filter(visible).map(c=>[link(h(vendor(c.vendorId).name),go('contracts',c.vendorId)),c.endDate,c.due,c.autoRenew?'Yes':'No',badge(c.status),s.renewed[c.id]?h(s.renewed[c.id]):btn('Record review','renew','small',c.id)])))+
 panel('Remediation · '+work.filter(x=>x.status!=='COMPLETE').length+' open','<p>Completing follow-up does not waive evidence requirements. Verify the replacement in Questionnaires.</p>'+table('Vendor|Task|Due|Status|Action',work.filter(visible).map(t=>[link(t.vendorId,go('questionnaires',t.vendorId)),h(t.recommendedAction)+'<small>'+t.evidenceIds.join(', ')+'</small>',t.due,badge(t.status),btn(t.status==='COMPLETE'?'Reopen':'Mark complete','task','small',t.id)])))
}
function settings(){
 const p=s.policy
 return heading('Policy settings','Version '+p.version+' · Only the local demo administrator can save a policy.',reset)+
 panel('Approval controls',`<form id="policy"><div class="fields">${['Medium starts at','High starts at','Critical starts at'].map((x,i)=>num('t'+i,x,p.thresholds[i],100,1)).join('')}${num('days','Renewal alert window · days',p.renewalAlertDays,365,1)}</div>
 <label class="inline"><input type="checkbox" name="extra" ${p.mandatoryEvidence.includes('insurance')?'checked':''}> Require insurance for every supplier</label>
 <label class="inline"><input type="checkbox" name="exceptions" ${p.exceptions?'checked':''}> Allow documented high-risk administrator exceptions</label>
 <p>Identity stays mandatory. Expired or incomplete checks always block approval. Saving opens approved records for reassessment. Select Demo administrator above to edit.</p>
 <button class="primary">Save policy</button> ${link('Reassess V001 →',go('risk','V001'))}<p class="error" role="alert"></p></form>`)+
 panel('Internal policy register',table('ID|Rule',rules.map((r,i)=>['PR'+String(i+1).padStart(2,'0'),r])))
}
function allData(){
 return {Vendors:s.vendors,Evidence:s.evidence,Questionnaires:s.vendors.flatMap(v=>assess(s,v).entries),Contracts:s.contracts,Clauses:s.contracts.flatMap(c=>c.clauses.map(k=>({...k,vendorId:c.vendorId}))),Assessments:s.assessments,Approvals:s.approvals,Audit:s.audit,Policy:[s.policy],Rules:rules.map((rule,i)=>({id:'PR'+String(i+1).padStart(2,'0'),rule})),Remediation:tasks()}
}
let filtered=[]
function explorer(){
 const r=query.get('ref')||'',data=allData()
 const tab=Object.keys(data).find(k=>data[k].some(e=>e.id===r))||'Vendors'
 return heading('Data explorer','Synthetic fixtures and browser-created records only.',exportsUI)+
 panel('Evidence lineage','<p>Supplier intake → supported response → assessment → human decision → local audit event. Dates are generated relative to workspace creation. Missing documents have reserved IDs. Scores come from internal demo policy.</p>'+
 `<div class="actions">${opts('dataset',Object.keys(data),tab,'Record type')}<label>Filter by ID or text<input type="search" id="search" value="${h(r)}"></label></div><div id="rows"></div>`)
}
function audit(){
 return heading('Audit log','Local SHA-256 chain · oldest event anchors the log.',exportsUI)+
 panel('Workspace events',`<div class="actions"><input type="search" aria-label="Filter events" id="search" placeholder="Search logs">${opts('actor',['All',...new Set(s.audit.map(e=>e.actorRole))],'All','Actor')}${btn('Check integrity','verify')}<span id="integrity" role="status"></span></div><div id="rows"></div>`)+testPanel()
}
function dataRows(){
 const q=$('#search').value.toLowerCase(),isAudit=path==='/audit',k=isAudit?'Audit':$('#dataset').value
 const data=allData()[k]
 filtered=data.filter(e=>(!isAudit||$('#actor').value==='All'||e.actorRole===$('#actor').value)&&JSON.stringify(e).toLowerCase().includes(q)).slice().reverse()
 const keys=Object.keys(data[0]||{})
 const cols=keys.slice(0,5)
 $('#rows').innerHTML=`<p>${filtered.length} records · ${isAudit?'Inspect before and after values, rationale and hashes.':'Schema · '+keys.join(', ')}</p>`+
 (isAudit?table('Timestamp · UTC|Actor|Action|Entity|Evidence|',filtered.map((e,i)=>[e.timestamp.replace('T',' ').slice(0,19),e.actorRole,h(e.action),h(e.entityId),h(e.evidenceIds.join(', ')),btn('Inspect','inspect','small',i)])):
 table([...cols,'Details'].join('|'),filtered.map((e,i)=>[...cols.map(c=>h((typeof e[c]==='object'?JSON.stringify(e[c]):String(e[c])).slice(0,100))),btn('Inspect','inspect','small',i)])))
}
function testPanel(){
 return panel('Verification report',report.generatedAt?`<p>${report.generatedAt} · ${h(report.environment)} · Live provider ${h(report.liveProvider)}</p><details><summary>Feature workflows and browser checks</summary>${table('Workflow|Status',[...Object.entries(report.features).map(([k,t])=>[k+' · '+h(t.name),badge(t.status)]),...report.checks.map(t=>[h(t.name),badge(t.status)])])}</details>
 <details><summary>Domain checks (${report.domain.length})</summary>${table('Test|Status',report.domain.map(t=>[h(t.name),badge(t.status)]))}</details>
 <details><summary>Direct routes (${report.routes.length})</summary>${table('Path|Status',report.routes.map(t=>[t.path,badge(t.status)]))}</details>`:'<p>NOT TESTED · No report loaded.</p>',link('Feature guide →','/features'))
}
function features(){
 return heading('Feature guide','F1–F10 · Test each workflow with synthetic records.',reset)+claims.map(([name,url,action,result],i)=>{
 const id='F'+(i+1)
 return panel(id+' · '+name,`<div class="guide"><div><small>Do</small>${action}</div><div><small>Expected result</small>${result}</div></div>${link(url+' →',url,'inline')}`,testStatus(id))
 }).join('')+testPanel()
}
function walkthrough(isAdmin){
 const steps=isAdmin?[['Policy settings','Set the High threshold to 65 and save.','/admin'],['Reassess NexaCloud','Run Assessment. Its initial 62 moves to Medium while missing evidence still blocks approval.',go('risk','V001')],['Exception review','Read V017’s findings and document the exception before deciding.',go('approvals','V017')],['Check decisions','Inspect the reason and verify the local chain.','/audit']]:
 [['Register a vendor','Add a synthetic supplier and try a duplicate.',go('vendors')],['Check the evidence','Resolve a missing security response for V001.',go('questionnaires','V001')],['Assess the supplier','Save the updated risk assessment.',go('risk','V001')],['Review the agreement','Analyze the clauses and notice date.',go('contracts','V001')],['Request human review','Switch to Compliance reviewer and record a reason for V005.',go('approvals','V005')]]
 return heading(isAdmin?'Administrator walkthrough':'Procurement walkthrough','One shared browser workspace · Follow the steps in order or open any step.',btn('Start walkthrough '+icon('arrow'),'start','primary'))+
 panel(isAdmin?'Review policy and exceptions':'From intake to decision',steps.map(([k,d,url],i)=>`<a class="walk" href="${url}"><span class="tile">${i+1}</span><div><h3>${k}</h3><p>${d}</p></div>${icon('arrow')}</a>`).join(''))+
 '<p>Starting the walkthrough sets the corresponding demo role. Use the guide at the top of each page to continue.</p>'
}
const appViews={dashboard,vendors:registry,risk:riskPage,questionnaires:questionnaire,contracts,approvals,compare,renewals,copilot}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('aside.open')){$('aside').classList.remove('open');$('.mobile').setAttribute('aria-expanded','false');$('.mobile').focus()}
})
function render(){
 let content
 if(path==='/'){root.innerHTML=landing();return}
 if(path==='/app')content=appViews[view]()
 else if(path==='/presentation'||path==='/pitchdeck')content=deck(path,query,link)
 else content=({'/admin':settings,'/audit':audit,'/features':features,'/data':explorer,'/demo-user':()=>walkthrough(false),'/demo-admin':()=>walkthrough(true)})[path]?.()||details(path,panel,heading)
 document.title=(path==='/app'?nav[view]:extra[path.slice(1)])+' · ProcureShield AI'
 const tour=sessionStorage.getItem('ps-tour')
 if(tour&&!path.startsWith('/demo')){
 const wrapper=document.createElement('div')
 wrapper.innerHTML=walkthrough(tour==='admin')
 const steps=[...wrapper.querySelectorAll('.walk')]
 const index=steps.findIndex(x=>x.pathname===path&&(path!=='/app'||new URL(x.href).searchParams.get('view')===view))
 if(index>=0)content=`<div class="callout row"><div>${index+1}/${steps.length} · ${steps[index].querySelector('p').textContent}</div><div class="actions">${steps[index+1]?link('Next →',steps[index+1].href,'button small'):''}${btn('End tour','end','small')}</div></div>`+content
 }
 root.innerHTML=shell(content)
 if(path==='/audit'||path==='/data')dataRows()
 if(path==='/app'&&view==='vendors')registryRows()
 if(path==='/app'&&view==='renewals')renewRows()
}
function notify(message){
 const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),4500)
}
function save(){
 localStorage.setItem(storeKey,JSON.stringify(s))
}
function snapshot(v){
 const a={...assess(s,v),id:'A'+String(s.assessments.length+1).padStart(4,'0'),timestamp:new Date().toISOString()}
 s.assessments.push(a)
 return a
}
async function init(){
 s=seed();s.created=today()
 for(const v of s.vendors){
 const a=snapshot(v)
 if(['APPROVED','REJECTED'].includes(v.status))s.approvals.push({id:'D'+(s.approvals.length+1),vendorId:v.id,decision:v.status,reason:v.status==='APPROVED'?'Fixture · verified mandatory documents':'Fixture · failed procurement review',reviewerRole:'Synthetic reviewer',assessmentId:a.id,timestamp:a.timestamp})
 }
 await record(s,'Demo setup','Workspace initialized','Policy v1',null,{vendorCount:s.vendors.length},'Loaded synthetic records')
 for(const d of s.approvals)await record(s,'Demo setup','Imported '+d.decision,d.vendorId,null,d,d.reason,ids(latest(d.vendorId)))
 save()
}
function changeRole(next){
 role=next;localStorage.setItem('ps-role',role)
}
function download(type){
 const blob=new Blob([type==='csv'?csv(filtered):JSON.stringify(filtered,null,2)],{type:type==='csv'?'text/csv;charset=utf-8':'application/json'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='ProcureShield-'+($('#dataset')?.value||'Audit')+'.'+type;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function finish(message,redraw=true){
 save();if(modal.open)modal.close()
 if(redraw)render()
 notify(message)
}
function error(msg){
 const el=modal.open?modal.querySelector('.error'):$('.error')
 if(el)el.textContent=msg
 else notify(msg)
}
async function guard(fn){
 if(busy){notify('Please wait for the current action.');return}
 busy=true
 try{
 const stored=localStorage.getItem(storeKey)
 if(stored!==JSON.stringify(s)){s=stored?JSON.parse(stored):null;if(!s)await init();modal.close();render();notify('Workspace changed in another tab. Review the latest data.');return}
 await fn()
 }catch(e){s=JSON.parse(localStorage.getItem(storeKey));error(e.message||'Could not save changes.')}
 finally{busy=false}
}
async function click(act,id,button){
 const v=current(),log=(...args)=>record(s,role,...args)
 switch(act){
 case 'new':return newVendor()
 case 'close':return modal.close()
 case 'menu':return button.setAttribute('aria-expanded',String($('aside').classList.toggle('open')))
 case 'lang':bn=!bn;localStorage.setItem('ps-language',bn?'bn':'en');return render()
 case 'reset':return openModal('Reset demo?',`<p>Remove local decisions, changes and audit events and restore the 18 suppliers. Export first if needed.</p>${btn('Reset workspace','confirmReset','primary')}`)
 case 'confirmReset':await init();sessionStorage.removeItem('ps-tour');changeRole(officer);localStorage.removeItem('ps-language');bn=false;return finish('Demo restored')
 case 'start':{
 const a=path==='/demo-admin';changeRole(a?admin:officer);sessionStorage.setItem('ps-tour',a?'admin':'user');location.assign($('.walk').href);return
 }
 case 'end':sessionStorage.removeItem('ps-tour');return render()
 case 'assess':{
 const previous=latest(v.id),a=snapshot(v),before=v.status
 v.status=a.blockers.length?'REMEDIATION_REQUIRED':'UNDER_REVIEW'
 await log('Assessment saved',v.id,{assessment:previous?.id,status:before},{assessment:a.id,score:a.residualRisk,status:v.status},'Manual reassessment under policy v'+s.policy.version,ids(a))
 return finish('Assessment '+a.id+' saved · '+a.level)
 }
 case 'task':{
 const t=tasks().find(t=>t.id===id),old=!!s.completed[id]
 s.completed[id]=!old;await log(old?'Task reopened':'Task completed',t.vendorId,old,!old,t.recommendedAction,t.evidenceIds)
 save();renewRows();return notify('Follow-up updated. Evidence rules remain active.')
 }
 case 'renew':return openModal('Review notice · '+id,`<form id="renew" data-id="${id}">${opts('outcome',['Renewal requested','Non-renewal requested','Escalated for negotiation'],'Renewal requested','Record outcome')}${field('reason','Reason')}<button class="primary">Save review</button><p class="error"></p></form>`)
 case 'performance':return openModal('Performance review',`<form id="performance">${num('performance','Performance / 100',v.performance)}${field('reason','Review notes')}<button class="primary">Save performance</button><p class="error"></p></form>`)
 case 'verify':$('#integrity').textContent=await verify(s.audit);return
 case 'inspect':return openModal('Record details','<pre>'+h(JSON.stringify(filtered[Number(id)],null,2))+'</pre>')
 case 'csv':case 'json':return download(act)
 }
}
async function submit(form,choice){
 const d=Object.fromEntries(new FormData(form)),v=current(),log=(...args)=>record(s,role,...args)
 if('reason' in d&&!d.reason.trim())return error('Enter a meaningful reason.')
 if(form.id==='create'){
 for(const k of ['name','country','category']){d[k]=d[k].trim();if(!norm(d[k]))return error('Complete all vendor text fields.')}
 const match=duplicate(s.vendors,d)
 if(match){
 await log('Duplicate blocked',match.id,null,{name:d.name,country:d.country},'PR01 · Normalized name and country matched')
 save();return error('Duplicate blocked · '+match.id+' already exists.')
 }
 if(s.vendors.length>=500)return error('Demo limit reached.')
 for(const input of form.querySelectorAll('input[type=number]'))d[input.name]=Number(d[input.name])
 const item={id:'V'+String(s.vendors.length+1).padStart(3,'0'),...d,status:choice}
 const docs=documents(item)
 s.vendors.push(item);s.evidence.push(...docs);s.questionnaires.push(...questions(docs))
 await log('Vendor created',item.id,null,item,'PR01 · Unique request')
 if(path==='/app'&&view==='dashboard'){save();location.assign(go('vendors'));return}
 return finish(item.id+' created')
 }
 if(form.dataset.q){
 const q=s.questionnaires.find(x=>x.id===form.dataset.q),e=s.evidence.find(x=>x.vendorId===v.id&&x.type===q.questionId)
 const before=structuredClone({e,q,status:v.status}),status=d['evidence'+q.id]
 e.verificationStatus=status==='Replace with current'?'verified':status
 if(status==='missing'){e.issueDate=null;e.expiryDate=null;e.issuer=null}
 else if(!e.issueDate||status==='Replace with current'){e.issueDate=today();e.expiryDate=shift(365);e.issuer='Demo registry';e.testedControl=true}
 e.summary=status==='missing'?'No document received':'Simulated '+e.type+' · '+e.verificationStatus
 q.answer=d['answer'+q.id];q.evidenceIds=status==='missing'?[]:[e.id];q.rationale=d.reason.trim()
 const a=snapshot(v)
 v.status=a.blockers.length?'REMEDIATION_REQUIRED':'UNDER_REVIEW'
 for(const key of Object.keys(s.completed))if(key.startsWith(v.id+'-'))delete s.completed[key]
 await log('Evidence updated',v.id,before,{e,q,status:v.status,assessment:a.id},q.rationale,[e.id])
 return finish('Check saved · '+pct(a.evidenceCoverage)+' verified · score '+a.residualRisk)
 }
 if(form.id==='decision'){
 const a=latest(v.id),reason=d.reason.trim(),exception=!!d.exception
 const issue=gate(a,role,reason,s.policy,exception)
 const msg=!['APPROVED','REJECTED','REMEDIATION_REQUIRED'].includes(choice)?'Choose a valid decision.':![admin,reviewer].includes(role)?'Select Compliance reviewer or Demo administrator above.':!a||a.policyVersion!==s.policy.version||a.date!==today()?'Run a current assessment first.':choice==='APPROVED'?issue:''
 if(msg){
 await log('Decision blocked',v.id,v.status,{attempt:choice,reason},msg,ids(assess(s,v)));save();return error('Blocked · '+msg)
 }
 const decision={id:'D'+(s.approvals.length+1),vendorId:v.id,decision:choice,reason,reviewerRole:role,assessmentId:a.id,timestamp:new Date().toISOString(),exception:choice==='APPROVED'&&exception&&['HIGH','CRITICAL'].includes(a.level)}
 const old=v.status
 s.approvals.push(decision);v.status=choice
 await log('Decision '+choice,v.id,old,decision,reason,ids(a))
 return finish('Decision recorded · '+choice)
 }
 if(form.id==='policy'){
 if(role!==admin)return error('Choose Demo administrator in the role menu first.')
 const next={version:s.policy.version+1,thresholds:[+d.t0,+d.t1,+d.t2],mandatoryEvidence:d.extra?['identity','insurance']:['identity'],renewalAlertDays:+d.days,exceptions:!!d.exceptions}
 if(!validPolicy(next))return error('Invalid thresholds. Use increasing whole numbers from 1 to 100.')
 const old=s.policy;s.policy=next
 const reopened=s.vendors.filter(v=>v.status==='APPROVED').map(v=>v.id)
 for(const id of reopened)vendor(id).status='UNDER_REVIEW'
 await log('Policy updated','PR09',old,{policy:next,reopened},'Administrator saved thresholds and review controls')
 return finish('Policy v'+next.version+' saved · reassess before deciding')
 }
 if(form.id==='renew'){
 const id=form.dataset.id,c=s.contracts.find(x=>x.id===id)
 s.renewed[id]=d.outcome
 await log('Renewal reviewed',id,deadline(c),d.outcome,d.reason,[id+'.1',id+'.2'])
 return finish('Review saved · no external notices sent')
 }
 if(form.id==='performance'){
 const old=v.performance;v.performance=Number(d.performance)
 await log('Performance reviewed',v.id,old,v.performance,d.reason,[v.id]);return finish('Performance saved')
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!b){if(!e.target.closest('aside')){$('aside')?.classList.remove('open');$('.mobile')?.setAttribute('aria-expanded','false')}return}
 const {act,id}=b.dataset
 if(['contract','explain'].includes(act))return explain(act==='contract'?'contract':'risk',b)
 guard(()=>click(act,id,b))
})
document.addEventListener('submit',e=>{e.preventDefault();guard(()=>submit(e.target,e.submitter?.value))})
document.addEventListener('input',e=>{if(e.target.id==='search')path==='/app'?registryRows():dataRows()})
document.addEventListener('change',e=>{
 const {id,value}=e.target
 if(id==='pick')location.assign(go(view,value))
 if(id==='role'){changeRole(value);render();notify('Demo role · '+role)}
 if(id==='dataset'){$('#search').value='';dataRows()}
 if(id==='actor')dataRows()
 if(id==='filter')renewRows()
 if(/^v[123]$/.test(id)){query.set(id,value);history.replaceState({},'','?'+query);render()}
})
if(path==='/features'||path==='/audit')try{report=await (await fetch('/test-report.json')).json()}catch{}
try{
 s=JSON.parse(localStorage.getItem(storeKey))
 if(!s)await init()
 render()
}catch(err){root.innerHTML='<main><h1>Workspace unavailable</h1><p>Allow browser storage and reload. '+h(err.message)+'</p></main>'}
