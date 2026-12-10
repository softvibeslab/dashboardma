import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
import {getSession} from '../auth.js';
import {displayIdentity} from '../onboarding-v3/identity.js';
import {AzureIntake,azureIntakeFromEnv} from '../onboarding-v2/azure-intake.js';
import {DocumentaryAI} from '../onboarding-v3/documentary-ai.js';
import {brokerTransport} from '../onboarding-v2/hermes-broker.js';
import {sensitive} from '../onboarding-v2/documentary-contract.js';
import {createCase,applyAction,caseView,hash,functionalHash,isDiscovery,discoveryLinkBlocker} from './model.js';
import {CaseStore} from './store.js';
import {createIntegrations,importSnapshot,adoption,assertProposalCurrent} from './integrations.js';
import {resolveV4Runtime} from './runtime-config.js';
import {ChatService,serializeProfile} from './chat-service.js';
import {KnowledgeCatalog} from './knowledge-catalog.js';
import {HermesProfileClient} from './hermes-profile-client.js';
import {profileDocumentaryIntegrations} from './profile-documentary.js';
import {QuestionService} from './question-service.js';
import {TeamDirectory,teamDirectoryHash,areaProfile} from './team-directory.js';
import {buildGuide,caseFacts,parseAzureInput,createRateLimiter} from './guide.js';
import {ScopedAzureIntake} from './azure-intake.js';
import {AzureConnections,sameAzureResource,importOrganizationAllowed,canonicalOrganization} from './azure-connections.js';
import {azureScope} from '../onboarding-v3/azure-links.js';
import {AzureCredentials,AZURE_TOKEN_ORGANIZATIONS} from './azure-credentials.js';
import {AttachmentService} from './attachments.js';
import {ContextFileService} from './context-files.js';
import {handleContextRoutes} from './context-routes.js';
import {ContextExtractorClient} from './context-extractor.js';
import {ContextUrlCapture} from './context-url.js';
import {DocumentConnectionService} from './document-connections.js';
import {handleDocumentConnectionRoutes} from './document-connection-routes.js';
import {ContextProfileService} from './context-profile.js';
import {ContextFindingsService} from './context-findings.js';
import {ContextGraphService} from './context-graph.js';
import {ProposalReviewService} from './proposal-review.js';
import {contextDependencyHash,assertContextReady} from './context-state.js';
import {EcosystemService} from './ecosystem-service.js';
import {handleEcosystemRoutes} from './ecosystem-routes.js';
import {AssignmentBoards} from './assignment-boards.js';
import {VaultIngestService} from './vault-ingest.js';
import {EnrichConfigService} from './enrich-config.js';
import {AutoEnrichService} from './auto-enrich.js';
import {UsageLedger,withUsageTracking,usageReport} from './usage-ledger.js';
import {BriefService} from './case-brief.js';
import {artifactHtml} from './artifact-html.js';
import {PlanningService} from './planning.js';
import {QuestionGuestService} from './question-guests.js';
import {QuestionNotificationService} from './question-notifications.js';
import {ReportAccess} from './report-access.js';
import {DiscoveryReportService} from './discovery-report.js';
import {DiscoveryShares,SHARE_UNAVAILABLE_PAGE,rateLimiter} from './discovery-shares.js';
import {analysisProgress} from './analysis-progress.js';
import {buildStageProgress} from './stage-progress.js';
import {projectCheckpoints,applyCheckpointAction,ecosystemArtifacts} from './checkpoint-domain.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const roles=new Set(['editor','reviewer','qa','coordinator']);
const fail=(status,code,message)=>{throw Object.assign(new Error(message),{status,code});};
const fields=(input,allowed)=>{
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!allowed.includes(k)))fail(400,'invalid-fields','La solicitud contiene campos no admitidos.');
};
const routeId=value=>{try{return decodeURIComponent(value);}catch{fail(400,'invalid-path','Identificador de ruta inválido.');}};
const requestId=id=>{if(typeof id!=='string'||!uuid.test(id))fail(400,'request-id','Identificador de solicitud inválido.');};
const revision=(state,input)=>{if(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision!==state.revision)throw Object.assign(new Error('La versión cambió; compara tus cambios con la versión vigente.'),{status:409,code:'stale-revision',currentRevision:state.revision});};
const editor=actor=>{if(!actor.roles.includes('editor'))fail(403,'forbidden','Se requiere permiso de edición.');};
const publicUser=u=>({id:u.id,roles:[...u.roles],...displayIdentity(u)});
const timestamp=()=>new Date().toISOString();
const jobBinding=s=>hash({functionalVersion:s.functionalVersion,sources:s.sourceSnapshots,seeds:s.seedVersions||[],reviews:s.summaryReviews||[],context:contextDependencyHash(s)});
const markdown=state=>{
 const f=state.functional;
 const label=state.workflowState==='accepted'?'Aceptación funcional vigente':'Borrador — pendiente de aceptación';
 const out=[`# ${f.title}`,`Estado: ${label}`,`Versión funcional: ${state.functionalVersion}`,`Huella funcional: ${functionalHash(state)}`,`\n## Necesidad\n${f.need||'Pendiente'}`];
 for(const [key,title] of [['inScope','Incluye'],['outOfScope','Fuera de alcance'],['actors','Actores'],['processSteps','Proceso'],['businessRules','Reglas de negocio'],['preconditions','Precondiciones'],['dependencies','Dependencias'],['wireframes','Maqueta']])out.push(`\n## ${title}\n`+((f[key]||[]).map(x=>'- '+(typeof x==='string'?x:JSON.stringify(x))).join('\n')||state.sectionDeclarations?.[key]?.rationale||'Pendiente'));
 out.push('\n## Criterios de aceptación\n'+f.criteria.map(c=>`- ${c.id}: ${c.text}\n  Resultado esperado: ${c.expectedOutcome}`).join('\n'));
 out.push('\n## Escenarios\n'+f.scenarios.map(s=>`### ${s.id} · ${s.criterionId}\nPrecondiciones: ${s.preconditions}\n${s.steps.map((step,i)=>`${i+1}. ${step}`).join('\n')}\nResultado esperado: ${s.expectedResult}\nDatos de prueba: ${s.testData}\nEstado: planeado, sin ejecución de software`).join('\n\n'));
 out.push('\n## Preguntas\n'+f.questions.map(q=>`- ${q.id}: ${q.text}${q.blocking?' (bloqueante)':''}\n  Respuesta: ${q.answer||'Pendiente'}\n  Fundamento: ${q.rationale||'Pendiente'}`).join('\n'));
 out.push('\n## Fuentes\n'+(state.sourceSnapshots||[]).map(s=>`- ${s.id} · ${s.kind} · ${s.retrievedAt||''}`).join('\n'));
 return out.join('\n')+'\n';
};

/** An isolated, single-writer V4 application. Integrations are injected and never auto-run. */
const REPORT_DENIED_PAGE='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin acceso al reporte</title></head><body style="font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem;line-height:1.5"><h1>No tienes acceso a este reporte</h1><p>Pide acceso a un administrador o coordinador de Onboarding V4.</p></body></html>';
const TOKEN_UNAVAILABLE_PAGE='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Link no disponible</title><link rel="stylesheet" href="__V4_BASE__/azure-token.css"></head><body><main class="token-page"><h1>Este link ya no está disponible</h1><p>Pide un link nuevo a la persona que administra Onboarding V4.</p></main></body></html>';
export function createV4Server({dataDir=path.join(root,'data/onboarding-v4'),users=[],basePath='/dashboard/onboarding-v4',authMode='sso',sessionSecret='',publicOrigin='',integrations,azureIntake,azureConnections,documentaryAI,chatProfile,knowledgeCatalog,teamDirectory,chatDeadlineMs,contextExtractor,contextUrlCapture,contextUrlDeniedHosts=[],adminAllowlist=[],azureCredentials=null,reportAccess:reportAccessOptions={},questionNotificationOptions={},documentConnectionOptions={}}={}){
 if(!/^\/[a-zA-Z0-9/_-]+$/.test(basePath))throw Error('V4_BASE_PATH inválido.');
 basePath=basePath.replace(/\/$/,'');
 if(!['sso','local-review'].includes(authMode))throw Error('V4_AUTH_MODE inválido.');
 if(authMode==='sso'&&!sessionSecret)throw Error('SSO requiere SESSION_SECRET; no hay fallback local.');
 if(publicOrigin&&new URL(publicOrigin).origin!==publicOrigin)throw Error('V4_PUBLIC_ORIGIN debe ser un origen exacto.');
 if(!Array.isArray(users)||new Set(users.map(u=>u.id)).size!==users.length||users.some(u=>!u.id||!Array.isArray(u.roles)||u.roles.some(r=>!roles.has(r))))throw Error('Identidades V4 inválidas.');
 const store=new CaseStore({dataDir}),sessions=new Map(),running=new Map();
 const profile=chatProfile?serializeProfile(chatProfile):null;
 // Indicadores de consumo (E3): cada consumidor del perfil contabiliza con su origen.
 const usageLedger=new UsageLedger({dataDir});
 const track=origin=>profile?withUsageTracking(profile,usageLedger,origin):profile;
 const catalog=knowledgeCatalog instanceof KnowledgeCatalog?knowledgeCatalog:new KnowledgeCatalog(knowledgeCatalog?{catalog:knowledgeCatalog}:{});
 const attachmentConnector=azureIntake||new AzureIntake();
 const baseServices=integrations||createIntegrations({azureIntake:attachmentConnector,documentaryAI});
 const directory=teamDirectory instanceof TeamDirectory?teamDirectory:new TeamDirectory(teamDirectory?{directory:teamDirectory}:{});
 const services=profile?profileDocumentaryIntegrations({base:baseServices,profile:track('documentary'),catalog,teamDirectory:directory}):baseServices;
 const identities=users.map(publicUser);
 const authorizeAzure=async(state,actor)=>{await catalog.resolve(state,actor);if(azureConnections)for(const source of state.sourceSnapshots||[])if(source.snapshot?.root)azureConnections.forSource(actor,source);};
 const authorizeAzureTarget=(actor,target)=>catalog.resolve({id:randomUUID(),createdBy:actor.id,assignments:{},functional:{},sourceSnapshots:[{snapshot:{organization:target.organization,project:target.project}}]},actor);
 const azureRead=async(actor,target)=>{await authorizeAzureTarget(actor,target);return azureConnections?azureConnections.read(actor,target):services.read(target.workItemId);};
 const azureSearch=async(actor,target,q)=>{await authorizeAzureTarget(actor,target);const result=await (azureConnections?azureConnections.search(actor,target,q):services.search(q));await authorizeAzureTarget(actor,target);if(azureConnections)azureConnections.resolve(actor,target);return result;};
 const azureTarget=(actor,input={})=>{
  if(azureConnections)return azureConnections.resolve(actor,input);
  if(input.connectionId!==undefined||input.project!==undefined){if(typeof input.connectionId!=='string'||typeof input.project!=='string')fail(400,'azure-target-required','Selecciona conexión y proyecto juntos.');if(input.connectionId!=='legacy'||input.project.toLowerCase()!==azureScope.project.toLowerCase())fail(403,'azure-target-forbidden','No tienes acceso a este destino Azure.');}
  return {connectionId:'legacy',organization:'https://dev.azure.com/'+azureScope.organization,project:azureScope.project,...(input.workItemId?{workItemId:input.workItemId}:{})};
 };
 const boards=new AssignmentBoards({dataDir,teamDirectory:directory,users:identities});
 const loginUrl='/dashboard/auth/login?returnTo='+encodeURIComponent(basePath);
 const send=(res,status,value)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(value));};
 const get=async id=>{if(!uuid.test(id))fail(404,'not-found','Expediente no encontrado.');const state=await store.read(id);if(!state)fail(404,'not-found','Expediente no encontrado.');return state;};
 const integrationStatus=async()=>{let a;try{a=await services.available();}catch{a={azure:false,ai:false};}return {azure:{enabled:azureConnections?true:Boolean(a.azure),mode:'read-only'},ai:{enabled:Boolean(a.ai),mode:'documentary-proposals',...(a.profileId?{profileId:a.profileId}:{})}};};
 const view=async(state,actor)=>{
  if(azureConnections)await authorizeAzure(state,actor);
  // A read may finish just as a job commits and releases its local reservation.
  if((state.aiExecutions||[]).some(job=>job.status==='in-progress'&&!running.has(job.executionId)))state=await get(state.id);
  const result=caseView(state,actor,users);
  const safe=structuredClone(result.case||state);
  delete safe.questionNotificationOutbox;delete safe.questionDetails;delete safe.contextAnalyses;delete safe.contextJobs;delete safe.questionAdoptions;
  delete safe.ecosystem;delete safe.ecosystemCheckpoints;
  delete safe.chatApplyReceipts;delete safe.documentaryApplyReceipts; // External provenance is exposed only by the authorized chat routes.
  for(const key of ['contextFiles','contextUrls','contextFileJobs','contextFileReceipts','contextSelection','contextGraphs','contextGraphReceipts'])delete safe[key];
  const filtered=[];for(const proposal of safe.proposals||[]){if(['onboarding.v4.profile-documentary.v1','onboarding.v4.profile-documentary.v2'].includes(proposal.schema)){if(proposal.actor!==actor.id)continue;try{await catalog.revalidate(state,actor,proposal.context,{allowStaleContent:true});}catch{continue;}const {context,...publicProposal}=proposal;let current=false;try{await services.assertCurrent(state,proposal,actor);current=true;}catch{}filtered.push({...publicProposal,current,canAdopt:current,contextManifest:context?.manifest});}else filtered.push(proposal);}safe.proposals=filtered;
  safe.proposalReviewAdoptions=(state.proposalReviewAdoptions||[]).filter(r=>r.actorId===actor.id&&filtered.some(p=>p.id===r.proposalId));
  safe.aiExecutions=(safe.aiExecutions||[]).map(j=>j.status==='in-progress'&&!running.has(j.executionId)?{...j,status:'interrupted',code:'interrupted-no-retry'}:j);
  const projected={...result,case:safe,actor,identities,integrations:await integrationStatus(),...await questions.project(state,actor)};
  projected.stageProgress=buildStageProgress(state,projected);
  try{projected.ecosystem={...await ecosystem.project(state,actor),checkpoints:projectCheckpoints(state,projected)};}
  catch(error){if(error.status!==403)throw error;projected.ecosystem={canEnrich:false,jobs:[],details:[],checkpoints:[],caseRevision:state.revision};}
  return projected;
 };
 const attachments=new AttachmentService({azureIntake:attachmentConnector,catalog,readCase:get,resolveConnector:(state,actor,source)=>azureConnections?azureConnections.connector(actor,azureConnections.forSource(actor,source)):attachmentConnector});
 // Brief del caso (E4): resumen persistente ≤ 4 KB que el catálogo antepone al contexto.
 const briefs=new BriefService({store});
 const questions=new QuestionService({caseStore:store,catalog,profile:track('diagnosis'),users,teamDirectory:directory,view,briefs});
 const chat=new ChatService({caseStore:store,catalog,profile:track('chat'),users,view,teamDirectory:directory,deadlineMs:chatDeadlineMs});
 const guests=new QuestionGuestService({caseStore:store,questionService:questions});
 const guestLimiter=createRateLimiter({limit:20});
 const guideLimiter=createRateLimiter({limit:10,windowMs:60000});
 const contextFiles=new ContextFileService({store,catalog,users,extractor:contextExtractor,urlCapture:contextUrlCapture||new ContextUrlCapture({deniedHosts:[...(publicOrigin?[new URL(publicOrigin).hostname]:[]),...contextUrlDeniedHosts]}),onChanged:async id=>chat.sourceChanged(id)});
 catalog.setContextReader((state,source)=>contextFiles.readFragments(state,source));
 const contextGraphs=new ContextGraphService({caseStore:store,catalog,questionService:questions,teamDirectory:directory,users,readContextSource:(state,source)=>contextFiles.readFragments(state,source)});
 questions.graphs=contextGraphs;
 const contextChanged=async id=>{await chat.sourceChanged(id);await briefs.refresh(id).catch(()=>{});};
 const documentConnections=new DocumentConnectionService({...documentConnectionOptions,store,catalog:{resolve:async(state,actor)=>{await authorizeAzure(state,actor);return catalog.resolve(state,actor);}},users,contextFiles,basePath,onChanged:contextChanged});
 const contextProfile=new ContextProfileService({store,catalog,users,onChanged:contextChanged});
 const contextFindings=new ContextFindingsService({store,catalog,users,graphService:contextGraphs,onChanged:contextChanged});
 const proposalReview=new ProposalReviewService({caseStore:store,catalog,documentary:services,questionService:questions,view});
 const ecosystem=new EcosystemService({caseStore:store,catalog,profile:track('ecosystem'),users,teamDirectory:directory,questionService:questions,view,onApplied:async id=>{await chat.sourceChanged(id);await briefs.refresh(id).catch(()=>{});},onFinished:async id=>{await briefs.refresh(id);await discoveryReports.autoAfterEnrichment(id,enrichConfig).catch(()=>{});}});
 // Administración del enriquecimiento automático (E2): la allowlist viene del runtime, nunca de la UI.
 const adminKeys=new Set((adminAllowlist||[]).map(String).filter(Boolean));
 const reportAccess=new ReportAccess({dataDir,users,...reportAccessOptions});
 const reportDenied=res=>{res.writeHead(403,{'content-type':'text/html; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'});return res.end(REPORT_DENIED_PAGE);};
 const enrichConfig=new EnrichConfigService({dataDir});
 const vaultIngest=new VaultIngestService({store,contextFiles,attachments,users});
 const autoEnrich=new AutoEnrichService({store,config:enrichConfig,vault:vaultIngest,ecosystem,questions,contextFiles});
 // Reporte de descubrimiento publicado por requerimiento Azure (feature 2026-12-03).
 const discoveryReports=new DiscoveryReportService({store,users,catalog,authorizeAzure,profile:track('discovery-report'),publishRoot:path.join(dataDir,'published-reports'),basePath});
 const planning=new PlanningService({store,catalog,users,teamDirectory:directory,authorizeAzure});
 const notifications=new QuestionNotificationService({policy:{approved:true,version:1,thresholds:[{id:'due-soon',offsetMs:86400000},{id:'overdue',offsetMs:0}]},...questionNotificationOptions,caseStore:store});
 const notificationReady=notifications.recover();
 // Links externos para el cliente (feature 2026-12-04, ADR-013): la única ruta de V4 sin sesión.
 const discoveryShares=new DiscoveryShares({dataDir,store,users:identities,basePath,canShare:actor=>reportAccess.canManage(actor),readReport:(caseId,reportId,actor)=>discoveryReports.readPublished({caseId,reportId},actor,{authorize:async state=>{
  // Gestores: D-02/D-03. Los demás: relación con el caso y, además, la política del reporte (TRUST 5 hallazgo 1).
  if(reportAccess.canManage(actor))return;
  await discoveryReports.authorize(state,actor);
  if(!(await reportAccess.canView(state.id,{user:actor,admin:actor.admin===true})))fail(403,'report-forbidden','No tienes acceso a este reporte.');
 }})});
 const shareLimit=rateLimiter({limit:30,windowMs:60000});
 // Tokens Azure por link público (feature 2026-12-04-v4-formulario-tokens-azure, ADR-015).
 // Precedencia (ADR-015): con al menos un token guardado, el registro sale SOLO de lo guardado + token heredado;
 // si no hay nada guardado, se usa el registro en archivo y, sin él, el token heredado. Se reconstruye al arrancar (sin red) y tras cada guardado.
 const fileAzureConnections=azureConnections,tokenLimit=rateLimiter({limit:30,windowMs:60000});
 const rebuildAzure=()=>{azureConnections=azureCredentials?.connections(users)||fileAzureConnections;};
 const azureReady=azureCredentials?azureCredentials.load().then(rebuildAzure).catch(()=>{azureConnections=fileAzureConnections;}):Promise.resolve();
 const receipt=(state,type,input,actor)=>{
  requestId(input.clientRequestId);const payloadHash=hash({type,input});
  const prev=(state.requestReceipts||[]).find(r=>r.actor===actor.id&&r.clientRequestId===input.clientRequestId);
  if(prev&&(prev.type!==type||prev.payloadHash!==payloadHash))fail(409,'request-conflict','Esta solicitud ya se usó con otro contenido.');
  return {previous:prev,payloadHash};
 };
 const mutate=async(id,type,input,actor,fn)=>store.serial(async()=>{
  const state=await get(id),r=receipt(state,type,input,actor);if(r.previous)return view(state,actor);revision(state,input);
  let next=await fn(state);
  if(next.revision===state.revision){next=structuredClone(next);next.revision++;next.updatedAt=timestamp();next.audit||=[];next.audit.push({type,actor:actor.id,at:next.updatedAt,revision:next.revision});}
  next.requestReceipts=(next.requestReceipts||[]).filter(x=>!(x.actor===actor.id&&x.clientRequestId===input.clientRequestId));
  next.requestReceipts.push({actor:actor.id,clientRequestId:input.clientRequestId,type,payloadHash:r.payloadHash,revision:next.revision});
  await store.write(next);if(type==='azure-refresh'||type==='azure-link')await chat.sourceChanged(id);return view(next,actor);
 });
 const parseBody=async req=>{
  let size=0;const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size<=1024*1024)chunks.push(chunk);}
  if(size>1024*1024)fail(413,'input-limit','La solicitud supera el límite de 1 MiB.');
  if(!(req.headers['content-type']||'').startsWith('application/json'))fail(400,'content-type','Envía contenido JSON.');
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');}catch{fail(400,'invalid-json','JSON inválido.');}
 };
 const server=http.createServer(async(req,res)=>{
  try{
   res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; frame-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
   res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');
   const url=new URL(req.url,'http://localhost');
   await azureReady;
   // Reporte de descubrimiento publicado: /dashboard/enrich/<id azure>/ tras la MISMA sesión.
   // Solo ids numéricos exactos (enrich/sfa y similares siguen en su servicio estático).
   if(/^\/dashboard\/enrich\/[0-9]{1,10}$/.test(url.pathname)){res.writeHead(301,{location:url.pathname+'/'});return res.end();}
   const published=url.pathname.match(/^\/dashboard\/enrich\/([0-9]{1,10})\/(?:index\.html)?$/);
   const caseReport=url.pathname.match(/^\/dashboard\/enrich\/cases\/([a-f0-9-]{36})\/(?:versions\/([a-f0-9-]{36})\/)?(?:index\.html)?$/i);
   if(published||caseReport){
    // ADR-014: lee la organización (tenant + dominio corporativo) o identidades V4, según la política del caso.
    let viewer;
    if(req.method!=='GET')fail(405,'method','Solo lectura.');
    if(authMode==='sso'){
     let claims;try{claims=getSession(req,{enabled:true,sessionSecret});}catch{claims=null;}
     if(!claims?.tid||!claims?.oid){res.writeHead(302,{location:'/dashboard/auth/login?returnTo='+encodeURIComponent(url.pathname)});return res.end();}
     const user=users.find(u=>u.tid===claims.tid&&u.oid===claims.oid);
     viewer={user:user?{...publicUser(user),authenticated:true}:null,claims,admin:adminKeys.has(`${claims.tid}:${claims.oid}`)||Boolean(user&&adminKeys.has(user.id))};
     if(!viewer.user&&!reportAccess.isOrg(claims))return reportDenied(res);
    }else{
     const key=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('v4_session='))?.slice(11);
     const saved=sessions.get(key);if(!saved||saved.expires<Date.now())fail(401,'authentication','Sesión requerida para ver este reporte.');viewer={user:saved,claims:null,admin:adminKeys.has(saved.id)};
    }
    let html;
    try{({html}=await discoveryReports.readPublished(caseReport?{caseId:caseReport[1],...(caseReport[2]?{reportId:caseReport[2]}:{})}:{azureId:Number(published[1])},viewer.user,{authorize:async state=>{if(!(await reportAccess.canView(state.id,viewer)))fail(403,'report-forbidden','No tienes acceso a este reporte.');}}));}
    catch(e){if(e.status===403)return reportDenied(res);throw e;}
    // La plantilla interactiva (paridad enrich/sfa) renderiza con su script inline; red y todo lo demás siguen cerrados.
    // connect-src 'self': el tablero de responsables del reporte consulta la API de V4 (feature 2026-12-04, REQ-01).
    res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
    res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'});
    return res.end(html);
   }
   // Link externo del cliente (ADR-013): sin sesión, versión congelada, sin red ni indexación.
   const shared=url.pathname.startsWith(basePath+'/compartido/')?url.pathname.slice(basePath.length+'/compartido/'.length):null;
   if(shared!==null){
    res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Robots-Tag','noindex, nofollow');
    const headers={'content-type':'text/html; charset=utf-8','cache-control':'no-store'};
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{...headers,allow:'GET, HEAD'});return res.end();}
    const forwarded=String(req.headers['x-forwarded-for']||'').split(',').map(x=>x.trim()).filter(Boolean);
    if(!shareLimit(forwarded.at(-1)||req.socket.remoteAddress||'unknown')){res.writeHead(429,{...headers,'retry-after':'60'});return res.end(SHARE_UNAVAILABLE_PAGE);}
    const resolved=await discoveryShares.resolve(shared);
    res.writeHead(resolved.status==='ok'?200:resolved.status==='gone'?410:404,headers);
    return res.end(req.method==='HEAD'?undefined:resolved.status==='ok'?resolved.html:SHARE_UNAVAILABLE_PAGE);
   }
   if(url.pathname!==basePath&&!url.pathname.startsWith(basePath+'/'))return send(res,404,{error:{code:'not-found',message:'Ruta fuera de V4.'}});
   const route=url.pathname.slice(basePath.length)||'/';
   // Attachment errors may be displayed by the same-origin PDF frame. This does
   // not admit a request: the normal session and source grants still run below.
   if(req.method==='GET'&&/^\/api\/cases\/[a-fA-F0-9-]+\/sources\/[^/]+\/items\/[1-9]\d*\/attachments\/(?:0|[1-9]\d*)$/.test(route))res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
   const origin=publicOrigin||`http://${req.headers.host}`;
   if(['POST','PUT'].includes(req.method)&&req.headers.origin!==origin)fail(403,'origin','Origen no permitido.');
   // Página pública de carga de tokens Azure (ADR-015): sin sesión, un solo uso, sin indexación.
   const tokenRoute=route.match(/^\/azure-token\/([^/]+)(\/info)?$/);
   if(tokenRoute){
    res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Cache-Control','no-store');
    const forwarded=String(req.headers['x-forwarded-for']||'').split(',').map(x=>x.trim()).filter(Boolean),ip=forwarded.at(-1)||req.socket.remoteAddress||'unknown';
    const page=async()=>{res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(Buffer.from((await readFile(path.join(root,'public/onboarding-v4/azure-token.html'))).toString().replaceAll('__V4_BASE__',basePath)));};
    const unavailable=()=>{res.writeHead(404,{'content-type':'text/html; charset=utf-8'});res.end(TOKEN_UNAVAILABLE_PAGE.replaceAll('__V4_BASE__',basePath));};
    if(!tokenLimit(ip)){res.writeHead(429,{'content-type':'text/html; charset=utf-8','retry-after':'60'});return res.end(TOKEN_UNAVAILABLE_PAGE.replaceAll('__V4_BASE__',basePath));}
    const code=tokenRoute[1],available=()=>{try{azureCredentials.live(code);return true;}catch{return false;}};
    if(req.method==='GET'&&!tokenRoute[2])return azureCredentials&&available()?page():unavailable();
    if(!azureCredentials)fail(404,'link-unavailable','Este link ya no está disponible.');
    if(req.method==='GET')return send(res,200,azureCredentials.linkInfo(code));
    if(req.method==='POST'&&!tokenRoute[2]){
     azureCredentials.live(code);const result=await azureCredentials.submit(code,await parseBody(req),{ip});
     if(result.completed)rebuildAzure();return send(res,200,result);
    }
    fail(405,'method','Método no permitido.');
   }
   if(route.startsWith('/guest/api/')){
    await questions.ready;const cookie=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('v4_guest='))?.slice(9);
    if(route==='/guest/api/session'&&req.method==='POST'){
     if(!guestLimiter.allow(req.socket.remoteAddress||'unknown'))fail(429,'rate-limited','Espera un momento antes de intentarlo de nuevo.');const input=await parseBody(req);fields(input,['token']);
     const session=await guests.exchange(input.token),seconds=Math.max(0,Math.floor((Date.parse(session.expiresAt)-Date.now())/1000));
     res.setHeader('set-cookie',`v4_guest=${session.sessionToken}; Path=${basePath}/guest; HttpOnly; SameSite=Strict; Max-Age=${seconds}${origin.startsWith('https:')?'; Secure':''}`);return send(res,200,{person:session.person,expiresAt:session.expiresAt});
    }
    if(route==='/guest/api/questions'&&req.method==='GET')return send(res,200,await guests.questions(cookie));
    const answer=route.match(/^\/guest\/api\/questions\/([a-f0-9-]+)\/([^/]+)\/responses$/i);if(answer&&req.method==='POST')return send(res,200,await guests.respond(cookie,answer[1],routeId(answer[2]),await parseBody(req)));
    fail(404,'not-found','Ruta no disponible.');
   }
   if(route==='/api/config'&&req.method==='GET')return send(res,200,{authMode,basePath,loginUrl:authMode==='sso'?loginUrl:null});
   if(route==='/api/login'&&req.method==='POST'){
    if(authMode!=='local-review')fail(403,'local-disabled','Usa el inicio de sesión corporativo.');
    const input=await parseBody(req);fields(input,['token']);
    const user=users.find(u=>typeof input.token==='string'&&typeof u.token==='string'&&input.token.length>=16&&Buffer.byteLength(u.token)===Buffer.byteLength(input.token)&&timingSafeEqual(Buffer.from(u.token),Buffer.from(input.token)));
    if(!user)fail(401,'login','Clave de revisión inválida.');
    const key=randomBytes(32).toString('hex');sessions.set(key,{...publicUser(user),authenticated:true,mode:'local-review',expires:Date.now()+4*3600000});
    res.setHeader('set-cookie',[...new Set([basePath,'/dashboard/enrich'])].map(cookiePath=>`v4_session=${key}; Path=${cookiePath}; HttpOnly; SameSite=Strict; Max-Age=14400${origin.startsWith('https:')?'; Secure':''}`));return send(res,200,{ok:true});
   }
   if(route.startsWith('/api/')){
    await questions.ready;await contextFiles.ready;await ecosystem.ready;
    let actor,key;
    if(authMode==='sso'){
     let claims;try{claims=getSession(req,{enabled:true,sessionSecret});}catch{claims=null;}
     if(!claims?.tid||!claims?.oid)fail(401,'authentication','Sesión corporativa requerida.');
     const user=users.find(u=>u.tid===claims.tid&&u.oid===claims.oid);if(!user)fail(403,'unassigned','Identidad sin asignación V4.');
     actor={...publicUser(user),...displayIdentity(user,claims),authenticated:true,mode:'sso',admin:adminKeys.has(`${claims.tid}:${claims.oid}`)||adminKeys.has(user.id)};
    }else{
     key=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('v4_session='))?.slice(11);
     const saved=sessions.get(key);if(!saved||saved.expires<Date.now()){sessions.delete(key);fail(401,'authentication','Identificación requerida.');}
     const {expires,...identity}=saved;actor={...identity,admin:adminKeys.has(identity.id)};
    }
    if(await handleDocumentConnectionRoutes({req,res,url,route,actor,service:documentConnections,send,parseBody}))return;
    if(route==='/api/guest-invitations'&&req.method==='POST'){const result=await guests.invite(actor,await parseBody(req));if(result.url)result.url=result.url.replace('/dashboard/onboarding-v4',basePath);return send(res,result.replay?200:201,result);}
    const invitationRevoke=route.match(/^\/api\/guest-invitations\/([a-f0-9-]+)\/revoke$/i);if(invitationRevoke&&req.method==='POST')return send(res,200,await guests.revoke(actor,invitationRevoke[1],await parseBody(req)));
    if(route==='/api/team-directory-status'&&req.method==='GET'){const directory=await questions.directory.load();return send(res,200,{revision:directory.revision,contentHash:teamDirectoryHash(directory)});}
    // Tokens Azure (ADR-015): solo admins V4. El código del link se muestra una sola vez.
    if(route==='/api/admin/azure-credentials'||route.startsWith('/api/admin/azure-credentials/')){
     if(!actor.admin)fail(403,'forbidden','Solo administradores de V4 gestionan los tokens de Azure.');
     if(route==='/api/admin/azure-credentials'&&req.method==='GET')return send(res,200,azureCredentials?azureCredentials.status():{enabled:false,organizations:[],links:[]});
     if(!azureCredentials)fail(503,'azure-credentials-disabled','La carga de tokens Azure no está disponible.');
     if(route==='/api/admin/azure-credentials/links'&&req.method==='POST'){const {link,code}=await azureCredentials.createLink(await parseBody(req),actor);return send(res,201,{link,url:`${origin}${basePath}/azure-token/${code}`});}
     const revoke=route.match(/^\/api\/admin\/azure-credentials\/links\/([a-f0-9-]{36})\/revoke$/i);
     if(revoke&&req.method==='POST'){await parseBody(req);return send(res,200,await azureCredentials.revokeLink(revoke[1],actor));}
     fail(404,'not-found','Ruta no disponible.');
    }
    // Accesos a reportes publicados (feature 2026-12-04-v4-accesos-reportes, ADR-014): solo admins V4 y coordinadores.
    if(route==='/api/report-access'||route.startsWith('/api/report-access/')){
     if(!reportAccess.canManage(actor))fail(403,'forbidden','Solo administradores y coordinadores gestionan accesos a reportes.');
     const published=state=>(state.discoveryReports||[]).filter(r=>r.status==='published');
     const summary=state=>{const last=published(state).at(-1);return {caseId:state.id,title:state.functional?.title||state.title||'Requerimiento',azureId:last?.azureId??null,version:last?.version??published(state).length,publishedAt:last?.finishedAt||last?.publishedAt||null,url:last?.url||null};};
     const activeShares=async id=>(await discoveryShares.list(id,actor)).shares.filter(x=>x.status==='active').length;
     if(route==='/api/report-access'&&req.method==='GET'){
      const policies=await reportAccess.policies(),reports=[];
      for(const state of await store.list()){if(!published(state).length)continue;const p=policies[state.id]||{mode:'org',actorIds:[],revision:0};reports.push({...summary(state),policy:{mode:p.mode,count:p.actorIds.length,revision:p.revision},activeShares:await activeShares(state.id)});}
      reports.sort((a,b)=>String(b.publishedAt||'').localeCompare(String(a.publishedAt||'')));
      return send(res,200,{reports});
     }
     const m=route.match(/^\/api\/report-access\/([a-f0-9-]{36})(\/shares(?:\/([a-f0-9-]{36})\/revoke)?)?$/i);
     if(!m)fail(404,'not-found','Ruta no disponible.');
     const state=await get(m[1]);if(!published(state).length)fail(404,'not-found','Este requerimiento no tiene reporte publicado.');
     if(m[2]){
      if(m[3]&&req.method==='POST')return send(res,200,await discoveryShares.revoke(state.id,m[3],actor,await parseBody(req)));
      if(!m[3]&&req.method==='GET')return send(res,200,await discoveryShares.list(state.id,actor));
      if(!m[3]&&req.method==='POST'){const created=await discoveryShares.create(state.id,actor,await parseBody(req));return send(res,created.replay?200:201,created);}
      fail(405,'method','Método no permitido.');
     }
     if(req.method==='GET')return send(res,200,{...summary(state),policy:await reportAccess.policy(state.id),people:users.map(u=>({id:u.id,name:displayIdentity(u).name})).sort((a,b)=>a.name.localeCompare(b.name,'es')),history:await reportAccess.history(state.id),shares:await discoveryShares.list(state.id,actor)});
     if(req.method==='POST')return send(res,200,{policy:await reportAccess.update(state.id,await parseBody(req),actor)});
     fail(405,'method','Método no permitido.');
    }
    // Tableros de asignación (ADR-012): lectura para toda identidad V4; acciones solo para la lista privada de asignadores.
    const boardMatch=route.match(/^\/api\/assignment-boards\/([^/]+)(\/actions)?$/);
    if(boardMatch&&!boardMatch[2]&&req.method==='GET'){if(url.search)fail(400,'query','Parámetros inválidos.');return send(res,200,await boards.view(boardMatch[1],actor));}
    if(boardMatch&&boardMatch[2]&&req.method==='POST')return send(res,200,await boards.act(boardMatch[1],await parseBody(req),actor));
    if(route==='/api/access'&&req.method==='GET')return send(res,200,{actor,identities,permissions:{canEdit:actor.roles.includes('editor'),admin:Boolean(actor.admin),canManageReports:reportAccess.canManage(actor)},mode:authMode,loginUrl:authMode==='sso'?loginUrl:null});
    // Configuración del enriquecimiento automático (E2): solo la allowlist del runtime.
    if(route==='/api/admin/enrich-config'){
     if(!actor.admin)fail(403,'forbidden','Solo el personal autorizado puede administrar esta configuración.');
     if(req.method==='GET')return send(res,200,{config:await enrichConfig.read()});
     if(req.method==='PUT')return send(res,200,{config:await enrichConfig.update(actor,await parseBody(req))});
     fail(404,'not-found','Acción no disponible.');
    }
    if(route==='/api/admin/usage'&&req.method==='GET'){
     if(!actor.admin)fail(403,'forbidden','Solo el personal autorizado puede ver los indicadores.');
     if([...url.searchParams.keys()].some(k=>!['limit','offset'].includes(k)||url.searchParams.getAll(k).length!==1))fail(400,'query','Parámetros inválidos.');
     const limit=Number(url.searchParams.get('limit')||50),offset=Number(url.searchParams.get('offset')||0);
     if(!Number.isInteger(limit)||limit<1||limit>200||!Number.isInteger(offset)||offset<0)fail(400,'query','Paginación inválida (máximo 200 por vista).');
     const [entries,cases,config]=await Promise.all([usageLedger.list(),store.list(),enrichConfig.read()]);
     return send(res,200,usageReport(entries,cases,config,{limit,offset}));
    }
    if(route==='/api/logout'&&req.method==='POST'){
     if(authMode==='sso')return send(res,200,{logoutUrl:'/dashboard/auth/logout'});
     sessions.delete(key);res.setHeader('set-cookie',[...new Set([basePath,'/dashboard/enrich'])].map(cookiePath=>`v4_session=; Path=${cookiePath}; HttpOnly; SameSite=Strict; Max-Age=0`));return send(res,200,{ok:true});
    }
    if(route==='/api/cases'&&req.method==='GET'){
     const allowed=['scope','q','state','owner','limit','offset','discovery'];if([...url.searchParams.keys()].some(k=>!allowed.includes(k)||url.searchParams.getAll(k).length!==1))fail(400,'query','Filtro inválido.');
     const discoveryOnly=url.searchParams.get('discovery')||'';if(!['','1'].includes(discoveryOnly))fail(400,'query','Filtro inválido.');const scope=url.searchParams.get('scope')||'team',stateFilter=url.searchParams.get('state')||'',owner=url.searchParams.get('owner')||'',query=url.searchParams.get('q')||'';
     const limit=Number(url.searchParams.get('limit')||20),offset=Number(url.searchParams.get('offset')||0);
     if(!['mine','team'].includes(scope)||!['','draft','in-review','returned','accepted'].includes(stateFilter)||query.length>120||!Number.isInteger(limit)||limit<1||limit>50||!Number.isInteger(offset)||offset<0)fail(400,'query','Filtro o paginación inválidos.');
     const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
     let all=await store.list();if(azureConnections){const allowed=[];for(const c of all){try{await authorizeAzure(c,actor);allowed.push(c);}catch{}}all=allowed;}
     const mine=c=>c.assignments.functionalOwnerId===actor.id||c.assignments.functionalApproverId===actor.id||c.functional.criteria.some(x=>x.reviewerId===actor.id)||c.functional.questions.some(x=>x.ownerId===actor.id);
     const matches=all.filter(c=>(scope!=='mine'||mine(c))&&(!discoveryOnly||isDiscovery(c))&&(!stateFilter||c.workflowState===stateFilter)&&(!owner||c.assignments.functionalOwnerId===owner)&&normalize([c.id,c.functional.title,c.functional.initiative,identities.find(u=>u.id===c.assignments.functionalOwnerId)?.name].join(' ')).includes(normalize(query))).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)||a.id.localeCompare(b.id));
     const summaries=matches.map(c=>{const v=caseView(c,actor,users);return {id:c.id,title:c.functional.title,initiative:c.functional.initiative,revision:c.revision,functionalVersion:c.functionalVersion,workflowState:c.workflowState,status:c.workflowState,assignments:c.assignments,ownerId:c.assignments.functionalOwnerId,ownerName:identities.find(u=>u.id===c.assignments.functionalOwnerId)?.name||'Por asignar',updatedAt:c.updatedAt,blockers:v.blockers,nextActions:v.nextActions,nextAction:v.nextActions?.[0]||'Revisar expediente',mine:mine(c),discovery:isDiscovery(c),canDelete:(c.createdBy||c.creationRequest?.actor)===actor.id};});
     return send(res,200,{items:summaries.slice(offset,offset+limit),total:summaries.length,hasMore:offset+limit<summaries.length,counts:{total:summaries.length,blocked:summaries.filter(c=>c.blockers.length).length,inReview:summaries.filter(c=>c.workflowState==='in-review').length,accepted:summaries.filter(c=>c.workflowState==='accepted').length,mine:summaries.filter(c=>c.mine).length},actor,identities,integrations:await integrationStatus()});
    }
    if(route==='/api/cases'&&req.method==='POST'){
     editor(actor);const input=await parseBody(req);fields(input,['clientRequestId','title']);requestId(input.clientRequestId);
     const result=await store.serial(async()=>{
      const records=await store.list();
      if(records.some(c=>c.requestReceipts?.some(r=>r.actor===actor.id&&r.clientRequestId===input.clientRequestId&&r.type==='import-ticket')))fail(409,'request-conflict','Solicitud utilizada para una importación.');
      const existing=records.find(c=>c.creationRequest?.actor===actor.id&&c.creationRequest.clientRequestId===input.clientRequestId);
      const payloadHash=hash({type:'create',input});if(existing){if(existing.creationRequest.payloadHash!==payloadHash)fail(409,'request-conflict','Solicitud de creación ya utilizada.');return {state:existing,replayed:true};}
      const state=createCase({id:randomUUID(),title:input.title,actor,clientRequestId:input.clientRequestId,payloadHash});await store.write(state);return {state,replayed:false};
     });return send(res,result.replayed?200:201,await view(result.state,actor));
    }
    // Guía «Tu siguiente paso» (historia 2026-12-02-onboarding-v4-guia-inicio): reglas deterministas.
    if(route==='/api/guide/state'&&req.method==='GET'){
     if([...url.searchParams.keys()].length)fail(400,'query','La guía no admite filtros.');
     const all=await store.list();
     const mine=c=>c.assignments.functionalOwnerId===actor.id||c.assignments.functionalApproverId===actor.id||c.functional.criteria.some(x=>x.reviewerId===actor.id)||c.functional.questions.some(x=>x.ownerId===actor.id);
     const allowed=[];for(const c of all){try{await authorizeAzure(c,actor);allowed.push(c);}catch{}}
     const owned=allowed.filter(mine),items=owned.flatMap(c=>caseFacts(caseView(c,actor,users),actor));
     const byId=new Map(owned.map(c=>[c.id,c])),proposalCases=new Set();
     for(const p of await chat.store.list('proposals'))if(p.actorId===actor.id&&p.status==='pending-review'&&byId.has(p.caseId)&&(p.teamAreas||p.baseFunctionalHash===functionalHash(byId.get(p.caseId))))proposalCases.add(p.caseId);
     for(const id of proposalCases){const c=byId.get(id);items.push({type:'proposal',caseId:id,caseTitle:c.functional.title||'Sin título',tab:'context',text:'Revisa la propuesta de Hermes',at:c.updatedAt||''});}
     let needsAreas=false;try{needsAreas=!areaProfile(await questions.directory.load(),actor.id).areaIds.length;}catch{/* directorio no disponible: no bloquea la guía */}
     return send(res,200,{...buildGuide({needsAreas,items}),actor:{id:actor.id,name:actor.displayName||actor.name||''},canImport:actor.roles.includes('editor'),azureAvailable:azureConnections?azureConnections.list(actor).connections.length>0:Boolean((await services.available()).azure)});
    }
    if(route==='/api/azure/connections'&&req.method==='GET'){
     editor(actor);const registry=azureConnections?azureConnections.list(actor):{registryRevision:0,legacyDefault:{connectionId:'legacy',project:azureScope.project},connections:[{id:'legacy',label:'Azure configurado',organization:'https://dev.azure.com/'+azureScope.organization,projects:[{project:azureScope.project,canRead:true,canWrite:false}]}]};
     const connections=[];for(const c of registry.connections){if(!importOrganizationAllowed(c.organization))continue;const projects=[];for(const p of c.projects){try{await authorizeAzureTarget(actor,{organization:c.organization,project:p.project});projects.push(p);}catch(e){if(e.status!==403)throw e;}}if(projects.length)connections.push({...c,projects});}
     const legacyDefault=connections.some(c=>c.id===registry.legacyDefault?.connectionId&&c.projects.some(p=>p.project===registry.legacyDefault.project))?registry.legacyDefault:null;
     return send(res,200,{...registry,connections,legacyDefault});
    }
    if(route==='/api/guide/azure/lookup'&&req.method==='POST'){
     editor(actor);const input=await parseBody(req);fields(input,['input','connectionId','project']);
     if(!guideLimiter.allow(actor.id))fail(429,'rate-limited','Demasiadas búsquedas; espera un momento e intenta de nuevo.');
     if(azureConnections&&input.connectionId&&input.project===undefined){
      const listed=(azureConnections.list(actor).connections||[]).find(c=>c.id===input.connectionId);
      if(!listed)fail(403,'azure-target-forbidden','Esa organización no está habilitada para importar.');
      const projects=[];for(const p of listed.projects){try{await authorizeAzureTarget(actor,{organization:listed.organization,project:p.project});projects.push(p.project);}catch(e){if(e.status!==403)throw e;}}
      if(!projects.length)fail(403,'azure-target-forbidden','No tienes proyectos de lectura en esa organización.');
      const link=typeof input.input==='string'&&/^https?:\/\//i.test(input.input.trim());
      if(link){
       let project;try{const parts=new URL(input.input.trim()).pathname.split('/').filter(Boolean).map(decodeURIComponent);project=projects.find(p=>p.toLowerCase()===String(parts[1]||'').toLowerCase());}catch{project=undefined;}
       if(!project)fail(422,'foreign-link','Ese link no pertenece a la organización seleccionada.');
       const target=azureConnections.resolve(actor,{connectionId:input.connectionId,project,input:input.input});
       const result=await azureSearch(actor,target,String(target.workItemId));
       const all=await store.list();const visible=[];for(const c of all){try{await authorizeAzure(c,actor);visible.push(c);}catch{}}
       const existing=id=>visible.find(c=>c.sourceSnapshots?.some(s=>sameAzureResource(s.snapshot,{...target,workItemId:id})))?.id||null;
       return send(res,200,{kind:'link',items:(result.items||[]).map(item=>({id:item.id,title:String(item.title||''),project:item.project,target:item.target,importAllowed:item.importAllowed!==false,existingCaseId:existing(item.id)}))});
      }
      const parsed=parseAzureInput(input.input,{organization:canonicalOrganization(listed.organization)?.split('/').at(-1)||'',project:projects[0]});
      if(parsed.kind==='invalid')fail(400,'invalid-input','Escribe el número del ticket, su link de Azure o al menos 2 letras del título.');
      if(parsed.kind==='foreign')fail(422,'foreign-link','Ese link no pertenece a la organización seleccionada.');
      const result=await azureConnections.searchOrganization(actor,input.connectionId,parsed.kind==='title'?parsed.query:String(parsed.id),projects);
      const all=await store.list();const visible=[];for(const c of all){try{await authorizeAzure(c,actor);visible.push(c);}catch{}}
      const existing=(id,project)=>visible.find(c=>c.sourceSnapshots?.some(s=>sameAzureResource(s.snapshot,{organization:listed.organization,project,workItemId:id})))?.id||null;
      return send(res,200,{kind:parsed.kind,items:(result.items||[]).slice(0,10).map(item=>({id:item.id,title:String(item.title||''),project:item.project,target:item.target,importAllowed:item.importAllowed!==false,existingCaseId:existing(item.id,item.project)}))});
     }
     const target=azureTarget(actor,input);
     const parsed=target.workItemId?{kind:'link',id:target.workItemId}:parseAzureInput(input.input,{organization:target.organization.split('/').at(-1),project:target.project});
     if(parsed.kind==='invalid')fail(400,'invalid-input','Escribe el número del ticket, su link de Azure o al menos 2 letras del título.');
     if(parsed.kind==='foreign')fail(422,'foreign-link','Ese link no pertenece al proyecto configurado. Revisa el número o el link.');
     if(!azureConnections&&!(await services.available()).azure)fail(503,'azure-disabled','La lectura de Azure no está disponible ahora. Puedes crear el requerimiento manualmente.');
     const result=await azureSearch(actor,target,parsed.kind==='title'?parsed.query:String(parsed.id));
     const found=(result.items||[]).filter(item=>parsed.kind==='title'||item.id===parsed.id).slice(0,10);
     const all=await store.list();
     const visible=[];for(const c of all){try{await authorizeAzure(c,actor);visible.push(c);}catch{}}
     const existing=id=>visible.find(c=>c.sourceSnapshots?.some(s=>sameAzureResource(s.snapshot,{...target,workItemId:id})))?.id||null;
     return send(res,200,{kind:parsed.kind,items:found.map(item=>({id:item.id,title:String(item.title||''),project:item.project,target:{...target,workItemId:item.id},importAllowed:item.importAllowed!==false,existingCaseId:existing(item.id)}))});
    }
    if(route==='/api/azure/search'&&req.method==='GET'){
     editor(actor);if([...url.searchParams.keys()].some(k=>!['q','connectionId','project'].includes(k)||url.searchParams.getAll(k).length!==1)||url.searchParams.getAll('q').length!==1)fail(400,'query','Busca por ID o título.');
     if(!azureConnections&&!(await services.available()).azure)fail(503,'azure-disabled','La lectura de Azure no está configurada.');
     const params=Object.fromEntries([...url.searchParams].filter(([k])=>k!=='q'));
     if(azureConnections&&params.connectionId&&params.project===undefined){
      const listed=(azureConnections.list(actor).connections||[]).find(c=>c.id===params.connectionId);
      if(!listed)fail(403,'azure-target-forbidden','Esa organización no está habilitada para importar.');
      const projects=[];for(const p of listed.projects){try{await authorizeAzureTarget(actor,{organization:listed.organization,project:p.project});projects.push(p.project);}catch(e){if(e.status!==403)throw e;}}
      if(!projects.length)fail(403,'azure-target-forbidden','No tienes proyectos de lectura en esa organización.');
      return send(res,200,await azureConnections.searchOrganization(actor,params.connectionId,url.searchParams.get('q'),projects));
     }
     const target=azureTarget(actor,params);return send(res,200,await azureSearch(actor,target,url.searchParams.get('q')));
    }
    if(route==='/api/cases/import-azure'&&req.method==='POST'){
     editor(actor);const input=await parseBody(req);fields(input,['clientRequestId','workItemId','connectionId','project']);requestId(input.clientRequestId);if(!Number.isSafeInteger(input.workItemId)||input.workItemId<=0)fail(400,'work-item','ID Azure inválido.');
     if(!azureConnections&&!(await services.available()).azure)fail(503,'azure-disabled','La lectura de Azure no está configurada.');
     const result=await store.serial(async()=>{
      const target=azureTarget(actor,input);
      const all=await store.list(),payloadHash=hash({type:'import',input,target});
      const legacyHash=input.connectionId===undefined&&input.project===undefined?hash({type:'import',input}):null;
      const receiptMatches=(state,receipt)=>receipt.payloadHash===payloadHash||legacyHash&&receipt.payloadHash===legacyHash&&state.sourceSnapshots?.some(s=>sameAzureResource(s.snapshot,target));
      const replay=all.find(c=>c.creationRequest?.actor===actor.id&&c.creationRequest.clientRequestId===input.clientRequestId);
      if(replay){if(!receiptMatches(replay,replay.creationRequest))fail(409,'request-conflict','Solicitud de importación ya utilizada.');await authorizeAzure(replay,actor);return {state:replay,isNew:false};}
      const alias=all.find(c=>c.requestReceipts?.some(r=>r.type==='import-ticket'&&r.actor===actor.id&&r.clientRequestId===input.clientRequestId));
      if(alias){const stored=alias.requestReceipts.find(r=>r.actor===actor.id&&r.clientRequestId===input.clientRequestId);if(!receiptMatches(alias,stored))fail(409,'request-conflict','Solicitud de importación ya utilizada.');await authorizeAzure(alias,actor);return {state:alias,isNew:false};}
      const snapshot=await azureRead(actor,target);const existing=all.find(c=>c.sourceSnapshots?.some(s=>sameAzureResource(s.snapshot,target)));if(existing){await authorizeAzure(existing,actor);existing.revision++;existing.updatedAt=timestamp();existing.requestReceipts.push({actor:actor.id,clientRequestId:input.clientRequestId,type:'import-ticket',payloadHash,revision:existing.revision});existing.audit.push({type:'source.link-existing',actor:actor.id,at:existing.updatedAt,revision:existing.revision});await store.write(existing);return {state:existing,isNew:false};}
      let created=createCase({id:randomUUID(),title:String(snapshot.root.fields?.['System.Title']||'Requerimiento Azure'),actor,clientRequestId:input.clientRequestId,payloadHash});
      const imported=importSnapshot(created,snapshot,actor,azureConnections?target:undefined);created=applyAction(created,{type:'source-import',expectedRevision:created.revision,clientRequestId:randomUUID(),...imported,initial:true},actor,users);await authorizeAzure(created,actor);await store.write(created);return {state:created,isNew:true};
     });
     // E2: el primer paso tras importar es el enriquecimiento inicial; nunca bloquea la respuesta
     // ni se repite en retomas (source.link-existing) o replays.
     if(result.isNew){await briefs.refresh(result.state.id).catch(()=>{});void autoEnrich.trigger(result.state.id,actor).catch(()=>{});}
     return send(res,200,await view(result.state,actor));
    }
    const matched=route.match(/^\/api\/cases\/([a-fA-F0-9-]+)(.*)$/);
    if(matched){
     const [,id,tail]=matched;
     if(azureConnections){const state=await store.read(id);if(state)await authorizeAzure(state,actor);}
     // Requerimiento eliminado (borrado lógico): 410 en el detalle y en todas sus subrutas.
     if(!(await store.read(id))&&await store.isDeleted(id))fail(410,'case-deleted','Este requerimiento fue eliminado.');
     if(tail==='/delete'&&req.method==='POST'){
      const input=await parseBody(req);fields(input,['expectedRevision','clientRequestId','confirmTitle']);requestId(input.clientRequestId);
      const result=await store.serial(async()=>{
       const state=await store.read(id);if(!state)fail(404,'not-found','Requerimiento no encontrado.');
       if((state.createdBy||state.creationRequest?.actor)!==actor.id)fail(403,'forbidden','Solo quien creó el requerimiento puede eliminarlo.');
       if(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision!==state.revision)fail(409,'stale-revision','El requerimiento cambió; recarga antes de eliminar.',state.revision);
       if(typeof input.confirmTitle!=='string'||input.confirmTitle!==state.functional.title)fail(400,'confirm','Confirma el título del requerimiento a eliminar.');
       const at=new Date().toISOString();
       const next={...state,revision:state.revision+1,updatedAt:at,deletedAt:at,deletedBy:actor.id,audit:[...(state.audit||[]),{type:'case.delete',actor:actor.id,at,revision:state.revision+1,clientRequestId:input.clientRequestId}]};
       await store.remove(next);return {deleted:true,id};
      });
      return send(res,200,result);
     }
     if(tail==='/ecosystem/checkpoints'&&req.method==='POST'){
      const input=await parseBody(req);const next=await store.serial(async()=>{const state=await get(id);await catalog.resolve(state,actor);const next=applyCheckpointAction(state,input,actor,users);if(next.revision!==state.revision)await store.write(next);return next;});return send(res,200,await view(next,actor));
     }
     // Planeación y versiones publicadas: autorización de caso y destino en los servicios.
     if(tail==='/planning'&&req.method==='GET')return send(res,200,await planning.view(id,actor));
     if(tail==='/planning'&&req.method==='POST')return send(res,200,await planning.act(id,actor,await parseBody(req)));
     if(tail==='/delivery/azure-drafts'&&req.method==='POST'){const result=await planning.createAzureDraft(id,actor,await parseBody(req));return send(res,result.replay?200:201,result);}
     const deliveryMatch=tail.match(/^\/delivery\/azure-drafts\/([a-f0-9-]+)(\/confirm)?$/i);
     if(deliveryMatch){if(req.method==='GET'&&!deliveryMatch[2])return send(res,200,await planning.azureDraft(id,deliveryMatch[1],actor));if(req.method==='POST'&&deliveryMatch[2]){await authorizeAzure(await get(id),actor);editor(actor);fail(503,'azure-write-disabled','La publicación en Azure requiere configurar los tipos, campos y permisos del destino.');}}
     if(tail==='/discovery-reports'&&req.method==='GET')return send(res,200,await discoveryReports.list(id,actor));
     const reportMatch=tail.match(/^\/discovery-reports\/([a-f0-9-]+)$/i);if(reportMatch&&req.method==='GET')return send(res,200,await discoveryReports.get(id,reportMatch[1],actor));
     // Reporte de descubrimiento: generar (editor) y consultar progreso (toda identidad con acceso).
     if(tail==='/discovery-report'){
      const state=await get(id);
      if(req.method==='GET'){await authorizeAzure(state,actor);return send(res,200,{report:discoveryReports.latest(state)});}
      if(req.method==='POST'){const result=await discoveryReports.generate(id,actor,await parseBody(req));return send(res,result.replay?200:202,result);}
      fail(404,'not-found','Acción no disponible.');
     }
     // Progreso del análisis al importar (feature 2026-12-04, REQ-02): solo estado guardado.
     if(tail==='/analysis-progress'&&req.method==='GET'){const state=await get(id);if(azureConnections)await authorizeAzure(state,actor);return send(res,200,{progress:analysisProgress(state,await enrichConfig.read())});}
     // Links externos para el cliente (REQ-03, ADR-013).
     if(tail==='/discovery-shares'){
      {const state=await get(id);if(azureConnections)await authorizeAzure(state,actor);}
      if(req.method==='GET')return send(res,200,await discoveryShares.list(id,actor));
      if(req.method==='POST'){const created=await discoveryShares.create(id,actor,await parseBody(req));return send(res,created.replay?200:201,created);}
      fail(404,'not-found','Acción no disponible.');
     }
     const revokeShare=tail.match(/^\/discovery-shares\/([^/]+)\/revoke$/);
     if(revokeShare&&req.method==='POST'){{const state=await get(id);if(azureConnections)await authorizeAzure(state,actor);}return send(res,200,await discoveryShares.revoke(id,revokeShare[1],actor,await parseBody(req)));}
     if(tail==='/ecosystem/artifacts'&&req.method==='GET'){const state=await get(id);await catalog.resolve(state,actor);const current=await view(state,actor);return send(res,200,ecosystemArtifacts(state,current));}
     // E6: proyección HTML autocontenida del expediente (patrón SFA build.py/template.html).
     if(tail==='/ecosystem/artifacts/html'&&req.method==='GET'){
      const state=await get(id);await catalog.resolve(state,actor);const current=await view(state,actor);
      const artifact=ecosystemArtifacts(state,current);
      const html=artifactHtml({markdown:artifact.markdown,title:`Historia enriquecida — ${state.functional.title||'Sin título'}`,subtitle:`Expediente ${state.id} · versión funcional ${state.functionalVersion}`});
      res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
      res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-disposition':`inline; filename="${artifact.filename.replace(/\.md$/,'.html')}"`,'cache-control':'private, no-store','x-content-type-options':'nosniff'});
      return res.end(html);
     }
     if(await handleEcosystemRoutes({req,res,url,id,tail,actor,service:ecosystem,send,parseBody,projectView:async(state,actor)=>{await catalog.resolve(state,actor);const current=await view(state,actor);return {...current.ecosystem,stageProgress:current.stageProgress};}}))return;

     if(tail==='/context/analyze'&&req.method==='POST'){const result=await contextGraphs.analyze(id,actor,await parseBody(req));return send(res,result.status||202,result);}
     const graphMatch=tail.match(/^\/context\/graphs\/([a-fA-F0-9-]+)$/),contextJobMatch=tail.match(/^\/context\/jobs\/([a-fA-F0-9-]+)$/);
     if(graphMatch&&req.method==='GET'){if([...url.searchParams.keys()].some(k=>!['sourceId','cursor'].includes(k)||url.searchParams.getAll(k).length!==1))fail(400,'query','Filtro de grafo inválido.');return send(res,200,await contextGraphs.get(id,graphMatch[1],actor,{sourceId:url.searchParams.get('sourceId')||undefined,cursor:url.searchParams.get('cursor')||undefined}));}
     if(contextJobMatch&&req.method==='GET'){if(url.search)fail(400,'query','Parámetros inválidos.');let result;try{result=await contextFiles.job(id,actor,contextJobMatch[1]);}catch(e){if(e.status!==404)throw e;try{result=await contextGraphs.job(id,contextJobMatch[1],actor);}catch(e){if(e.status!==404)throw e;result=await questions.documents.job(id,actor,contextJobMatch[1]);}}return send(res,200,result);}
     if(await handleContextRoutes({req,res,url,id,tail,actor,service:contextFiles,profileService:contextProfile,findingsService:contextFindings,send,parseBody}))return;
     if(tail.startsWith('/chat')){
      const match=tail.match(/^\/chat(?:\/sessions(?:\/([a-f0-9-]+)(?:\/(messages|runs|proposals)(?:\/([a-f0-9-]+)(?:\/(events|cancel|apply))?)?)?)?)?$/i);
      if(tail==='/chat/capabilities'&&req.method==='GET')return send(res,200,await chat.capabilities(id,actor));
      if(!match)fail(404,'not-found','Ruta de conversación no encontrada.');
      const [,sessionId,kind,resourceId,action]=match;
      if(!sessionId&&tail==='/chat/sessions'){
       if(req.method==='GET')return send(res,200,await chat.sessions(id,actor));
       if(req.method==='POST'){const result=await chat.createSession(id,actor,await parseBody(req));return send(res,result.replay?200:201,result);}
      }
      if(sessionId&&kind==='messages'&&!resourceId){
       if(req.method==='GET')return send(res,200,await chat.messages(id,actor,sessionId,{after:url.searchParams.get('after')||undefined,limit:Number(url.searchParams.get('limit')||200)}));
       if(req.method==='POST'){const result=await chat.send(id,actor,sessionId,await parseBody(req));return send(res,result.replay?200:202,result);}
      }
      if(sessionId&&kind==='runs'&&resourceId){
       if(!action&&req.method==='GET')return send(res,200,await chat.run(id,actor,sessionId,resourceId));
       if(action==='cancel'&&req.method==='POST')return send(res,200,await chat.cancel(id,actor,sessionId,resourceId,await parseBody(req)));
       if(action==='events'&&req.method==='GET'){
        let snapshot=await chat.run(id,actor,sessionId,resourceId),cursor=Number(req.headers['last-event-id']||0),closed=false,polling=false;
        if(!Number.isSafeInteger(cursor)||cursor<0)fail(400,'invalid-input','Cursor de eventos inválido.');
        res.writeHead(200,{'content-type':'text/event-stream; charset=utf-8','cache-control':'no-store','connection':'keep-alive','x-accel-buffering':'no'});
        const emit=()=>{if(snapshot.events.length&&cursor<snapshot.events[0].id-1){res.write(`event: snapshot\ndata: ${JSON.stringify({run:snapshot.run})}\n\n`);cursor=snapshot.events[0].id-1;}for(const event of snapshot.events.filter(e=>e.id>cursor)){res.write(`id: ${event.id}\nevent: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);cursor=event.id;}if(['completed','failed','cancelled','obsolete','interrupted'].includes(snapshot.run.status)){closed=true;res.end();}};
        emit();if(closed)return;
        const interval=setInterval(async()=>{if(closed||polling)return;polling=true;try{snapshot=await chat.run(id,actor,sessionId,resourceId);emit();}catch{closed=true;res.end();}finally{polling=false;if(closed)clearInterval(interval);}},500);interval.unref?.();res.on('close',()=>{closed=true;clearInterval(interval);});return;
       }
      }
      if(sessionId&&kind==='proposals'&&resourceId){
       if(!action&&req.method==='GET')return send(res,200,await chat.proposal(id,actor,sessionId,resourceId));
       if(action==='apply'&&req.method==='POST'){const result=await chat.apply(id,actor,sessionId,resourceId,await parseBody(req));await questions.schedule(id,actor,'enrichment-applied');await briefs.refresh(id).catch(()=>{});return send(res,200,{...result,view:await view(await get(id),actor)});}
      }
      fail(404,'not-found','Acción de conversación no disponible.');
     }
     const attachmentMatch=tail.match(/^\/sources\/([^/]+)\/items\/([1-9]\d*)\/attachments\/(0|[1-9]\d*)$/);
     if(attachmentMatch&&req.method==='GET'){
      if([...url.searchParams.keys()].some(key=>key!=='mode')||url.searchParams.getAll('mode').length!==1||!['preview','download'].includes(url.searchParams.get('mode')))fail(400,'attachment-input','Elige vista previa o descarga sin parámetros adicionales.');
      const controller=new AbortController(),cancel=()=>controller.abort();req.once('aborted',cancel);res.once('close',cancel);
      try{
       const result=await attachments.read(await get(id),actor,{sourceId:routeId(attachmentMatch[1]),workItemId:Number(attachmentMatch[2]),attachmentIndex:Number(attachmentMatch[3]),mode:url.searchParams.get('mode')},{signal:controller.signal});
       if(res.destroyed)return;
       res.setHeader('Content-Security-Policy',result.contentType==='application/pdf'?"default-src 'none'; script-src 'none'; object-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'":"default-src 'none'; sandbox; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
       res.writeHead(200,{'content-type':result.contentType,'content-disposition':result.disposition,'content-length':result.body.length,'cache-control':'private, no-store','x-content-type-options':'nosniff'});return res.end(result.body);
      }finally{req.off('aborted',cancel);res.off('close',cancel);}
     }
     if(!tail&&req.method==='GET')return send(res,200,await view(await get(id),actor));
     if(tail==='/functional-export'&&req.method==='GET'){
      const format=url.searchParams.get('format')||'markdown';if([...url.searchParams.keys()].some(k=>k!=='format')||!['json','markdown'].includes(format))fail(400,'format','Formato inválido.');const state=await get(id);
      res.setHeader('Content-Disposition',`attachment; filename="functional-${id}.${format==='markdown'?'md':'json'}"`);
      if(format==='json')return send(res,200,{schema:'mobilityapps.onboarding.v4.functional',id:state.id,state:state.workflowState,functionalVersion:state.functionalVersion,functional:state.functional,functionalHash:functionalHash(state),sectionDeclarations:state.sectionDeclarations,criteriaReviews:state.criterionReviews,sourceReferences:state.sourceSnapshots.map(s=>({id:s.id,sourceHash:s.sourceHash})),decisions:state.functionalDecisions});
      res.writeHead(200,{'content-type':'text/markdown; charset=utf-8','cache-control':'no-store'});return res.end(markdown(state));
     }
     const packageMatch=tail.match(/^\/handoffs\/([a-fA-F0-9-]+)$/);
     if(packageMatch&&req.method==='GET'){const state=await get(id),bundle=state.handoffs.find(h=>h.id===packageMatch[1]);if(!bundle)fail(404,'not-found','Entrega no encontrada.');res.setHeader('Content-Disposition',`attachment; filename="handoff-${bundle.id}.json"`);return send(res,200,bundle);}
     if(tail==='/ai/preview'&&req.method==='GET'){
      editor(actor);if([...url.searchParams.keys()].some(k=>!['purpose','includeSummary','contextSelectionRevision','allowPartial'].includes(k)||url.searchParams.getAll(k).length!==1))fail(400,'query','Parámetros inválidos.');for(const key of ['includeSummary','allowPartial'])if(url.searchParams.has(key)&&!['true','false'].includes(url.searchParams.get(key)))fail(400,'query','Parámetros inválidos.');const selectedRevision=url.searchParams.has('contextSelectionRevision')?Number(url.searchParams.get('contextSelectionRevision')):undefined;if(selectedRevision!==undefined&&(!Number.isSafeInteger(selectedRevision)||selectedRevision<0))fail(400,'query','Revisión de contexto inválida.');const state=await get(id);return send(res,200,await services.preview(state,{purpose:url.searchParams.get('purpose')||'enrich',includeSummary:url.searchParams.get('includeSummary')==='true',contextSelectionRevision:selectedRevision,allowPartial:url.searchParams.get('allowPartial')==='true'},actor));
     }
     const notificationMatch=tail.match(/^\/questions\/([^/]+)\/notifications$/);if(notificationMatch&&req.method==='GET'){const state=await get(id);await authorizeAzure(state,actor);return send(res,200,notifications.project(state,routeId(notificationMatch[1])));}
     if(req.method!=='POST')fail(404,'not-found','Acción no disponible.');
     const input=await parseBody(req);const common=['expectedRevision','clientRequestId'];
     if(tail==='/questions/document-responses')return send(res,202,await questions.documents.start(id,actor,input));
     const responseReview=tail.match(/^\/questions\/([^/]+)\/response-proposals\/([a-f0-9-]+)\/review$/i);if(responseReview)return send(res,200,await questions.documents.review(id,actor,routeId(responseReview[1]),responseReview[2],input));
     if(tail==='/ai/review-points/adopt'){const adopted=await proposalReview.adopt(id,actor,input);await briefs.refresh(id).catch(()=>{});return send(res,200,adopted);}
     if(tail==='/diagnosis'){fields(input,common);const result=await questions.runDiagnostic(id,actor,input);return send(res,202,{...result,view:await view(await get(id),actor)});}
     const diagnosisAdopt=tail.match(/^\/diagnoses\/([a-f0-9-]+)\/adopt$/i),questionAction=tail.match(/^\/questions\/([^/]+)\/(assign|claim|draft|confirm|coordination)$/);
     if(diagnosisAdopt){fields(input,[...common,'selection']);return send(res,200,await questions.act(id,actor,'adopt',input,{diagnosisId:diagnosisAdopt[1]}));}
     if(questionAction){const type=questionAction[2];fields(input,[...common,...(type==='coordination'?['dueAt','timeZone','invitedPersonIds']:type==='assign'?['areaId','ownerId']:['draft','confirm'].includes(type)?['answer','rationale']:[])]);const acted=await questions.act(id,actor,type,input,{questionId:routeId(questionAction[1])});if(type==='confirm')await briefs.refresh(id).catch(()=>{});await notifications.evaluate(id);return send(res,200,acted);}
     const actions={
      '/functional':['functional',['functional','sectionDeclarations']],
      '/assignments':['assignments',['functionalOwnerId','functionalApproverId','criterionReviewers']],
      '/submit-review':['submit-review',[]],
      '/functional-decision':['functional-decision',['functionalVersion','functionalHash','decision','reason']],
      '/comments':['comment',['targetType','targetId','subjectHash','text','parentId']],
      '/handoffs':['handoff',['functionalVersion','functionalHash']]
     };
     let mapping=actions[tail],extra={};
     const criterion=tail.match(/^\/criteria\/([^/]+)\/review$/),answer=tail.match(/^\/questions\/([^/]+)\/answer$/),resolve=tail.match(/^\/comments\/([^/]+)\/resolve$/);
     if(criterion){mapping=['criterion-review',['criterionVersion','subjectHash','decision','reason']];extra={criterionId:routeId(criterion[1])};}
     if(answer){mapping=['answer',['answer','rationale']];extra={questionId:routeId(answer[1])};}
     if(resolve){mapping=['resolve-comment',['resolution']];extra={commentId:routeId(resolve[1])};}
     if(mapping){fields(input,[...common,...mapping[1]]);return send(res,200,await mutate(id,mapping[0]+(Object.values(extra)[0]?':'+Object.values(extra)[0]:''),input,actor,async state=>{
      if(profile&&mapping[0]==='functional'&&input.functional?.questions!==undefined){
       const proposed=input.functional.questions,editable=rows=>Array.isArray(rows)?rows.map(q=>q&&typeof q==='object'?{id:q.id,text:q.text,ownerId:q.ownerId,blocking:q.blocking,answer:q.answer??'',rationale:q.rationale??''}:q):rows;
       const eligible=await questions.eligible(state);
       if(hash(editable(proposed))!==hash(editable(state.functional.questions))&&!eligible.includes(actor.id))fail(403,'forbidden','Necesitas acceso previo al requerimiento para modificar sus preguntas.');
       for(const q of Array.isArray(proposed)?proposed:[]){const previous=state.functional.questions.find(old=>old.id===q?.id);if(q?.ownerId&&q.ownerId!==previous?.ownerId&&!eligible.includes(q.ownerId))fail(403,'forbidden','El responsable necesita acceso previo al requerimiento.');}
      }
      return applyAction(state,{...input,...extra,type:mapping[0]},actor,users);
     }));}
     if(tail==='/azure-refresh'){
      editor(actor);fields(input,common);if(!azureConnections&&!(await services.available()).azure)fail(503,'azure-disabled','La lectura Azure no está configurada.');
      const refreshed=await mutate(id,'azure-refresh',input,actor,async state=>{const source=state.sourceSnapshots.findLast(s=>s.kind==='azure'||s.snapshot?.root);if(!source)fail(409,'source-missing','Este expediente no tiene ticket Azure vinculado.');const target=azureConnections?azureConnections.forSource(actor,source):azureTarget(actor,{workItemId:source.snapshot.root.id});const snapshot=await azureRead(actor,target);const imported=importSnapshot(state,snapshot,actor,azureConnections?target:undefined);return applyAction(state,{...input,type:'source-import',sourceSnapshot:imported.sourceSnapshot,initial:false},actor,users);});
      // E2/E4: el refresh vuelve a revisar adjuntos, re-analiza sin duplicar y regenera el brief.
      void autoEnrich.onRefresh(id,actor).catch(()=>{});
      await briefs.refresh(id).catch(()=>{});
      return send(res,200,refreshed);
     }
     // Historia 2026-12-02-onboarding-v4-descubrimiento-antes-de-azure · CP2 REQ-003 · ADR-010.
     if(tail==='/azure-link'){
      editor(actor);fields(input,[...common,'workItemId','connectionId','project']);if(!Number.isSafeInteger(input.workItemId)||input.workItemId<=0)fail(400,'work-item','ID Azure inválido.');
      if(!azureConnections&&!(await services.available()).azure)fail(503,'azure-disabled','No se puede leer Azure ahora; intenta más tarde.');
      return send(res,200,await mutate(id,'azure-link',input,actor,async state=>{
       const target=azureTarget(actor,input);await authorizeAzure(state,actor);
       const blocked=discoveryLinkBlocker(state,users);if(blocked)fail(409,blocked.code,blocked.message);
       const azureError=e=>{
        if(e.status===403)fail(400,'work-item-not-allowed','La política de importación del servidor no permite ese ticket.');
        if(e.status===503)fail(503,'azure-disabled','No se puede leer Azure ahora; intenta más tarde.');
        if([400,404].includes(e.status))fail(400,'work-item-not-found','No se encontró ese ticket en el proyecto configurado.');throw e;};
       // Azure search is scoped to the configured project: a foreign ticket is simply not found there.
       let found;try{found=(await azureSearch(actor,target,String(input.workItemId))).items?.find(item=>item.id===input.workItemId);}catch(e){azureError(e);}
       if(!found)fail(400,'work-item-not-found','No se encontró ese ticket en el proyecto configurado.');
       if(found.project.toLowerCase()!==target.project.toLowerCase())fail(400,'work-item-foreign','El ticket no pertenece al proyecto configurado.');
       let snapshot;try{snapshot=await azureRead(actor,target);}catch(e){azureError(e);}
       if(snapshot.root?.fields?.['System.TeamProject']!==snapshot.project)fail(400,'work-item-foreign','El ticket no pertenece al proyecto configurado.');
       const other=(await store.list()).find(c=>c.id!==state.id&&c.sourceSnapshots?.some(x=>sameAzureResource(x.snapshot,target)));
       if(other)await authorizeAzure(other,actor);
       if(other)throw Object.assign(new Error(`Ese ticket ya está en «${other.functional.title}».`),{status:409,code:'ticket-linked-elsewhere',details:{caseId:other.id,title:other.functional.title}});
       const imported=importSnapshot(state,snapshot,actor,azureConnections?target:undefined);
       const next=applyAction(state,{expectedRevision:input.expectedRevision,clientRequestId:input.clientRequestId,workItemId:input.workItemId,type:'source-link-discovery',sourceSnapshot:imported.sourceSnapshot},actor,users);await authorizeAzure(next,actor);return next;
      }));
     }
     if(tail==='/ai/seed'){
      editor(actor);fields(input,[...common,'text']);if(typeof input.text!=='string'||input.text.length>4000||sensitive(input.text))fail(400,'seed','Instrucción inválida o sensible.');
      return send(res,200,await mutate(id,'ai.seed',input,actor,state=>{const next=structuredClone(state);next.seedVersions||=[];next.seedVersions.push({text:input.text,version:state.revision+1,hash:hash(input.text),sourceHash:state.sourceSnapshots.at(-1)?.sourceHash,actor:actor.id,at:timestamp()});return next;}));
     }
     if(tail==='/ai/review-summary'||tail==='/ai/adopt'){
      editor(actor);fields(input,[...common,'proposalId','outputHash',...(tail.endsWith('/adopt')?['selection']:[])]);
      const type=tail.endsWith('/adopt')?'ai.adopt':'ai.review-summary';
      const result=await mutate(id,type,input,actor,async state=>{
       const proposal=state.proposals?.find(p=>p.id===input.proposalId);if(!proposal||proposal.outputHash!==input.outputHash)fail(409,'proposal','La propuesta cambió o no existe.');await (services.assertCurrent?services.assertCurrent(state,proposal,actor):assertProposalCurrent(state,proposal));
       if(type==='ai.review-summary'){
        if(proposal.purpose!=='summary')fail(400,'purpose','Selecciona una propuesta de resumen.');const next=structuredClone(state);next.summaryReviews||=[];next.summaryReviews.push({proposalId:proposal.id,version:proposal.version||proposal.revision,outputHash:proposal.outputHash,sourceHash:proposal.sourceHash,contextDependencyHash:proposal.contextDependencyHash,actor:actor.id,at:timestamp(),revision:state.revision+1});return next;
       }
       const dto=services.adoption?await services.adoption(state,proposal,input.selection,actor):adoption(state,proposal,input.selection,actor);const next=applyAction(state,{expectedRevision:input.expectedRevision,clientRequestId:input.clientRequestId,type:'functional',functional:dto,sectionDeclarations:state.sectionDeclarations},actor,users);return services.attachReceipt?services.attachReceipt(next,proposal,input.selection,input,actor):next;
      });if(type==='ai.adopt'){await questions.schedule(id,actor,'enrichment-applied');await briefs.refresh(id).catch(()=>{});}return send(res,200,type==='ai.adopt'?await view(await get(id),actor):result);
     }
     if(tail==='/ai/generate'){
      editor(actor);fields(input,['expectedRevision','executionId','purpose','includeSummary','contextSelectionRevision','allowPartial']);requestId(input.executionId);
      if(!['summary','enrich'].includes(input.purpose)||typeof input.includeSummary!=='boolean'||input.allowPartial!==undefined&&typeof input.allowPartial!=='boolean'||input.contextSelectionRevision!==undefined&&(!Number.isSafeInteger(input.contextSelectionRevision)||input.contextSelectionRevision<0))fail(400,'purpose','Propósito IA inválido.');
      let launch;const admitted=await store.serial(async()=>{
       const state=await get(id);const previous=state.aiExecutions?.find(j=>j.executionId===input.executionId);
       if(previous){if(previous.actor!==actor.id||previous.requestHash!==hash(input))fail(409,'execution-conflict','Ejecución ya utilizada con otro contenido.');return running.has(input.executionId)||previous.status!=='in-progress'?previous:{...previous,status:'interrupted',code:'interrupted-no-retry'};}
       if((await store.list()).some(c=>c.id!==id&&c.aiExecutions?.some(j=>j.executionId===input.executionId)))fail(409,'execution-conflict','La ejecución pertenece a otro expediente.');
       revision(state,input);if(!(await services.available()).ai)fail(503,'ai-disabled','La asistencia IA no está configurada.');
       assertContextReady(state,input);await services.preview(state,input,actor);
       if(running.size)fail(429,'busy','Hay otra generación en curso.');if((state.aiExecutions?.length||0)>=100)fail(409,'execution-limit','El expediente alcanzó el límite de generaciones.');
       const snapshot=structuredClone(state);const binding=jobBinding(state);const entry={executionId:input.executionId,caseId:id,actor:actor.id,purpose:input.purpose,requestHash:hash(input),status:'in-progress',at:timestamp(),sourceHash:state.sourceSnapshots.at(-1)?.sourceHash,reserveRevision:state.revision+1};
       state.aiExecutions||=[];state.aiExecutions.push(entry);state.revision++;state.updatedAt=timestamp();state.audit.push({type:'ai.started',actor:actor.id,at:state.updatedAt,revision:state.revision});await store.write(state);running.set(input.executionId,id);
       launch=async()=>{
        let proposal,error;try{
         let generationState=snapshot,generationInput=input;
         if(input.purpose==='enrich'&&profile){
          await questions.ensureCurrent(id,actor,'before-enrich',{allowPartial:input.allowPartial===true});
          generationState=await store.serial(async()=>{const current=await get(id);if(jobBinding(current)!==binding)fail(409,'stale-context','El contexto cambió durante el diagnóstico.');entry.reserveRevision=current.revision;current.aiExecutions.find(j=>j.executionId===input.executionId).reserveRevision=current.revision;await store.write(current);return structuredClone(current);});
          generationInput={...input,expectedRevision:generationState.revision};
         }
         if(!profile){const {contextSelectionRevision,allowPartial,...legacyInput}=generationInput;generationInput=legacyInput;}
         proposal=await services.generate(generationState,actor,generationInput);
        }catch(e){error=e;}
        await store.serial(async()=>{
         const current=await get(id),record=current.aiExecutions.find(j=>j.executionId===input.executionId);
         if(error){record.status='failed';record.code=['timeout','invalid-output','not-configured','input-limit','context-limit','context-not-ready','context-selection-stale','profile-unavailable','stale-context','diagnosis-stale'].includes(error.code)?error.code:'generation-failed';}
         else if((!profile&&current.revision!==entry.reserveRevision)||jobBinding(current)!==binding){record.status='obsolete';record.code='stale-context';}
         else{await (services.assertCurrent?services.assertCurrent(current,proposal,actor):assertProposalCurrent(current,proposal));current.proposals||=[];current.proposals.push({...proposal,id:input.executionId,version:current.revision+1});if(proposal.schema==='onboarding.v4.profile-documentary.v2'){const graph=await contextGraphs.build(current,actor,current.contextAnalyses?.at(-1),{proposal});current.contextGraphs=[...(current.contextGraphs||[]),graph].slice(-20);record.graphId=graph.id;}record.status='completed';record.proposalId=input.executionId;}
         record.finishedAt=timestamp();current.revision++;current.updatedAt=timestamp();current.audit.push({type:'ai.finished',actor:actor.id,at:current.updatedAt,revision:current.revision});await store.write(current);
        });
       };return entry;
      });
      if(launch)void launch().catch(async()=>{try{await store.serial(async()=>{const current=await get(id),job=current.aiExecutions.find(j=>j.executionId===input.executionId);job.status='failed';job.code='generation-failed';current.revision++;await store.write(current);});}catch{/* Durable in-progress is displayed interrupted after restart. */}}).finally(()=>running.delete(input.executionId));
      return send(res,admitted.status==='in-progress'?202:200,{execution:admitted});
     }
     fail(404,'not-found','Acción no disponible.');
    }
    fail(404,'not-found','Ruta no disponible.');
   }
   if(!['GET','HEAD'].includes(req.method))fail(404,'not-found','Ruta no disponible.');
   const asset={'/':'index.html','/index.html':'index.html','/admin':'admin.html','/admin.html':'admin.html','/admin.js':'admin.js','/accesos-reportes':'report-access.html','/report-access.js':'report-access.js','/report-access.css':'report-access.css','/azure-token.js':'azure-token.js','/azure-token.css':'azure-token.css','/admin-azure.js':'admin-azure.js','/app.js':'app.js','/guest/':'guest/index.html','/guest/index.html':'guest/index.html','/guest/app.js':'guest/app.js','/guest/styles.css':'guest/styles.css','/azure-target-ui.js':'azure-target-ui.js','/my-areas.js':'my-areas.js','/enrich-handoff.js':'enrich-handoff.js','/enrich-handoff.css':'enrich-handoff.css','/guide.js':'guide.js','/context.js':'context.js','/ecosystem-ui.js':'ecosystem-ui.js','/ecosystem-ui.css':'ecosystem-ui.css','/attachment-viewer.js':'attachment-viewer.js','/attachment-viewer.css':'attachment-viewer.css','/styles.css':'styles.css','/chat.js':'chat.js','/chat.css':'chat.css','/question-workspace.js':'question-workspace.js','/question-workspace.css':'question-workspace.css','/context-ui-utils.js':'context-ui-utils.js','/context-files-ui.js':'context-files-ui.js','/context-graph-ui.js':'context-graph-ui.js','/proposal-review-ui.js':'proposal-review-ui.js','/context-workspace.css':'context-workspace.css','/discovery.js':'discovery.js','/analysis-panel.js':'analysis-panel.js','/report.js':'report.js','/planning-ui.js':'planning-ui.js','/planning.css':'planning.css','/context-profile-ui.js':'context-profile-ui.js','/document-connection-ui.js':'document-connection-ui.js','/report-print.css':'report-print.css'}[route];if(!asset)fail(404,'not-found','Archivo no disponible.');
   let data=await readFile(path.join(root,'public/onboarding-v4',asset));
   if(asset.endsWith('.html'))data=Buffer.from(data.toString().replaceAll('__V4_BASE__',basePath));
   res.writeHead(200,{'content-type':asset.endsWith('.js')?'text/javascript; charset=utf-8':asset.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8','cache-control':'no-store'});res.end(req.method==='HEAD'?undefined:data);
  }catch(e){const status=Number.isInteger(e.status)?e.status:500;send(res,status,{error:{code:e.code||'server-error',message:e.status?e.message:'No se pudo completar la operación. El expediente se conserva.'},...(e.currentRevision!==undefined?{currentRevision:e.currentRevision}:{}),...(e.code==='context-not-ready'&&Array.isArray(e.sources)?{details:{sources:e.sources}}:{}),...(e.code==='ticket-linked-elsewhere'&&e.details?{details:e.details}:{}),...(status===401&&authMode==='sso'&&!String(req.url).startsWith(basePath+'/guest/')?{loginUrl}:{})});}
 });
 server.requestTimeout=70000;server.headersTimeout=15000;
 server.documentConnections=documentConnections;server.guests=guests;server.discoveryReports=discoveryReports;server.planning=planning;server.notifications=notifications;server.runQuestionNotifications=async()=>{await notificationReady;for(const c of await store.list()){await notifications.evaluate(c.id);await notifications.dispatch(c.id);}};
 server.chat=chat;server.questions=questions;server.contextFiles=contextFiles;server.contextGraphs=contextGraphs;server.proposalReview=proposalReview;
 let notificationTimer=null,notificationTickRunning=false;
 server.on('listening',()=>{if(notifications.mode!=='disabled'){const tick=async()=>{if(notificationTickRunning)return;notificationTickRunning=true;try{await server.runQuestionNotifications();}catch{/* Durable pending rows remain visible for retry/reconciliation. */}finally{notificationTickRunning=false;}};notificationTimer=setInterval(tick,60000);notificationTimer.unref();void tick();}});
 server.on('close',()=>{clearInterval(notificationTimer);chat.events.removeAllListeners();});
 return server;
}

/** Resolve only explicitly supplied runtime configuration; never discover env files. */
export async function createV4ServerFromEnv(env=process.env){
 const config=resolveV4Runtime(env);
 if(config.inheritance.enabled&&config.authMode==='sso'&&!config.usersFile)throw Error('La herencia V3 requiere un archivo de identidades autorizado.');
 const users=config.usersFile?JSON.parse(await readFile(config.usersFile,'utf8')):[];
 let azureConnections;if(config.azureConnectionsFile){const registry=JSON.parse(await readFile(config.azureConnectionsFile,'utf8'));const connectors=new Map();azureConnections=new AzureConnections({registry,connectorFactory:(c,project)=>{if(!/^V4_AZURE_PAT_[A-Z0-9_]+$/.test(c.secretRef||''))throw Object.assign(Error('Referencia de credencial Azure inválida.'),{status:503,code:'azure-config'});const key=c.id+'|'+project+'|'+c.secretRef;if(!connectors.has(key))connectors.set(key,new ScopedAzureIntake({organization:c.organization,project,token:env[c.secretRef]||'',importPolicy:'project',allowedProject:project}));return connectors.get(key);}});}
 const legacyOrganization='https://dev.azure.com/'+azureScope.organization,legacyConnection=AZURE_TOKEN_ORGANIZATIONS.find(o=>o.organization.toLowerCase()===legacyOrganization.toLowerCase());
 const azureCredentials=new AzureCredentials({dataDir:config.dataDir||path.join(root,'data/onboarding-v4'),key:config.secretsKey,organizations:AZURE_TOKEN_ORGANIZATIONS,legacy:legacyConnection&&config.azureEnv.V2_AZURE_PAT?{connectionId:legacyConnection.id,organization:legacyOrganization,project:azureScope.project,token:config.azureEnv.V2_AZURE_PAT}:null});
 const documentaryAI=new DocumentaryAI({model:config.documentary.model,transport:brokerTransport({...config.documentary,expectedModel:config.documentary.model})});
 const chatProfile=config.chat.enabled?new HermesProfileClient({socketPath:config.chat.socketPath,key:config.chat.key}):undefined;
 const knowledgeCatalog=new KnowledgeCatalog(config.chat.catalogFile?{filePath:config.chat.catalogFile}:{});
 const teamDirectory=new TeamDirectory(config.teamDirectoryFile?{filePath:config.teamDirectoryFile}:{});await teamDirectory.load();
 return createV4Server({dataDir:config.dataDir,users,basePath:config.basePath,authMode:config.authMode,sessionSecret:config.sessionSecret,publicOrigin:config.publicOrigin,azureIntake:azureIntakeFromEnv(config.azureEnv),azureConnections,documentaryAI,chatProfile,knowledgeCatalog,teamDirectory,contextExtractor:new ContextExtractorClient({socketPath:config.contextExtractorSocket}),contextUrlDeniedHosts:config.contextUrlDeniedHosts,adminAllowlist:config.adminAllowlist,azureCredentials,reportAccess:config.orgAccess});
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const env=process.argv.includes('--inherit-v3')?{...process.env,V4_INHERIT_V3:'true'}:process.env;
 const config=resolveV4Runtime(env);
 if(process.argv.includes('--check-config')){
  const users=config.usersFile?JSON.parse(await readFile(config.usersFile,'utf8')):[];
  const azure=azureIntakeFromEnv(config.azureEnv);
  const ai=config.chat.enabled?new HermesProfileClient({socketPath:config.chat.socketPath,key:config.chat.key}):new DocumentaryAI({model:config.documentary.model,transport:brokerTransport({...config.documentary,expectedModel:config.documentary.model})});
  let runtimeValid=true;try{await createV4ServerFromEnv(env);}catch{runtimeValid=false;}
  const sso=runtimeValid&&config.authMode==='sso'&&Boolean(config.sessionSecret)&&users.length>0&&users.every(u=>u.tid&&u.oid&&Array.isArray(u.roles));
  console.log(JSON.stringify({mode:config.authMode,inheritance:config.inheritance,identityCount:users.length,runtimeValid,ssoConfigured:sso,azureConfigured:azure.configured(),documentaryReady:runtimeValid&&(config.chat.enabled?(await ai.available()).available:await ai.available()),hermesProfile:config.chat.enabled?'onboarding-v4':null,data:'dedicated-v4',basePath:config.basePath},null,2));
  if(!sso)process.exitCode=1;
 }else{
  const server=await createV4ServerFromEnv(env);
  server.listen(config.port,config.host,()=>console.log(`V4 Equipo: http://${config.host}:${config.port}${config.basePath}/ (${config.inheritance.enabled?'configuración heredada explícitamente de V3':config.authMode})`));
 }
}
