// Approved contract: work/features/2026-12-08-enrich-agent-handoff/cp2-spec.md.
// This guide reads the existing case/report projections. Navigation never incorporates,
// approves, assigns or sends a chat message; those operations keep their existing controls.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const list=value=>Array.isArray(value)?value:[];
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pending=item=>item&&!['complete','not-applicable'].includes(item.status);
const hasProposal=view=>Boolean(selectHandoffProposal(view));
const tabs=new Set(['context','functional','questions','review','delivery']);
const button=(label,action,extra='',primary=false)=>`<button type="button" class="button ${primary?'primary':''}" data-handoff-action="${action}" ${extra}>${escape(label)}</button>`;

/** One selection rule is shared by the guide copy and the existing proposal opener. */
export function selectHandoffProposal(view={}){
  const receipts=[...list(view.case?.proposalReviewAdoptions),...list(view.case?.documentaryApplyReceipts)];
  const consumed=new Set(receipts.map(receipt=>receipt.proposalId));
  const candidates=[];
  const add=(kind,id,value)=>{if(typeof id==='string'&&id.trim())candidates.push({kind,id,at:Date.parse(value.createdAt||value.finishedAt||'')||0});};
  for(const job of list(view.ecosystem?.jobs)){
    const proposal=job.proposal;
    if(job.status==='completed'&&job.canApply!==false&&proposal?.canApply!==false&&['pending-review','generated-pending-review'].includes(proposal?.status))add('ecosystem',job.id,job);
  }
  for(const proposal of list(view.case?.proposals)){
    if(proposal.schema==='onboarding.v4.profile-documentary.v2'&&proposal.canAdopt!==false&&(proposal.canAdopt===true||proposal.current===true)&&!consumed.has(proposal.id))add('documentary',proposal.id,proposal);
  }
  const selected=candidates.reverse().sort((a,b)=>b.at-a.at)[0];
  return selected?{kind:selected.kind,id:selected.id,canIncorporate:view.permissions?.canEdit===true}:null;
}

export function validHandoffReport(report,caseId){
  return Boolean(UUID.test(caseId||'')&&report&&UUID.test(report.id||'')&&report.caseId===caseId&&report.status==='published'&&report.current===true);
}

export function safeHandoffReportUrl(url){
  if(typeof url!=='string')return null;
  if(/^\/dashboard\/enrich\/[1-9]\d{0,9}\/$/.test(url))return url;
  const match=url.match(/^\/dashboard\/enrich\/cases\/([^/]+)\/(?:versions\/([^/]+)\/)?$/);
  return match&&UUID.test(match[1])&&(!match[2]||UUID.test(match[2]))?url:null;
}

function navigationTarget(target,permissions={}){
  if(!target||!tabs.has(target.tab))return null;
  // These callbacks open existing screens, not business mutations. Sensitive actions
  // are offered only when the current backend permissions support their control.
  if(target.action==='assign'&&!permissions.canAssign)return null;
  if(target.action==='handoff'&&!permissions.canHandoff)return null;
  const result={tab:target.tab};
  if(target.action==='assign')result.action='assign';
  if(target.action==='proposal')result.action='proposal';
  if(typeof target.questionId==='string')result.questionId=target.questionId;
  if(typeof target.field==='string')result.field=target.field;
  return result;
}

/** Pending lists come from the operational projection, never from report counters. */
export function buildHandoffSteps(view={},actor={}){
  const permissions=view.permissions||{},stages=list(view.stageProgress?.stages);
  const proposal=selectHandoffProposal(view);
  const itemsFor=(ids,filter=()=>true)=>stages.filter(s=>ids.includes(s.id)).flatMap(s=>list(s.requirements)).filter(item=>pending(item)&&filter(item));
  const action=(label,target)=>({label,target});
  const steps=[
    {id:'sources',label:'Resumen y fuentes',description:proposal?'Contrasta el resultado con sus fuentes y revisa la propuesta disponible.':'Contrasta las recomendaciones del reporte con sus fuentes y la ficha funcional.',items:itemsFor(['context']),actions:[action('Revisar fuentes',{tab:'context'}),proposal?.canIncorporate?action('Ver propuesta e incorporar selección',{tab:'context',action:'proposal'}):action('Revisar ficha funcional',{tab:'functional'})]},
    {id:'questions',label:'Preguntas bloqueantes',description:'Distingue las preguntas propuestas de las incorporadas y aclara sus decisiones.',items:itemsFor(['questions']),actions:[action('Revisar preguntas',{tab:'questions'})]},
    {id:'criteria',label:'Criterios y escenarios',description:'Comprueba los criterios y sus escenarios antes de solicitar una decisión.',items:itemsFor(['functional'],r=>/criteria|scenario/.test(r.id||'')),actions:[action('Revisar criterios y escenarios',{tab:'functional',field:'criteria'})]},
    {id:'review',label:'Confirmación humana',description:'Completa los responsables y la revisión; la entrega conserva sus verificaciones.',items:itemsFor(['review','delivery']),actions:[...(permissions.canAssign?[action('Asignar responsables',{tab:'review',action:'assign'})]:[]),action('Ir a revisión',{tab:'review'}),...(permissions.canHandoff?[action('Consultar entrega habilitada',{tab:'delivery'})]:[])]}
  ];
  for(const step of steps){
    step.items=step.items.map(item=>({...item,target:navigationTarget(item.target,permissions),mine:Boolean(actor.id&&item.ownerId===actor.id)}));
    step.actions=step.actions.filter(a=>navigationTarget(a.target,permissions));
  }
  return steps;
}

export function createEnrichHandoff({request,getContext,onNavigate=()=>{},onGuide=()=>{},onBeforeOpen=()=>{}}={}){
  const host=document.createElement('aside');
  host.id='enrich-handoff-panel';host.className='enrich-handoff-panel';host.hidden=true;
  host.setAttribute('role','complementary');host.setAttribute('aria-label','Guía del reporte');
  document.body.append(host);
  let scope='',epoch=0,intent=0,destroyed=false,candidate=null,activeReport=null,currentView=null;
  let phase='checking',message='',welcome=true,step=0,busy=false,returnFocus=null,checkedRevision=null;
  const memory=new Map(),inflight=new Map();
  const context=()=>getContext?.()||{};
  const scopeOf=ctx=>ctx.actor?.id&&UUID.test(ctx.view?.case?.id||'')?`${ctx.actor.id}:${ctx.view.case.id}`:'';
  const sessionKey=(actorId,caseId,reportId)=>`v4-enrich-guide:${encodeURIComponent(actorId)}:${caseId}:${reportId}`;
  const remembered=key=>{try{return sessionStorage.getItem(key)||memory.get(key);}catch{return memory.get(key);}};
  const remember=(key,value)=>{memory.set(key,value);try{sessionStorage.setItem(key,value);}catch{}};
  const isOpen=()=>!host.hidden;
  const blocked=()=>{const ctx=context();return Boolean(ctx.dirty||ctx.blocked);};

  function syncScope(){
    const next=scopeOf(context());
    if(next!==scope){scope=next;epoch++;candidate=null;activeReport=null;currentView=null;checkedRevision=null;host.hidden=true;host.innerHTML='';document.body.classList.remove('v4-handoff-open');welcome=true;step=0;}
    return scope;
  }
  const same=(token)=>!destroyed&&epoch===token.epoch&&intent===token.intent&&scope===token.scope&&scopeOf(context())===token.scope;
  function focusReturn(){
    const target=returnFocus?.isConnected&&returnFocus!==document.body?returnFocus:document.querySelector('[data-enrich-guide-open]');
    target?.focus?.();
  }
  function close({restore=true}={}){
    if(activeReport&&scope&&scopeOf(context())===scope){const ctx=context();remember(sessionKey(ctx.actor.id,ctx.view.case.id,activeReport.id),'deferred');}
    host.hidden=true;document.body.classList.remove('v4-handoff-open');candidate=null;
    // Invalidate a pending revalidation: closing must not open the panel again.
    epoch++;
    if(restore)focusReturn();
  }
  function show(){
    const wasOpen=isOpen();
    if(!wasOpen){returnFocus=document.activeElement;onBeforeOpen();host.hidden=false;document.body.classList.add('v4-handoff-open');}
    render();
    if(!wasOpen)host.querySelector('#enrich-handoff-title')?.focus();
  }
  const actionMarkup=action=>button(action.label,'navigate',`data-handoff-target="${escape(JSON.stringify(action.target))}"`);
  function render(){
    if(host.hidden||destroyed)return;
    const focused=document.activeElement,focusAction=host.contains(focused)?focused.dataset?.handoffAction:null;
    const focusStep=host.contains(focused)?focused.dataset?.handoffStep:null;
    const hadFocus=host.contains(focused),focusId=hadFocus?focused.id:null;
    const focusIndex=[...host.querySelectorAll('[data-handoff-action]')].filter(el=>el.dataset.handoffAction===focusAction).indexOf(focused);
    const focusReport=hadFocus&&focused.hasAttribute('data-handoff-report');
    const scrollTop=host.querySelector('.handoff-body')?.scrollTop||0;
    host.dataset.handoffState=phase;
    const ready=phase==='ready'&&currentView&&activeReport;
    const title=ready?(welcome?(hasProposal(currentView)?'Ya preparé una propuesta.':'Tu reporte está listo.'):'Tu siguiente paso'):({checking:'Comprobando el reporte',stale:'Esta versión requiere revisión',forbidden:'Acceso al expediente no disponible',unavailable:'El reporte todavía no está listo',error:'No pudimos confirmar el estado'})[phase];
    let body='';
    if(ready){
      const steps=buildHandoffSteps(currentView,context().actor),selected=steps[step],functional=currentView.case.functional||{};
      const reportUrl=safeHandoffReportUrl(activeReport.versionUrl||activeReport.url);
      const owned=steps.flatMap(s=>s.items).filter(item=>item.mine);
      body=`<p class="handoff-intro">${welcome?'Revisemos qué falta para avanzar.':'La guía conserva el contexto y los permisos de este expediente.'}</p>
        <div class="handoff-report"><strong>${escape(functional.title||'Requerimiento')}</strong><small>Reporte ${activeReport.version?'v'+escape(activeReport.version):'publicado'} · Propuesta para revisar</small></div>
        <nav class="handoff-steps" aria-label="Pasos de la guía">${steps.map((s,i)=>`<button type="button" data-handoff-step="${i}" aria-current="${step===i?'step':'false'}"><span>${i+1}</span><strong>${escape(s.label)}</strong></button>`).join('')}</nav>
        ${welcome?`<div class="handoff-bubble">${hasProposal(currentView)&&currentView.permissions?.canEdit?'El reporte está publicado. Primero revisa sus fuentes y la propuesta. Después podrás incorporar una selección y continuar con los pendientes del equipo.':'El reporte está publicado. Revisa sus fuentes y contrasta las recomendaciones con la ficha funcional. Después podrás continuar con los pendientes del equipo.'}</div>${!owned.length?'<p class="handoff-note">Los siguientes pasos muestran el estado del equipo. Las acciones de cada persona conservan sus permisos.</p>':''}<div class="handoff-actions">${button('Empezar revisión','start','',true)}</div>`:`<section aria-labelledby="handoff-step-title"><p class="handoff-step-label">Paso ${step+1} de 4 · recorrido</p><h3 id="handoff-step-title" tabindex="-1">${escape(selected.label)}</h3><p>${escape(selected.description)}</p>${step===0?`<p class="handoff-note">En el expediente: ${list(functional.questions).length} preguntas · ${list(functional.criteria).length} criterios · ${list(functional.scenarios).length} escenarios. Las propuestas del informe se incorporan por separado.</p>`:''}<ul class="handoff-pending">${selected.items.slice(0,4).map(item=>`<li><strong>${escape(item.label)}</strong>${item.reason?`<p>${escape(item.reason)}</p>`:''}${item.ownerId?`<small>${item.mine?'Asignado a ti':'Responsable: '+escape(list(currentView.identities).find(i=>i.id===item.ownerId)?.name||'equipo')}</small>`:''}</li>`).join('')}</ul>${!selected.items.length?'<p class="handoff-note">No hay pendientes registrados en esta sección. Consulta el expediente para revisar la información disponible.</p>':''}${selected.items.length>4?`<p class="handoff-note">${selected.items.length} pendientes en esta etapa; consulta el expediente para verlos todos.</p>`:''}<div class="handoff-actions">${selected.actions.map(actionMarkup).join('')}${button('Guíame con Hermes','guide','',true)}</div></section>`}
        <div class="handoff-secondary">${reportUrl?`<a class="button" data-handoff-report href="${escape(reportUrl)}" target="_blank" rel="noopener">Abrir reporte ↗</a>`:''}${button('Ahora no','close')}</div>
        <p class="handoff-footnote">Avanzar en la guía no incorpora contenido, no responde preguntas y no aprueba el funcional. Hermes prepara una consulta; tú decides enviarla.</p>`;
    }else{
      body=`<p class="handoff-message" role="status">${escape(message||'Consultando la versión y sus permisos…')}</p>${phase==='checking'?'':`<div class="handoff-actions">${button(phase==='stale'?'Consultar versión vigente':'Volver a consultar','retry')}${button('Cerrar','close')}</div>`}`;
    }
    host.innerHTML=`<header class="handoff-header"><div><p>HERMES · GUÍA DEL REPORTE</p><h2 id="enrich-handoff-title" tabindex="-1">${escape(title||'Guía del reporte')}</h2></div><button type="button" data-handoff-action="close" class="handoff-close" aria-label="Cerrar guía">×</button></header><div class="handoff-body">${body}</div>`;
    host.setAttribute('aria-busy',String(busy));
    if(busy)for(const el of host.querySelectorAll('button'))if(el.dataset.handoffAction!=='close')el.disabled=true;
    let nextFocus;
    if(focusStep!==undefined&&focusStep!==null)nextFocus=host.querySelector(`[data-handoff-step="${focusStep}"]`);
    else if(focusAction)nextFocus=[...host.querySelectorAll('[data-handoff-action]')].filter(el=>el.dataset.handoffAction===focusAction)[focusIndex];
    else if(focusId)nextFocus=[...host.querySelectorAll('[id]')].find(el=>el.id===focusId);
    else if(focusReport)nextFocus=host.querySelector('[data-handoff-report]');
    if(hadFocus)(nextFocus&&!nextFocus.disabled?nextFocus:host.querySelector('#enrich-handoff-title'))?.focus({preventScroll:true});
    host.querySelector('.handoff-body').scrollTop=scrollTop;
  }

  function rejectReport(report){
    if(report?.status==='published'){phase='stale';message='El expediente cambió o no pudimos comprobar la vigencia de esta versión. Consulta la versión vigente antes de continuar.';}
    else {phase='unavailable';message=report?.status==='failed'?'La última generación no terminó. Revisa el estado desde el expediente; esta guía no inicia otra generación.':'La última versión aún no está publicada. Puedes continuar cuando el reporte esté disponible.';}
  }
  async function lookup(caseId,reportId){
    let id=reportId;
    if(!id){
      const data=await request(`/cases/${encodeURIComponent(caseId)}/discovery-reports`);
      const latest=list(data.reports)[0];
      if(!latest)return null;
      // The latest attempt matters even when it failed. An older published report
      // must not masquerade as completion of the current generation.
      if(latest.status!=='published')return latest;
      id=latest.id;
    }
    if(!UUID.test(id||''))return null;
    const {report}=await request(`/cases/${encodeURIComponent(caseId)}/discovery-reports/${encodeURIComponent(id)}`);
    if(report?.id!==id)throw new Error('report_identity_mismatch');
    return report;
  }
  async function activate(caseId,reportId,{explicit=false,preserve=false}={}){
    syncScope();
    const ctx=context();
    if(destroyed||!scope||ctx.view.case.id!==caseId||reportId!==undefined&&!UUID.test(reportId))return false;
    if(blocked()){candidate={caseId,reportId,explicit};return false;}
    if(!explicit&&reportId&&remembered(sessionKey(ctx.actor.id,caseId,reportId)))return false;
    const key=`${scope}:${epoch}:${reportId||'latest'}:${explicit}`;
    if(inflight.get(key)?.intent===intent)return inflight.get(key).task;
    const token={scope,epoch,intent:++intent};
    const task=(async()=>{
      try{
        const report=await lookup(caseId,reportId);
        if(!same(token))return false;
        if(blocked()){candidate={caseId,reportId,explicit};return false;}
        if(!validHandoffReport(report,caseId)){
          if(explicit){activeReport=null;currentView=null;rejectReport(report);show();}
          return false;
        }
        const key=sessionKey(ctx.actor.id,caseId,report.id);
        if(!explicit&&remembered(key))return false;
        const view=await request(`/cases/${encodeURIComponent(caseId)}`);
        if(!same(token)||view?.case?.id!==caseId)return false;
        if(blocked()){candidate={caseId,reportId:report.id,explicit};return false;}
        // Check again after loading the operational view. This prevents a changed
        // functional/context version during the two reads from enabling old actions.
        const confirmed=await lookup(caseId,report.id);
        if(!same(token))return false;
        if(!validHandoffReport(confirmed,caseId)){
          if(explicit){activeReport=null;currentView=null;rejectReport(confirmed);show();}
          return false;
        }
        if(blocked()){candidate={caseId,reportId:report.id,explicit};return false;}
        if(!explicit&&remembered(key))return false;
        activeReport=confirmed;currentView=view;checkedRevision=view.case.revision;phase='ready';message='';candidate=null;
        if(!preserve){welcome=true;step=0;}
        remember(key,'shown');show();return true;
      }catch(error){
        if(!same(token))return false;
        if(blocked()){candidate={caseId,reportId,explicit};return false;}
        if(explicit){
          activeReport=null;currentView=null;
          phase=[401,403].includes(error.status)?'forbidden':'error';
          message=phase==='forbidden'?'Tu sesión o tus permisos no permiten continuar con la guía de este expediente. El acceso al reporte conserva sus reglas.':'No pudimos confirmar el estado. Vuelve a consultar; no se ha generado ni guardado nada.';
          show();
        }
        return false;
      }finally{if(inflight.get(key)?.intent===token.intent)inflight.delete(key);}
    })();
    inflight.set(key,{task,intent:token.intent});return task;
  }
  const consider=(caseId,reportId)=>activate(caseId,reportId);
  const open=reportId=>{syncScope();return activate(context().view?.case?.id,reportId,{explicit:true});};
  async function update(){
    syncScope();if(destroyed||!scope)return false;
    if(candidate&&!blocked())return activate(candidate.caseId,candidate.reportId,{explicit:candidate.explicit});
    if(isOpen()&&phase==='ready'&&activeReport){
      if(context().view.case.revision!==checkedRevision&&!blocked())return activate(context().view.case.id,activeReport.id,{explicit:true,preserve:true});
      render();
    }
    return false;
  }
  async function runAction(kind,target){
    if(busy||!activeReport||blocked())return;
    const id=activeReport.id,selectedStep=step;
    busy=true;render();
    try{
      if(!await activate(context().view.case.id,id,{explicit:true,preserve:true}))return;
      if(!activeReport||phase!=='ready'||blocked())return;
      if(kind==='guide'){
        const selected=buildHandoffSteps(currentView,context().actor)[selectedStep];
        const item=selected.items.find(i=>i.mine)||selected.items[0];
        const text=item?`Ayúdame con este pendiente del requerimiento: ${item.label}. ${item.reason||''} Explica qué falta y qué puedo revisar con las fuentes disponibles.`:`Ayúdame a revisar ${selected.label.toLowerCase()} de este requerimiento. Distingue las propuestas de lo incorporado y las decisiones que debe tomar el equipo.`;
        close({restore:false});onGuide({text,questionId:item?.target?.questionId});
      }else{
        const safe=navigationTarget(target,currentView.permissions);
        const allowed=buildHandoffSteps(currentView,context().actor)[selectedStep].actions.some(a=>JSON.stringify(a.target)===JSON.stringify(safe));
        if(!safe||!allowed)return;
        close({restore:false});await onNavigate(safe);
      }
    }finally{busy=false;render();}
  }
  function click(event){
    const control=event.target.closest('[data-handoff-action],[data-handoff-step]');if(!control||!host.contains(control)||control.disabled)return;
    if(control.hasAttribute('data-handoff-step')){step=Number(control.dataset.handoffStep);welcome=false;render();host.querySelector('#handoff-step-title')?.focus();return;}
    const action=control.dataset.handoffAction;
    if(action==='close')close();
    else if(action==='start'){welcome=false;step=0;render();host.querySelector('#handoff-step-title')?.focus();}
    else if(action==='retry')void open();
    else if(action==='guide')void runAction('guide');
    else if(action==='navigate'){
      let target;try{target=JSON.parse(control.dataset.handoffTarget);}catch{return;}
      void runAction('navigate',target);
    }
  }
  function keydown(event){if(event.key==='Escape'&&isOpen()&&host.contains(document.activeElement)&&!document.querySelector('dialog[open]')){event.preventDefault();close();}}
  host.addEventListener('click',click);document.addEventListener('keydown',keydown);
  function destroy(){destroyed=true;epoch++;candidate=null;document.body.classList.remove('v4-handoff-open');host.removeEventListener('click',click);document.removeEventListener('keydown',keydown);host.remove();}
  return {consider,open,update,close,destroy,isOpen};
}
