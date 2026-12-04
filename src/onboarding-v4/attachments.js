import path from 'node:path';
import {hash,fail} from './model.js';

const organization='https://dev.azure.com/MobileappsAmerica';
const project='agileNestCorp';
const bytesLimit=20*1024*1024,textBytesLimit=1024*1024,textCharacterLimit=500000;
const textExtensions=new Set(['txt','md','sql','csv','json']);
const previewTypes={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'};
const binaryTypes=new Set(['','application/octet-stream','binary/octet-stream']);
const textTypes=new Set([...binaryTypes,'text/plain','text/markdown','text/x-markdown','text/csv','text/x-sql','application/sql','application/json','application/x-json']);
const error=(status,code,message)=>Object.assign(new Error(message),{status,code});
const unavailable=()=>fail(404,'attachment-not-found','Archivo no disponible en esta fuente.');
const sizeError=()=>error(413,'attachment-limit','El archivo supera el límite de visualización o descarga en V4. Puedes consultar su origen en Azure.');

function fileName(value){
 const raw=Buffer.from(typeof value==='string'?value:'adjunto').toString('utf8');
 const clean=path.posix.basename(raw.replaceAll('\\','/')).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069"<>:|?*]/g,'_').trim();
 const characters=[...clean],extension=path.posix.extname(clean),suffix=[...extension].length<=15?extension:'';
 const name=characters.length>180?characters.slice(0,180-[...suffix].length).join('')+suffix:clean;
 return name&&name!=='.'&&name!=='..'?name:'adjunto';
}
function disposition(name,mode){
 const fallback=name.replace(/[^\x20-\x7e]/g,'_').replace(/["\\]/g,'_');
 const encoded=encodeURIComponent(name).replace(/['()*]/g,char=>'%'+char.charCodeAt(0).toString(16).toUpperCase());
 return `${mode==='download'?'attachment':'inline'}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
function validatedReference(state,{sourceId,workItemId,attachmentIndex},connector){
 const sources=(state.sourceSnapshots||[]).filter(s=>s.id===sourceId);
 if(sources.length!==1)unavailable();
 const source=sources[0],snapshot=source.snapshot,scopeOrganization=connector?.organization||organization,scopeProject=connector?.project||project;
 if(source.kind!=='azure'||!snapshot||source.sourceHash!==hash(snapshot))fail(409,'source-integrity','La fuente guardada no puede verificarse. Actualiza el expediente.');
 if(snapshot.organization.toLowerCase()!==scopeOrganization.toLowerCase()||snapshot.project!==scopeProject||snapshot.root?.fields?.['System.TeamProject']!==scopeProject)unavailable();
 const items=[snapshot.root,...(Array.isArray(snapshot.children)?snapshot.children:[])].filter(item=>item?.id===workItemId&&item.fields?.['System.TeamProject']===scopeProject);
 if(items.length!==1)unavailable();
 const item=items[0],attachment=Array.isArray(item.attachments)?item.attachments[attachmentIndex]:undefined;
 if(!attachment||typeof attachment.url!=='string'||!Array.isArray(item.relations)||!item.relations.some(r=>r.rel==='AttachedFile'&&r.url===attachment.url))unavailable();
 // The URL is server-held evidence, but still untrusted; reuse the connector's
 // organization/path allowlist and require the attachment endpoint specifically.
 const safe=typeof connector?.safeUrl==='function'?connector.safeUrl(attachment.url):null;
 if(!safe||!/\/_apis\/wit\/attachments\/[a-z0-9-]+$/i.test(safe.pathname))unavailable();
 safe.search='?api-version=7.1';
 const name=fileName(attachment.name||attachment.fileName),extension=name.split('.').at(-1).toLowerCase();
 return {url:safe,name,extension,sourceHash:source.sourceHash,sourceId,workItemId,attachmentIndex};
}
function previewType(extension,buffer,response){
 const received=(response.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase();
 if(textExtensions.has(extension)){
  if(!textTypes.has(received))throw error(415,'attachment-format','El contenido del archivo no corresponde a un texto compatible. Puedes descargar el original.');
  let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(buffer);}catch{throw error(415,'attachment-format','El archivo no contiene texto UTF-8 válido. Puedes descargar el original.');}
  if(text.includes('\0'))throw error(415,'attachment-format','El archivo contiene datos binarios y no puede mostrarse como texto. Puedes descargar el original.');
  if([...text].length>textCharacterLimit)throw sizeError();
  return 'text/plain; charset=utf-8';
 }
 const type=previewTypes[extension];
 if(!binaryTypes.has(received)&&received!==type)throw error(415,'attachment-format','El tipo recibido no corresponde al archivo. Puedes descargar el original.');
 const valid=type==='application/pdf'?/^%PDF-(1\.[0-7]|2\.0)(?:\s|$)/.test(buffer.subarray(0,16).toString('latin1'))
  :type==='image/png'?buffer.length>=8&&buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
  :type==='image/jpeg'?buffer.length>=3&&buffer[0]===255&&buffer[1]===216&&buffer[2]===255
  :type==='image/webp'?buffer.length>=12&&buffer.subarray(0,4).toString('ascii')==='RIFF'&&buffer.subarray(8,12).toString('ascii')==='WEBP':false;
 if(!valid)throw error(415,'attachment-format','El contenido no corresponde al formato de vista previa. Puedes descargar el original.');
 return type;
}

/** Read-only original retrieval. Nothing here changes snapshots or AI coverage. */
export class AttachmentService{
 constructor({azureIntake,resolveConnector,catalog,readCase,timeoutMs=30000}={}){this.azure=azureIntake;this.resolveConnector=resolveConnector;this.catalog=catalog;this.readCase=readCase;this.timeoutMs=timeoutMs;}
 async read(state,actor,reference,{signal}={}){
  await this.catalog.resolve(state,actor);
  if(!['preview','download'].includes(reference.mode)||!Number.isSafeInteger(reference.workItemId)||reference.workItemId<1||!Number.isSafeInteger(reference.attachmentIndex)||reference.attachmentIndex<0)fail(400,'attachment-input','La solicitud de archivo no es válida.');
  const connector=this.resolveConnector?await this.resolveConnector(state,actor,state.sourceSnapshots?.find(s=>s.id===reference.sourceId)):this.azure;
  const selected=validatedReference(state,reference,connector),{extension}=selected;
  if(reference.mode==='preview'&&!textExtensions.has(extension)&&!previewTypes[extension])fail(415,'attachment-format','Este formato no tiene vista previa en V4. Descarga el original o abre su origen en Azure.');
  if(!connector?.configured?.()||typeof connector.token!=='string'||!connector.token||typeof connector.fetcher!=='function')fail(503,'azure-unavailable','La lectura de archivos Azure no está configurada.');
  const limit=reference.mode==='preview'&&textExtensions.has(extension)?textBytesLimit:bytesLimit;
  const controller=new AbortController();let timer,response,reader;
  const aborted=()=>error(502,'attachment-interrupted','La lectura del archivo se interrumpió. Puedes volver a intentarlo.');
  const cancel=()=>controller.abort(aborted());
  const abortListener=signal?()=>cancel():null;
  if(signal?.aborted)cancel();else signal?.addEventListener('abort',abortListener,{once:true});
  const transfer=async()=>{
   if(controller.signal.aborted)throw aborted();
   response=await connector.fetcher(selected.url,{method:'GET',headers:{authorization:`Basic ${Buffer.from(':'+connector.token).toString('base64')}`,accept:'application/octet-stream'},redirect:'error',signal:controller.signal});
   if(response.redirected)throw error(502,'attachment-source','Azure devolvió una redirección no permitida.');
   if(!response.ok){
    if(response.status===404||response.status===403)throw error(404,'attachment-not-available','Archivo no disponible en Azure. Puede haber cambiado su acceso o disponibilidad.');
    if(response.status===410)throw error(410,'attachment-not-available','El archivo ya no está disponible en Azure.');
    throw error(502,'attachment-source','No se pudo recuperar el archivo desde Azure.');
   }
   const length=response.headers.get('content-length');
   if(length!==null&&/^\d+$/.test(length)&&Number(length)>limit)throw sizeError();
   const chunks=[];let size=0;
   reader=response.body?.getReader();
   try{
    while(reader){
     const {done,value}=await reader.read();if(done)break;
     if(controller.signal.aborted)throw aborted();
     const bytes=Buffer.from(value);size+=bytes.length;if(size>limit)throw sizeError();chunks.push(bytes);
    }
   }finally{reader?.releaseLock();reader=null;}
   if(controller.signal.aborted)throw aborted();
   const body=Buffer.concat(chunks,size);
   return {body,contentType:reference.mode==='preview'?previewType(extension,body,response):'application/octet-stream'};
  };
  try{
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{const reason=error(502,'attachment-timeout','La lectura del archivo tardó demasiado. Puedes volver a intentarlo.');controller.abort(reason);reject(reason);},this.timeoutMs);timer.unref?.();});
   const interrupted=new Promise((_,reject)=>controller.signal.addEventListener('abort',()=>reject(controller.signal.reason||aborted()),{once:true}));
   const result=await Promise.race([transfer(),timeout,interrupted]);
   // A download can outlast a permission change. Re-resolve current grants and
   // source binding before delivering any byte to the browser.
   const current=this.readCase?await this.readCase(state.id):state;
   await this.catalog.resolve(current,actor);
   const currentConnector=this.resolveConnector?await this.resolveConnector(current,actor,current.sourceSnapshots?.find(s=>s.id===reference.sourceId)):connector;
   const currentReference=validatedReference(current,reference,currentConnector);
   if(currentReference.sourceHash!==selected.sourceHash)fail(409,'source-integrity','La fuente cambió durante la lectura. Actualiza el expediente.');
   return {...result,fileName:selected.name,disposition:disposition(selected.name,reference.mode)};
  }catch(e){
   controller.abort();
   if(reader)void reader.cancel().catch(()=>{});
   else if(response?.body&&!response.body.locked)void response.body.cancel().catch(()=>{});
   if(e.status)throw e;
   throw error(502,'attachment-source','No se pudo recuperar el archivo desde Azure. Puedes volver a intentarlo.');
  }finally{clearTimeout(timer);if(abortListener)signal.removeEventListener('abort',abortListener);}
 }
}
