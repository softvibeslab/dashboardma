import {fail} from './model.js';
import {validateContextUrl} from './context-url.js';
import {CONTEXT_MAX_BYTES,contextMediaType} from './context-extractor.js';
const resourceKeys=['tenantId','driveId','itemId','etag'];
export function microsoftDocumentUrl(value,allowedHosts){const url=validateContextUrl(value);if(url.protocol!=='https:'||!allowedHosts.includes(url.hostname))fail(400,'document-host','El enlace no pertenece a los hosts documentales configurados.');url.hash='';return url.href;}
/** The injected provider owns Graph access, bounded download, DNS/redirect checks
 * and never forwards a Graph bearer to download hosts. No built-in OAuth fallback. */
export class MicrosoftDocumentReader{
 constructor({provider,allowedHosts=[]}){Object.assign(this,{provider,allowedHosts});}
 async read({connection,url,signal}){
  const safeUrl=microsoftDocumentUrl(url,this.allowedHosts);let value;
  try{value=await this.provider.readDocumentVerified({tokens:connection.tokens,identity:{tid:connection.verifiedTid,oid:connection.verifiedOid},url:safeUrl,maxBytes:CONTEXT_MAX_BYTES,signal});}catch(e){
   const code=e.status===401?'document-session-expired':e.status===403?'document-access-denied':['document-consent-required','document-account-mismatch','context-limit'].includes(e.code)?e.code:'document-provider-unavailable';fail(code==='context-limit'?413:code==='document-access-denied'?403:502,code,'No se pudo leer el documento con esta conexión Microsoft.');
  }
  if(!value||!Buffer.isBuffer(value.bytes)||!value.bytes.length||value.bytes.length>CONTEXT_MAX_BYTES)fail(413,'context-limit','El documento supera el límite o no contiene datos.');
  if(signal?.aborted)fail(409,'document-cancelled','La importación fue cancelada.');
  if(typeof value.name!=='string'||!value.name.trim()||value.name.length>180||/[\u0000-\u001f\u007f/\\]/.test(value.name))fail(502,'document-provider-unavailable','El nombre del documento no es válido.');
  const header=value.bytes.subarray(0,65536).toString('utf8');if(value.mediaType?.includes('text/html')||/^\s*(?:<!doctype\s+html|<html\b)/i.test(header)||/<(?:form|input)\b[^>]*(?:password|login)|login\.microsoftonline\.com|<title>\s*(?:sign in|iniciar sesi)/i.test(header))fail(403,'document-login-response','El proveedor devolvió una página de acceso, no el documento.');
  const resource=value.providerResource;if(!resource||resourceKeys.some(k=>typeof resource[k]!=='string'||!resource[k]||resource[k].length>500)||resource.tenantId!==connection.verifiedTid)fail(403,'document-account-mismatch','El documento no corresponde al tenant conectado.');
  return {bytes:value.bytes,name:value.name,mediaType:contextMediaType(value.bytes,value.name),providerResource:Object.fromEntries(resourceKeys.map(k=>[k,resource[k]])),originalUrl:safeUrl,finalUrl:null};
 }
}
