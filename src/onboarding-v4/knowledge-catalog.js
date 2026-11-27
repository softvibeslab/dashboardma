import path from 'node:path';
import {readFile,lstat} from 'node:fs/promises';
import {hash,functionalHash,fail} from './model.js';
import {CHAT_FIELDS,validateDraft} from './chat-contract.js';

const SCHEMA='onboarding.v4.knowledge-catalog.v1';
const ID=/^[A-Za-z0-9][A-Za-z0-9_.@:-]{0,119}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DIGEST=/^[0-9a-f]{64}$/;
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const invalid=()=>fail(503,'catalog-invalid','El catálogo de conocimiento requiere una configuración válida.');
const exact=(v,keys)=>{if(!plain(v)||Object.keys(v).some(k=>!keys.includes(k)))invalid();};
const text=(v,max=1000)=>{if(typeof v!=='string'||!v.trim()||v.length>max)invalid();return v;};
const id=v=>{if(typeof v!=='string'||!ID.test(v))invalid();return v;};
const list=(v,max=1000)=>{if(!Array.isArray(v)||v.length>max)invalid();return v;};
const unique=values=>{if(new Set(values).size!==values.length)invalid();};
const grants=values=>{list(values,1000).forEach(id);unique(values);};
const version=value=>{if(!(Number.isSafeInteger(value)&&value>=0)&&!(typeof value==='string'&&value.trim()&&value.length<=120))invalid();};
const pair=(organization,project)=>JSON.stringify([organization.trim().toLowerCase().replace(/\/+$/,''),project.trim().toLowerCase()]);
const bytes=value=>Buffer.byteLength(JSON.stringify(value));
const copy=value=>structuredClone(value);
export const emptyKnowledgeCatalog=()=>({schema:SCHEMA,revision:0,clients:[],projects:[],caseBindings:[],caseReaders:[],sources:[],repositories:[]});

export function validateCatalog(input){
 exact(input,['schema','revision','clients','projects','caseBindings','caseReaders','sources','repositories']);
 if(input.schema!==SCHEMA||!Number.isSafeInteger(input.revision)||input.revision<0)invalid();
 const c=copy(input);for(const key of ['clients','projects','caseBindings','caseReaders','sources','repositories'])list(c[key]);
 for(const client of c.clients){exact(client,['id','name']);id(client.id);text(client.name,300);}unique(c.clients.map(x=>x.id));
 const clients=new Set(c.clients.map(x=>x.id)),bindings=[];
 for(const project of c.projects){
  exact(project,['id','clientId','name','readerActorIds','azureBindings']);id(project.id);if(!clients.has(project.clientId))invalid();text(project.name,300);grants(project.readerActorIds||[]);project.readerActorIds||=[];
  for(const binding of list(project.azureBindings||[])){exact(binding,['organization','project']);text(binding.organization,300);text(binding.project,300);bindings.push(pair(binding.organization,binding.project));}project.azureBindings||=[];
 }unique(c.projects.map(x=>x.id));unique(bindings);
 const projects=new Set(c.projects.map(x=>x.id));
 for(const binding of c.caseBindings){exact(binding,['caseId','projectId']);if(!UUID.test(binding.caseId||'')||!projects.has(binding.projectId))invalid();}unique(c.caseBindings.map(x=>x.caseId));
 for(const grant of c.caseReaders){exact(grant,['caseId','actorIds']);if(!UUID.test(grant.caseId||''))invalid();grants(grant.actorIds);}unique(c.caseReaders.map(x=>x.caseId));
 for(const source of c.sources){
  exact(source,['id','scope','projectId','readerActorIds','kind','version','contentHash','status','locatorRoot','approvedForReuse','approvalRef']);id(source.id);
  if(!['project','common'].includes(source.scope)||!['document','repository','azure','derived-proposal'].includes(source.kind)||!['ready','partial','pending','failed'].includes(source.status))invalid();
  if(source.scope==='project'&&!projects.has(source.projectId)||source.scope==='common'&&source.projectId!==undefined)invalid();
  grants(source.readerActorIds||[]);source.readerActorIds||=[];version(source.version);if(!DIGEST.test(source.contentHash||''))invalid();text(source.locatorRoot,1000);
  if(typeof source.approvedForReuse!=='boolean')invalid();if(source.approvalRef!==undefined)text(source.approvalRef,1000);
  if(source.scope==='common'&&source.approvedForReuse&&!source.approvalRef)invalid();
 }unique(c.sources.map(x=>x.id));
 const sources=new Map(c.sources.map(x=>[x.id,x]));
 for(const repository of c.repositories){exact(repository,['id','projectId','sourceId','indexRef','revision']);id(repository.id);if(!projects.has(repository.projectId)||sources.get(repository.sourceId)?.projectId!==repository.projectId)invalid();text(repository.indexRef);version(repository.revision);}unique(c.repositories.map(x=>x.id));
 return c;
}

function canReadUnmapped(state,actor,catalog){
 return state.createdBy===actor.id||state.assignments?.functionalOwnerId===actor.id||state.assignments?.functionalApproverId===actor.id||state.functional?.criteria?.some(row=>row.reviewerId===actor.id)||state.functional?.questions?.some(row=>row.ownerId===actor.id)||catalog.caseReaders.some(entry=>entry.caseId===state.id&&entry.actorIds.includes(actor.id));
}

function resolveFrom(catalog,state,actor){
 if(!actor?.authenticated||!actor.id)fail(401,'authentication','Identificación requerida.');
 if(!state?.id||!state.functional)fail(404,'not-found','Expediente no encontrado.');
 const projects=new Set(catalog.caseBindings.filter(x=>x.caseId===state.id).map(x=>x.projectId));
 for(const source of state.sourceSnapshots||[]){
  const {organization,project}=source.snapshot||{};if(typeof organization!=='string'||typeof project!=='string')continue;
  for(const item of catalog.projects)if(item.azureBindings.some(binding=>pair(binding.organization,binding.project)===pair(organization,project)))projects.add(item.id);
 }
 if(projects.size>1)fail(409,'scope-changed','La clasificación del expediente es contradictoria.');
 const project=catalog.projects.find(x=>projects.has(x.id));
 if(project&&!project.readerActorIds.includes(actor.id)||!project&&!canReadUnmapped(state,actor,catalog))fail(403,'forbidden','No tienes acceso al proyecto de este expediente.');
 const allowedProjects=project?catalog.projects.filter(x=>x.clientId===project.clientId&&x.readerActorIds.includes(actor.id)).map(x=>x.id):[];
 const allowedSources=project?catalog.sources.filter(source=>source.readerActorIds.includes(actor.id)&&(source.scope==='project'?allowedProjects.includes(source.projectId):source.approvedForReuse&&source.approvalRef)):[];
 const binding={actorId:actor.id,caseId:state.id,clientId:project?.clientId||null,projectId:project?.id||null};
 return {...binding,coverage:project?'project-scoped':'project-unmapped',catalogRevision:catalog.revision,catalogHash:hash(catalog),sourceIds:allowedSources.map(x=>x.id),projectIds:allowedProjects,scopeHash:hash(binding)};
}

function caseSources(state){
 const result=[];
 for(const field of CHAT_FIELDS){
  const value=state.functional[field];if(value===undefined)continue;
  result.push({id:`case.${state.id}.${field}`,kind:'case-field',scope:'case',projectId:null,version:state.functionalVersion,contentHash:hash(value),locator:`functional.${field}`,coverage:'complete',text:typeof value==='string'?value:JSON.stringify(value),field});
 }
 for(const snapshot of state.sourceSnapshots||[]){
  if(!snapshot.snapshot?.root)continue;
  for(const item of [snapshot.snapshot.root,...(snapshot.snapshot.children||[]).filter(x=>x.fields)]){
   const prefix=`AZ-${item.id}-r${item.rev}`,base={kind:'azure',scope:'project',projectId:null,version:snapshot.version,parentId:snapshot.id,coverage:'complete'};
   for(const [key,name]of [['System.Title','title'],['System.Description','description'],['Microsoft.VSTS.Common.AcceptanceCriteria','acceptanceCriteria']]){
    const text=String(item.fields?.[key]||'');if(text.trim())result.push({...base,id:`${prefix}:${name}`,contentHash:hash(text),locator:`${snapshot.id}/${prefix}/${name}`,text});
   }
   for(const comment of item.comments?.items||[]){const text=String(comment.text||'');if(text.trim())result.push({...base,id:`${prefix}:comment-${comment.id}-v${comment.version}`,contentHash:hash(text),locator:`${snapshot.id}/${prefix}/comments/${comment.id}`,text});}
   for(const [index,attachment]of (item.attachments||[]).entries()){
    const text=attachment.status==='extracted'?String(attachment.text||''):'';
    result.push({...base,id:`${prefix}:attachment-${index}`,contentHash:hash(text||{name:attachment.name,status:attachment.status}),locator:`${snapshot.id}/${prefix}/attachments/${index}`,coverage:text.trim()?'complete':'not-read',text,name:String(attachment.name||'')});
   }
  }
 }
 // Later versions of the same source reference supersede duplicate capture metadata.
 return [...new Map(result.map(x=>[x.id,x])).values()];
}

function excerpt(text,query,limit){
 if(text.length<=limit)return {text,start:0,end:text.length};
 const terms=query.toLocaleLowerCase().split(/[^\p{L}\p{N}_-]+/u).filter(x=>x.length>=3),lower=text.toLocaleLowerCase();
 const hits=terms.map(term=>lower.indexOf(term)).filter(index=>index>=0);const hit=hits.length?Math.min(...hits):0;
 const start=Math.max(0,Math.min(text.length-limit,hit-Math.floor(limit/4)));
 return {text:text.slice(start,start+limit),start,end:Math.min(text.length,start+limit)};
}

/** Resolves explicit grants; source readers are trusted server connectors, never model paths. */
export class KnowledgeCatalog{
 constructor({filePath,catalog,readSource}={}){
  if(filePath!==undefined&&(typeof filePath!=='string'||!path.isAbsolute(filePath)))invalid();
  this.filePath=filePath;this.catalog=copy(catalog??emptyKnowledgeCatalog());this.readSource=readSource;this.lastVersion=null;
 }
 async load(){
  let input=this.catalog;
  if(this.filePath){
   try{const stat=await lstat(this.filePath);if(stat.isSymbolicLink()||!stat.isFile()||stat.size>2*1024*1024)invalid();input=JSON.parse(await readFile(this.filePath,'utf8'));}catch(e){if(e.code==='catalog-invalid')throw e;invalid();}
  }
  const catalog=validateCatalog(input),digest=hash(catalog);
  if(this.lastVersion&&(catalog.revision<this.lastVersion.revision||catalog.revision===this.lastVersion.revision&&digest!==this.lastVersion.hash))invalid();
  this.lastVersion={revision:catalog.revision,hash:digest};return catalog;
 }
 async resolve(state,actor){return resolveFrom(await this.load(),state,actor);}
 async capture(state,actor,{section='functional',draft,query='',includeRelated=true,caseOnly=false,maxBytes=22000}={}){
  if(typeof query!=='string'||query.length>6000||!Number.isInteger(maxBytes)||maxBytes<4000||maxBytes>30000)fail(400,'invalid-input','Selección de contexto inválida.');
  const catalog=await this.load(),scope=resolveFrom(catalog,state,actor),capturedDraft=draft===undefined?undefined:validateDraft(draft,state);
  const candidates=caseSources(state).map(source=>({...source,projectId:scope.projectId}));
  candidates.sort((a,b)=>Number(b.field===section)-Number(a.field===section));
  const retrievalOrder=[{scope:'project',projectId:scope.projectId,status:scope.projectId?'captured':'project-unmapped',sourceIds:candidates.map(x=>x.id)}];
  const unavailableSourceIds=[];
  if(capturedDraft)for(const [field,value]of Object.entries(capturedDraft.values))candidates.unshift({id:`draft.${state.id}.${field}`,kind:'case-field',scope:'case',projectId:scope.projectId,version:state.functionalVersion,contentHash:hash(value),locator:`draft.${field}`,coverage:'complete',text:typeof value==='string'?value:JSON.stringify(value),draft:true});
  // Shared question material must be filtered before an external reader is invoked.
  const selected=caseOnly?[]:catalog.sources.filter(source=>scope.sourceIds.includes(source.id));
  const groups=[['project',selected.filter(x=>x.scope==='project'&&x.projectId===scope.projectId)],...(includeRelated?[['same-client',selected.filter(x=>x.scope==='project'&&x.projectId!==scope.projectId)],['common',selected.filter(x=>x.scope==='common')]]:[])];
  for(const [group,sources]of groups){
   if(!sources.length)continue;
   const trace={scope:group,projectId:group==='project'?scope.projectId:null,status:'captured',sourceIds:[]};
   for(const source of sources){
    if(candidates.some(x=>x.id===source.id))invalid();
    const item={id:source.id,kind:source.kind,scope:group,projectId:source.projectId||null,version:source.version,contentHash:source.contentHash,locator:source.locatorRoot,coverage:'not-read',text:''};
    if(['ready','partial'].includes(source.status)&&typeof this.readSource==='function'){
     try{
      const read=await this.readSource(copy(source));
      if(!read||typeof read.text!=='string'||read.text.length>5*1024*1024||hash(read.text)!==source.contentHash)throw Error('source-integrity');
      item.text=read.text;item.locator=typeof read.locator==='string'&&read.locator.length<=1000?read.locator:source.locatorRoot;item.coverage=source.status==='partial'?'partial':'complete';
     }catch{item.coverage='not-read';}
    }
    if(item.coverage==='not-read'){unavailableSourceIds.push(source.id);trace.status='partial';}trace.sourceIds.push(source.id);candidates.push(item);
   }
   retrievalOrder.push(trace);
  }
  const context={scope,...(caseOnly?{audience:'case'}:{}),manifest:{sources:[],retrievalOrder,hash:'0'.repeat(64)},sources:[],functional:{title:state.functional.title.slice(0,1000),need:state.functional.need.slice(0,1000)},revision:state.revision,functionalVersion:state.functionalVersion,functionalHash:functionalHash(state),section,...(capturedDraft?{draft:capturedDraft}:{}),coverage:{partial:false,unavailableSourceIds,omittedSourceIds:[],partialSourceIds:[]},primarySearchCompleted:Boolean(scope.projectId)};
  const metadata=source=>Object.fromEntries(['id','kind','scope','projectId','version','contentHash','locator','coverage','parentId','name','draft'].filter(key=>source[key]!==undefined).map(key=>[key,source[key]]));
  if(bytes(context)>maxBytes)fail(413,'context-limit','El borrador y la información de contexto superan el límite permitido.');
  for(const source of candidates){
   const meta=metadata(source);
   if(source.coverage==='not-read'){
    context.manifest.sources.push(meta);if(bytes(context)>maxBytes){context.manifest.sources.pop();context.coverage.omittedSourceIds.push(source.id);}context.coverage.partial=true;continue;
   }
   let low=0,high=Math.min(source.text.length,2500),best=null;
   while(low<=high){
    const size=Math.floor((low+high)/2),part=excerpt(source.text,query,size),partial=part.text.length<source.text.length;
    const entry={...meta,coverage:partial?'partial':meta.coverage,locator:partial?`${meta.locator}#chars=${part.start}-${part.end}`:meta.locator,text:part.text};
    context.sources.push(entry);context.manifest.sources.push(metadata(entry));
    const fits=bytes(context)+512<=maxBytes;context.sources.pop();context.manifest.sources.pop();
    if(fits){best=entry;low=size+1;}else high=size-1;
   }
   if(best&&(best.text.length||!source.text.length)){
    context.sources.push(best);context.manifest.sources.push(metadata(best));
    if(best.coverage==='partial'){context.coverage.partial=true;context.coverage.partialSourceIds.push(source.id);}
   }else{context.coverage.partial=true;context.coverage.omittedSourceIds.push(source.id);}
  }
  context.coverage.partial||=Boolean(unavailableSourceIds.length||context.coverage.omittedSourceIds.length);
  // Bound metadata for unusually large captures without claiming omitted sources were read.
  for(const trace of context.manifest.retrievalOrder)if(trace.sourceIds.length>40){trace.omittedCount=trace.sourceIds.length-40;trace.sourceIds=trace.sourceIds.slice(0,40);}
  for(const key of ['omittedSourceIds','unavailableSourceIds','partialSourceIds'])if(context.coverage[key].length>40){context.coverage[key+'Count']=context.coverage[key].length;context.coverage[key]=context.coverage[key].slice(0,40);}
  context.manifest.hash=hash({...context.manifest,hash:undefined});
  if(bytes(context)>maxBytes)fail(413,'context-limit','El contexto supera el límite permitido; acota la sección.');
  return context;
 }
 async revalidate(state,actor,context,{allowStaleContent=false}={}){
  const catalog=await this.load(),current=resolveFrom(catalog,state,actor),captured=context?.scope;
  if(!captured||captured.actorId!==actor.id||captured.caseId!==state.id||captured.projectId!==current.projectId||captured.clientId!==current.clientId)fail(409,'scope-changed','Cambió el ámbito de la conversación.');
  const localSources=new Map(caseSources(state).map(x=>[x.id,x]));
  for(const source of context.manifest?.sources||[]){
   if(source.draft)continue;
   if(source.kind==='case-field'||source.parentId){
    const now=localSources.get(source.id);if(!allowStaleContent&&(!now||now.contentHash!==source.contentHash||now.version!==source.version))fail(409,'proposal-stale','Cambió una fuente del expediente.');
   }else{
    const now=catalog.sources.find(x=>x.id===source.id);if(!now||!current.sourceIds.includes(source.id))fail(403,'forbidden','Una fuente ya no está autorizada.');
    if(!allowStaleContent&&(now.contentHash!==source.contentHash||now.version!==source.version||source.coverage!=='not-read'&&!['ready','partial'].includes(now.status)))fail(409,'proposal-stale','Cambió una fuente de conocimiento.');
   }
  }
  if(!allowStaleContent&&context.functionalHash!==functionalHash(state))fail(409,'proposal-stale','El contenido funcional cambió.');
  return current;
 }
}
