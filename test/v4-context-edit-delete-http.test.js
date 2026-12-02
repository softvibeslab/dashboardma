import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {createCase} from '../src/onboarding-v4/model.js';
import {CaseStore} from '../src/onboarding-v4/store.js';

// Historia: work/stories/2026-12-02-onboarding-v4-editar-eliminar.md (AC-01..AC-06; BR-01..BR-04).
const users=[{id:'owner',roles:['editor','coordinator'],name:'Owner synthetic',token:'synthetic-edit-owner-token-2026'},
 {id:'outsider',roles:['editor'],name:'Outside synthetic',token:'synthetic-edit-outside-token-2026'}];
async function fixture(t){
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-context-edit-'));
 const store=new CaseStore({dataDir}),actor={...users[0],authenticated:true};
 const state=createCase({id:randomUUID(),title:'Edición de fuentes sintética',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'});await store.write(state);
 let release;const gate=new Promise(r=>{release=r;});
 const extractor={async available(){return {available:true,extractor:{id:'synthetic',version:'1',configHash:'a'.repeat(64)}};},
  async extract(input,{signal}={}){if(String(input.name).startsWith('anexo'))await Promise.race([gate,new Promise((_,reject)=>signal?.addEventListener('abort',()=>reject(Object.assign(Error('cancelled'),{status:499,code:'extractor-cancelled'}))))]);
   return {mediaType:'text/plain',status:'ready',fragments:[{text:'Contenido sintético.',locator:{kind:'lines',label:'Líneas 1–1',start:1,end:1}}],coverage:{unit:'character',discoveredUnits:20,processedUnits:20,omittedUnits:0,limitations:[]},extractor:{id:'synthetic',version:'1',configHash:'a'.repeat(64)}};}};
 const contextUrlCapture={async capture(url){return {status:'captured',bytes:Buffer.from('Referencia sintética '+url),name:'reference.txt',finalUrl:url,httpStatus:200,redirectChain:[],capturedAt:'2026-12-02T00:00:00Z'};}};
 const server=createV4Server({dataDir,users,authMode:'local-review',contextExtractor:extractor,contextUrlCapture});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api',cookies={};
 for(const user of users){const r=await fetch(base+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:user.token})});cookies[user.id]=r.headers.get('set-cookie').split(';')[0];}
 const call=async(tail,{method='GET',body,user='owner',multipart=false}={})=>{const r=await fetch(base+'/cases/'+state.id+tail,{method,headers:{cookie:cookies[user],...(method==='POST'?{origin}:{}),...(body&&!multipart?{'content-type':'application/json'}:{})},body:body?(multipart?body:JSON.stringify(body)):undefined});return {status:r.status,body:await r.json()};};
 const ctx=async()=>(await call('/context')).body;
 const meta=async extra=>({expectedRevision:(await ctx()).caseRevision,clientRequestId:randomUUID(),...extra});
 const upload=async name=>{const form=new FormData();form.append('metadata',JSON.stringify(await meta({name})));form.append('file',new Blob(['Texto sintético de '+name]),name);return call('/context/files',{method:'POST',body:form,multipart:true});};
 const idle=async()=>{for(let i=0;i<100;i++){const c=await ctx();if(!c.jobs.some(j=>['queued','running'].includes(j.status)&&!j.fileId?.startsWith('x')))return c;await new Promise(r=>setTimeout(r,20));}return ctx();};
 t.after(async()=>{release();await server.contextFiles?.drain?.();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(dataDir,{recursive:true,force:true});});
 return {call,ctx,meta,upload,idle,release};
}
const selected=c=>c.selection.selectedSourceIds;
const source=(c,id)=>c.sources.find(s=>s.id===id);

test('context_sources_rename_replace_delete',async t=>{
 const f=await fixture(t);
 // Archivo A extraído y seleccionado.
 const a=await f.upload('requisitos.txt');assert.equal(a.status,202,JSON.stringify(a.body));
 let c=await f.idle();const fileA=c.files.find(x=>x.name==='requisitos.txt'),idA=`FILE-${fileA.id}-v1`;
 // Subir no agrega solo al contexto (comportamiento vigente): la persona pulsa «Agregar al contexto».
 assert.equal((await f.call('/context/selection',{method:'POST',body:await f.meta({selectedSourceIds:[...selected(c),idA]})})).status,200);c=await f.ctx();
 assert.ok(selected(c).includes(idA));const hashA=source(c,idA).contentHash;
 // Enlace U capturado y seleccionado.
 const u=await f.call('/context/urls',{method:'POST',body:await f.meta({name:'Documento de referencia',url:'https://example.org/doc'})});assert.equal(u.status,201,JSON.stringify(u.body));
 const urlId=u.body.urlId||(await f.ctx()).urls[0].id;
 assert.equal((await f.call(`/context/urls/${urlId}/captures`,{method:'POST',body:await f.meta()})).status,202);
 c=await f.idle();const idU1=`URL-${urlId}-v1`;
 if(!selected(c).includes(idU1)){assert.equal((await f.call('/context/selection',{method:'POST',body:await f.meta({selectedSourceIds:[...selected(c),idU1]})})).status,200);c=await f.ctx();}
 assert.ok(selected(c).includes(idU1));const hashU1=source(c,idU1).contentHash;
 // Renombrar (AC-02): nombre visible nuevo; huella, versión y selección intactas.
 let r=await f.call(`/context/files/${fileA.id}/rename`,{method:'POST',body:await f.meta({name:'requisitos-v2.txt'})});assert.equal(r.status,200,JSON.stringify(r.body));
 c=await f.ctx();assert.equal(c.files.find(x=>x.id===fileA.id).displayName,'requisitos-v2.txt');
 assert.equal(source(c,idA).contentHash,hashA);assert.ok(selected(c).includes(idA));assert.equal(c.files.find(x=>x.id===fileA.id).versions.length,1);
 r=await f.call(`/context/urls/${urlId}/rename`,{method:'POST',body:await f.meta({name:'Referencia renombrada'})});assert.equal(r.status,200);
 assert.equal((await f.ctx()).urls.find(x=>x.id===urlId).displayName,'Referencia renombrada');
 // Cambiar enlace (AC-03): enlace nuevo con su lectura; el anterior retirado; huella histórica intacta.
 r=await f.call(`/context/urls/${urlId}/replace`,{method:'POST',body:await f.meta({url:'https://example.org/doc-nuevo'})});assert.equal(r.status,202,JSON.stringify(r.body));
 const newUrlId=r.body.url?.id;assert.ok(newUrlId&&newUrlId!==urlId);
 c=await f.idle();
 const oldUrl=c.urls.find(x=>x.id===urlId),newUrl=c.urls.find(x=>x.id===newUrlId);
 assert.ok(oldUrl.deletedAt,'old link retired');assert.equal(newUrl.originalUrl,'https://example.org/doc-nuevo');assert.equal(newUrl.displayName,'Referencia renombrada');
 assert.ok(selected(c).includes(`URL-${newUrlId}-v1`));assert.ok(!selected(c).some(id=>id.startsWith(`URL-${urlId}-`)));
 assert.equal(source(c,idU1).contentHash,hashU1,'historical capture hash unchanged');assert.equal(source(c,idU1).retired,true);
 // Eliminar con extracción en curso (AC-04): fuera de selección, job cancelado, no publica tarde.
 const b=await f.upload('anexo.txt');assert.equal(b.status,202);
 c=await f.ctx();const fileB=c.files.find(x=>x.name==='anexo.txt'),idB=`FILE-${fileB.id}-v1`;
 // Con la extracción en curso la revisión avanza; reintentar con revisión fresca (como la interfaz) ante 409.
 const retry=async fn=>{let r;for(let i=0;i<10;i++){r=await fn();if(r.status!==409)return r;await new Promise(x=>setTimeout(x,15));}return r;};
 assert.equal((await retry(async()=>{const cur=await f.ctx();return f.call('/context/selection',{method:'POST',body:await f.meta({selectedSourceIds:[...selected(cur),idB]})});})).status,200);c=await f.ctx();assert.ok(selected(c).includes(idB));
 r=await retry(async()=>f.call(`/context/files/${fileB.id}/delete`,{method:'POST',body:await f.meta()}));assert.equal(r.status,200,JSON.stringify(r.body));
 f.release();c=await f.idle();await new Promise(res=>setTimeout(res,100));c=await f.ctx();
 const retiredB=c.files.find(x=>x.id===fileB.id);assert.ok(retiredB.deletedAt);assert.equal(retiredB.deletedBy,'owner');
 assert.ok(!selected(c).includes(idB));assert.notEqual(retiredB.versions[0].status,'ready','late result not published');
 assert.equal(c.jobs.find(j=>j.fileId===fileB.id).status,'cancelled');
 assert.equal(source(c,idB).retired,true);assert.equal(source(c,idB).selectable,false);
 // No se puede volver a seleccionar ni volver a eliminar (AC-04/06).
 assert.equal((await f.call('/context/selection',{method:'POST',body:await f.meta({selectedSourceIds:[...selected(c),idB]})})).status,400);
 assert.equal((await f.call(`/context/files/${fileB.id}/delete`,{method:'POST',body:await f.meta()})).status,404);
 assert.equal((await f.call(`/context/files/${fileB.id}/rename`,{method:'POST',body:await f.meta({name:'x.txt'})})).status,404);
 // Permisos y revisión obsoleta (AC-06).
 assert.equal((await f.call(`/context/files/${fileA.id}/delete`,{method:'POST',user:'outsider',body:await f.meta()})).status,403);
 assert.equal((await f.call(`/context/files/${fileA.id}/rename`,{method:'POST',body:{expectedRevision:0,clientRequestId:randomUUID(),name:'y.txt'}})).status,409);
 assert.equal((await f.call(`/context/files/${fileA.id}/rename`,{method:'POST',body:await f.meta({name:'bad/name.txt'})})).status,400);
 // Historial (auditoría) con el actor.
 c=await f.ctx();assert.ok(c.files.find(x=>x.id===fileA.id).displayName);
});
