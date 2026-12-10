import {fail} from './model.js';
const same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
const IMPORT_ORGANIZATIONS=new Set(['https://dev.azure.com/mobileappsamerica','https://dev.azure.com/mobilityappsinc']);
export const importOrganizationAllowed=value=>IMPORT_ORGANIZATIONS.has(canonicalOrganization(value)||'');
export function canonicalOrganization(value){
 try{const u=new URL(value);if(u.protocol!=='https:'||u.hostname!=='dev.azure.com'||u.port||u.username||u.password||u.search||u.hash||!/^\/[a-zA-Z0-9_-]+\/?$/.test(u.pathname))return null;return `https://dev.azure.com/${u.pathname.split('/')[1].toLowerCase()}`;}catch{return null;}
}
export function azureSnapshotUrl(snapshot){const org=canonicalOrganization(snapshot?.organization);return org&&typeof snapshot.project==='string'&&snapshot.project.length>0&&Number.isSafeInteger(snapshot.root?.id)&&snapshot.root.id>0&&same(snapshot.root?.fields?.['System.TeamProject'],snapshot.project)?`${org}/${encodeURIComponent(snapshot.project)}/_workitems/edit/${snapshot.root.id}`:null;}
export const sameAzureResource=(snapshot,target)=>same(canonicalOrganization(snapshot?.organization),canonicalOrganization(target?.organization))&&same(snapshot?.project,target?.project)&&snapshot?.root?.id===target?.workItemId;
/** Private, reloadable registry. Every operation checks both connection and project grants. */
export class AzureConnections {
 constructor({registry,connectorFactory}={}) {
  if(registry?.schema!=='onboarding.v4.azure-connections.v1'||!Number.isSafeInteger(registry.revision)||!Array.isArray(registry.connections))throw Error('Registro Azure inválido.');
  const ids=new Set(),orgs=new Set();for(const c of registry.connections){const org=canonicalOrganization(c.organization);if(!/^[a-zA-Z0-9_.:-]{1,120}$/.test(c.id)||ids.has(c.id)||!org||c.enabled&&orgs.has(org)||!Array.isArray(c.projects)||!Array.isArray(c.readerActorIds)||!Array.isArray(c.writerActorIds))throw Error('Conexión Azure inválida.');ids.add(c.id);if(c.enabled)orgs.add(org);const projects=new Set();for(const p of c.projects){if(typeof p.project!=='string'||!p.project.trim()||/[\x00-\x1f/\\]/.test(p.project)||projects.has(p.project.toLowerCase())||!Array.isArray(p.readerActorIds)||!Array.isArray(p.writerActorIds))throw Error('Proyecto Azure inválido.');projects.add(p.project.toLowerCase());}}
  this.registry=registry;this.connectorFactory=connectorFactory;
 }
 allowed(c,p,actor){return c.enabled===true&&c.readerActorIds.includes(actor?.id)&&p.readerActorIds.includes(actor?.id);}
 list(actor){let legacyDefault=null;try{if(this.registry.legacyDefault){const t=this.resolve(actor,this.registry.legacyDefault);legacyDefault={connectionId:t.connectionId,project:t.project};}}catch{}return {registryRevision:this.registry.revision,legacyDefault,connections:this.registry.connections.flatMap(c=>{const projects=c.projects.filter(p=>this.allowed(c,p,actor)).map(p=>({project:p.project,canRead:true,canWrite:c.writerActorIds.includes(actor.id)&&p.writerActorIds.includes(actor.id)}));return projects.length?[{id:c.id,label:c.label,organization:c.organization,projects}]:[];})};}
 resolve(actor,input={}){
  const explicit=input.connectionId!==undefined||input.project!==undefined;
  if(explicit&&(typeof input.connectionId!=='string'||typeof input.project!=='string'))fail(400,'azure-target-required','Selecciona conexión y proyecto juntos.');
  let selection=explicit?input:this.registry.legacyDefault,workItemId=input.workItemId;
  if(typeof input.input==='string'&&/^[a-z][a-z0-9+.-]*:\/\//i.test(input.input.trim())){
   let org,project,id;try{const u=new URL(input.input.trim());if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||u.search)throw Error();const parts=u.pathname.split('/').slice(1).map(decodeURIComponent);if(u.hostname!=='dev.azure.com'||parts.length!==5||parts[2]!=='_workitems'||parts[3]!=='edit'||!/^\d+$/.test(parts[4]))throw Error();org=canonicalOrganization(`https://dev.azure.com/${parts[0]}`);project=parts[1];id=Number(parts[4]);if(!org||!Number.isSafeInteger(id)||id<1)throw Error();}catch{fail(422,'azure-target-not-allowed','El enlace no corresponde a un destino Azure autorizado.');}
   const c=this.registry.connections.find(c=>same(canonicalOrganization(c.organization),org)&&c.projects.some(p=>same(p.project,project)&&this.allowed(c,p,actor)));
   if(!c)fail(422,'azure-target-not-allowed','El enlace no corresponde a un destino Azure autorizado.');
   if(explicit&&(input.connectionId!==c.id||!same(input.project,project)))fail(409,'azure-target-mismatch','El enlace y el destino seleccionado son distintos.');
   selection={connectionId:c.id,project};workItemId=id;
  }
  if(!selection)fail(400,'azure-target-required','Selecciona la organización y el proyecto Azure.');
  const c=this.registry.connections.find(c=>c.id===selection.connectionId),p=c?.projects.find(p=>same(p.project,selection.project));
  if(!c||!p||!this.allowed(c,p,actor))fail(403,'azure-target-forbidden','No tienes acceso a este destino Azure.');
  if(workItemId!==undefined&&(!Number.isSafeInteger(workItemId)||workItemId<1))fail(400,'work-item','ID Azure inválido.');
  return {connectionId:c.id,organization:c.organization,project:p.project,...(workItemId!==undefined?{workItemId}:{})};
 }
 forSource(actor,source){const s=source?.snapshot;if(!s)fail(409,'source-missing','No hay fuente Azure.');const candidates=this.registry.connections.filter(c=>same(canonicalOrganization(c.organization),canonicalOrganization(s.organization))&&(!source.azureConnectionId||source.azureConnectionId===c.id));if(candidates.length!==1)fail(403,'azure-target-forbidden','La conexión de la fuente ya no está autorizada.');return this.resolve(actor,{connectionId:candidates[0].id,project:s.project,workItemId:s.root?.id});}
 connector(actor,target){const t=this.resolve(actor,target);if(target.organization&&!same(canonicalOrganization(target.organization),canonicalOrganization(t.organization)))fail(409,'azure-target-mismatch','La organización cambió.');const c=this.registry.connections.find(c=>c.id===t.connectionId),connector=this.connectorFactory?.(c,t.project);if(!connector?.configured?.())fail(503,'azure-disabled','La lectura de este destino Azure no está configurada.');return connector;}
 async read(actor,target){const t=this.resolve(actor,target),snapshot=await this.connector(actor,target).read(t.workItemId);if(!sameAzureResource(snapshot,t)||!azureSnapshotUrl(snapshot))fail(502,'azure-target-mismatch','Azure devolvió un recurso de otro destino.');return {...snapshot,root:{...snapshot.root,webUrl:azureSnapshotUrl(snapshot)}};}
 async search(actor,target,query){const t=this.resolve(actor,target),result=await this.connector(actor,target).search(query);if(!Array.isArray(result.items)||result.items.some(i=>!same(i.project,t.project)||!Number.isSafeInteger(i.id)||i.id<1))fail(502,'azure-target-mismatch','Azure devolvió resultados de otro destino.');return {...result,items:result.items.map(i=>({...i,target:{...t,workItemId:i.id},webUrl:`${t.organization}/${encodeURIComponent(t.project)}/_workitems/edit/${i.id}`}))};}
 async searchOrganization(actor,connectionId,query,projects){
  const c=this.registry.connections.find(x=>x.id===connectionId);
  if(!c||!importOrganizationAllowed(c.organization))fail(403,'azure-target-forbidden','Esa organización no está habilitada para importar.');
  if(!Array.isArray(projects)||!projects.length||projects.some(p=>!c.projects.some(row=>same(row.project,p)&&this.allowed(c,row,actor))))fail(403,'azure-target-forbidden','No tienes acceso a un proyecto de esa organización.');
  const connector=this.connectorFactory?.(c,projects[0]);
  if(!connector?.configured?.()||typeof connector.searchAcross!=='function')fail(503,'azure-disabled','La lectura de este destino Azure no está configurada.');
  const result=await connector.searchAcross(query,projects);
  if(!Array.isArray(result.items)||result.items.some(i=>!projects.some(p=>same(p,i.project))||!Number.isSafeInteger(i.id)||i.id<1))fail(502,'azure-target-mismatch','Azure devolvió resultados de otro destino.');
  return {...result,items:result.items.map(i=>{const project=c.projects.find(p=>same(p.project,i.project)).project;const target={connectionId:c.id,organization:c.organization,project,workItemId:i.id};return {...i,project,target,webUrl:`${canonicalOrganization(c.organization)}/${encodeURIComponent(project)}/_workitems/edit/${i.id}`};})};
 }
}
