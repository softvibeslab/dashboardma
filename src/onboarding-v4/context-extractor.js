import http from 'node:http';
import path from 'node:path';

const fail=(status,code,message)=>{throw Object.assign(Error(message),{status,code});};
export const CONTEXT_MAX_BYTES=20*1024*1024;
export function contextMediaType(bytes,name,{allowHtml=false}={}){
 if(!Buffer.isBuffer(bytes)||!bytes.length)fail(400,'context-empty','El archivo está vacío.');if(bytes.length>CONTEXT_MAX_BYTES)fail(413,'context-limit','El archivo supera 20 MiB.');
 const extension=path.extname(name).slice(1).toLowerCase(),text=new Set(['txt','md','sql','csv','json',...(allowHtml?['html','htm']:[])]);
 if(text.has(extension)){
  let value;try{value=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{fail(415,'context-format','El archivo no contiene texto UTF-8 válido.');}
  if(value.includes('\0'))fail(415,'context-format','El archivo contiene datos binarios.');
  return extension==='json'?'application/json':extension==='csv'?'text/csv':['html','htm'].includes(extension)?'text/html':'text/plain';
 }
 const types={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
 const valid=extension==='pdf'?/^%PDF-(1\.[0-7]|2\.0)(?:\s|$)/.test(bytes.subarray(0,16).toString('latin1')):extension==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):['jpg','jpeg'].includes(extension)?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:extension==='webp'?bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP':['docx','xlsx'].includes(extension)?bytes.subarray(0,4).equals(Buffer.from([80,75,3,4])):false;
 if(!valid||!types[extension])fail(415,'context-format','Formato no compatible o contenido distinto del formato indicado.');return types[extension];
}
export class ContextExtractor{
 constructor({socketPath=process.env.V4_CONTEXT_EXTRACTOR_SOCKET||'',timeoutMs=190000}={}){if(socketPath&&!path.isAbsolute(socketPath))throw Error('Extractor socket must be absolute');this.socketPath=socketPath;this.timeoutMs=timeoutMs;}
 async available(){if(!this.socketPath)return {available:false};try{return await this.request('/health',null,{timeoutMs:5000});}catch{return {available:false};}}
 request(route,payload,{signal,onProgress,timeoutMs=this.timeoutMs}={}){
  if(!this.socketPath)return Promise.reject(Object.assign(Error('El extractor de archivos no está disponible.'),{status:503,code:'extractor-unavailable'}));
  return new Promise((resolve,reject)=>{
   let buffer='',size=0,finished=false,result,progress=Promise.resolve();const body=payload?JSON.stringify(payload):null;
   const done=(error,value)=>{if(finished)return;finished=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);error?reject(error):resolve(value);};
   const req=http.request({socketPath:this.socketPath,path:route,method:body?'POST':'GET',headers:body?{'content-type':'application/json','content-length':Buffer.byteLength(body)}:{}},res=>{
    if(res.statusCode!==200){res.resume();return done(Object.assign(Error('El extractor no pudo iniciar el trabajo.'),{status:503,code:res.statusCode===409?'extractor-busy':'extractor-unavailable'}));}
    const streaming=String(res.headers['content-type']||'').startsWith('application/x-ndjson');
    const line=value=>{let event;try{event=JSON.parse(value);}catch{throw Error('invalid-output');}if(event.type==='progress'){
     if(!['extracting','ocr'].includes(event.stage)||event.processedUnits!==null&&(!Number.isSafeInteger(event.processedUnits)||event.processedUnits<0)||event.totalUnits!==null&&(!Number.isSafeInteger(event.totalUnits)||event.totalUnits<0))throw Error('invalid-progress');
     progress=progress.then(()=>onProgress?.({stage:event.stage,processedUnits:event.processedUnits,totalUnits:event.totalUnits}));progress.catch(()=>{});
    }else if(event.type==='result'&&!result)result=event.result;else throw Error('invalid-output');};
    res.setEncoding('utf8');res.on('data',chunk=>{if(finished)return;size+=Buffer.byteLength(chunk);if(size>4*1024*1024){req.destroy();return done(Object.assign(Error('El extractor excedió el límite de salida.'),{status:502,code:'extractor-output'}));}buffer+=chunk;if(streaming)try{let end;while((end=buffer.indexOf('\n'))>=0){const item=buffer.slice(0,end);buffer=buffer.slice(end+1);if(item)line(item);}}catch{req.destroy();done(Object.assign(Error('Salida del extractor inválida.'),{status:502,code:'extractor-output'}));}});
    res.on('end',async()=>{try{await progress;if(streaming){if(buffer.trim()||!result)throw Error();done(null,result);}else done(null,JSON.parse(buffer));}catch{done(Object.assign(Error('El extractor no completó una salida válida.'),{status:502,code:'extractor-output'}));}});
    res.on('error',()=>done(Object.assign(Error('Se interrumpió la extracción.'),{status:502,code:'extractor-interrupted'})));
   });
   const abort=()=>{req.destroy();done(Object.assign(Error('Se canceló la extracción.'),{status:499,code:'extractor-cancelled'}));};
   const timer=setTimeout(()=>{req.destroy();done(Object.assign(Error('La extracción excedió el tiempo permitido.'),{status:504,code:'extractor-timeout'}));},timeoutMs);
   req.on('error',()=>done(Object.assign(Error('El extractor de archivos no está disponible.'),{status:503,code:'extractor-unavailable'})));
   signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)return abort();req.end(body);
  });
 }
 extract(request,options={}){return this.request('/extract',request,options);}
}
export {ContextExtractor as ContextExtractorClient};
