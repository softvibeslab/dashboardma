import {createHash} from 'node:crypto';
import {contextProfileHash} from './context-profile-contract.js';
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,canonical(value[k])])):value;
export const contextHash=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
const fail=(status,code,message)=>{throw Object.assign(Error(message),{status,code});};
const coverage=value=>({partial:value?.partial===true,limitations:Array.isArray(value?.limitations)?[...value.limitations]:[]});
const status=value=>({queued:'pending',extracting:'pending',capturing:'pending',interrupted:'failed',cancelled:'failed'}[value]||value||'registered');
const HTML_ENTITIES={nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",aacute:'á',eacute:'é',iacute:'í',oacute:'ó',uacute:'ú',ntilde:'ñ',Aacute:'Á',Eacute:'É',Iacute:'Í',Oacute:'Ó',Uacute:'Ú',Ntilde:'Ñ',uuml:'ü',Uuml:'Ü',iquest:'¿',iexcl:'¡',ldquo:'“',rdquo:'”',lsquo:'‘',rsquo:'’',hellip:'…',ndash:'–',mdash:'—'};
/** Azure entrega descripción/criterios/comentarios como HTML; a Hermes le llega texto plano legible. */
export function azurePlainText(value){
 const raw=String(value||'');
 if(!/<[a-z!/]/i.test(raw)&&!raw.includes('&'))return raw;
 return raw
  .replace(/<(br|\/p|\/div|\/li|\/tr|\/h[1-6]|\/ul|\/ol|\/table)[^>]*>/gi,'\n')
  .replace(/<li[^>]*>/gi,'\n- ')
  .replace(/<\/t[dh]>/gi,' | ')
  .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi,' ')
  .replace(/<[^>]+>/g,'')
  .replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16)))
  .replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(Number(d)))
  .replace(/&([a-zA-Z]+);/g,(m,name)=>HTML_ENTITIES[name]??m)
  .replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').replace(/[ \t]{2,}/g,' ').trim();
}
export function azureContextSourceRecords(state){
 const result=[];
 for(const snapshot of state.sourceSnapshots||[]){if(!snapshot.snapshot?.root)continue;
  for(const item of [snapshot.snapshot.root,...(snapshot.snapshot.children||[]).filter(x=>x.fields)]){
   const prefix=`AZ-${item.id}-r${item.rev}`,base={kind:'azure',scope:'project',projectId:null,version:snapshot.version,parentId:snapshot.id,status:'ready',coverage:'complete'};
   for(const [key,name]of [['System.Title','title'],['System.Description','description'],['Microsoft.VSTS.Common.AcceptanceCriteria','acceptanceCriteria']]){const text=azurePlainText(item.fields?.[key]);if(text.trim())result.push({...base,id:`${prefix}:${name}`,name,contentHash:contextHash(text),locator:`${snapshot.id}/${prefix}/${name}`,text});}
   for(const comment of item.comments?.items||[]){const text=azurePlainText(comment.text);if(text.trim())result.push({...base,id:`${prefix}:comment-${comment.id}-v${comment.version}`,name:'Comentario Azure',contentHash:contextHash(text),locator:`${snapshot.id}/${prefix}/comments/${comment.id}`,text});}
   for(const [index,attachment]of(item.attachments||[]).entries()){const text=attachment.status==='extracted'?String(attachment.text||''):'';result.push({...base,id:`${prefix}:attachment-${index}`,contentHash:contextHash(text||{name:attachment.name,status:attachment.status}),locator:`${snapshot.id}/${prefix}/attachments/${index}`,coverage:text.trim()?'complete':'not-read',status:text.trim()?'ready':'unsupported',text,name:String(attachment.name||'')});}
  }
 }
 return [...new Map(result.map(x=>[x.id,x])).values()];
}
/** Only active immutable versions participate in the next inference. History stays on the case. */
export function contextSourceRecords(state){
 const result=azureContextSourceRecords(state);
 for(const [key,kind,versions]of [['contextFiles','file','versions'],['contextUrls','url','captures']])for(const entity of state[key]||[]){
  for(const record of (entity[versions]?.length?entity[versions]:[null])){
  const version=record?.version??0,id=record?.sourceId||`${kind==='file'?'FILE':'URL'}-${entity.id}-v${version}`;
  const identity={id,version,originalHash:record?.originalHash||null,extractedHash:record?.extractedHash||null,extractor:record?.extractor||null,fragmentCount:record?.fragmentCount||0,...(kind==='url'?{originalUrl:entity.originalUrl,finalUrl:record?.finalUrl||null,capturedAt:record?.capturedAt||null}:{})};
  // Retiro lógico (historia 2026-12-02-onboarding-v4-editar-eliminar): la fuente se conserva como evidencia histórica.
  result.push({id,kind,active:!entity.deletedAt&&version===entity.activeVersion,pending:version===entity.pendingVersion||record?.candidate===true&&version!==entity.activeVersion,retired:Boolean(entity.deletedAt),name:entity.name||entity.originalUrl||'',displayName:entity.displayName||entity.name||entity.originalUrl||'',version,contentHash:contextHash(identity),originalHash:identity.originalHash,extractedHash:identity.extractedHash,status:status(record?.status),coverage:{...coverage(record?.coverage),partial:record?.status==='partial'||Boolean(record?.coverage?.omittedUnits)||Boolean(record?.coverage?.limitations?.length)||record?.coverage?.partial===true},record:record||null,parentId:entity.id,[kind==='file'?'fileId':'urlId']:entity.id});
  }
 }
 return result;
}
export function getContextSelection(state){return state.contextSelection?structuredClone(state.contextSelection):{revision:0,selectedSourceIds:contextSourceRecords(state).filter(s=>s.active!==false).map(s=>s.id),updatedBy:null,updatedAt:null};}
export function ensureContextState(state){state.contextFiles||=[];state.contextUrls||=[];state.contextFileJobs||=[];state.contextFileReceipts||=[];state.contextSelection||=getContextSelection(state);return state;}
export function applyContextSelection(state,ids,actor){
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.length>3000||ids.some(id=>typeof id!=='string'||!contextSourceRecords(state).some(s=>s.id===id&&!s.retired&&!s.pending)))fail(400,'invalid-input','Selecciona fuentes actuales del expediente.');
 const previous=getContextSelection(state);state.contextSelection={revision:previous.revision+1,selectedSourceIds:[...ids],updatedBy:typeof actor==='string'?actor:actor?.id||null,updatedAt:new Date().toISOString()};return state.contextSelection;
}
export function replaceContextSelectionSource(state,oldId,newId,actor){const selection=getContextSelection(state);if(!oldId||!selection.selectedSourceIds.includes(oldId))return selection;const ids=[...new Set(selection.selectedSourceIds.map(id=>id===oldId?newId:id))];return applyContextSelection(state,ids,actor);}
export function contextDependencyHash(state){const selection=getContextSelection(state),selected=new Set(selection.selectedSourceIds),sources=contextSourceRecords(state).filter(s=>selected.has(s.id)).map(s=>({id:s.id,version:s.version,contentHash:s.contentHash,originalHash:s.originalHash||null,extractedHash:s.extractedHash||null})).sort((a,b)=>a.id.localeCompare(b.id));return contextHash({version:2,selectionRevision:selection.revision,selectedSourceIds:[...selected].sort(),sources,...(state.contextProfile?{contextProfileHash:contextProfileHash(state)}:{})});}
export function assertContextReady(state,{contextSelectionRevision,allowPartial=false}={}){const selection=getContextSelection(state);if(contextSelectionRevision!==undefined&&contextSelectionRevision!==selection.revision)fail(409,'context-selection-stale','Cambió la selección de contexto.');const unavailable=contextSourceRecords(state).filter(s=>selection.selectedSourceIds.includes(s.id)&&s.status!=='ready');if(unavailable.length&&!allowPartial)throw Object.assign(Error('Hay fuentes seleccionadas que no están listas. Acepta explícitamente trabajar con cobertura parcial.'),{status:409,code:'context-not-ready',sources:unavailable.map(s=>({id:s.id,status:s.status}))});return selection;}
export function contextReferenceDependency(state,ref){const source=contextSourceRecords(state).find(s=>ref===s.id||ref.startsWith(s.id+'-f')||ref.startsWith(s.id+':'));if(!source||!['file','url'].includes(source.kind))return null;return {kind:'context-source',sourceId:source.id,locator:ref,contentHash:getContextSelection(state).selectedSourceIds.includes(source.id)?source.contentHash:null};}
