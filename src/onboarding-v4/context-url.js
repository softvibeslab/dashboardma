import http from 'node:http';
import https from 'node:https';
import dns from 'node:dns/promises';
import net from 'node:net';
import {Readable} from 'node:stream';
import {createGunzip,createInflate,createBrotliDecompress} from 'node:zlib';

const error=(status,code,message)=>Object.assign(Error(message),{status,code});
const denied=()=>error(400,'url-target-blocked','El destino del enlace no está permitido para lectura pública.');
const invalid=()=>error(400,'url-invalid','Usa un enlace HTTP(S) público sin credenciales y con puerto estándar.');
const forbiddenHost=name=>!name.includes('.')||/(^|\.)(localhost|local|internal|lan|home|test|invalid|example|onion)$/.test(name)||name==='metadata.google.internal';
export function validateContextUrl(value,{deniedHosts=[]}={}){
 if(typeof value!=='string'||value.length>4096||/[\u0000-\u0020\u007f\\]/.test(value))throw invalid();
 let url;try{url=new URL(value);}catch{throw invalid();}
 const host=url.hostname.toLowerCase().replace(/\.$/,'');
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port||net.isIP(host)||host.startsWith('[')||forbiddenHost(host)||deniedHosts.some(h=>host===String(h).toLowerCase().replace(/\.$/,'')))throw invalid();
 if([...url.searchParams.keys()].some(key=>/^(?:password|passwd|token|access_token|auth|authorization|api[-_]?key|signature|sig|x-amz-signature|x-goog-signature)$/i.test(key)))throw invalid();
 url.hostname=host;return url;
}
export function isPublicAddress(address){
 const family=net.isIP(address);
 if(family===4){const a=address.split('.').map(Number),[x,y,z]=a;
  return !(x===0||x===10||x===127||x>=224||x===100&&y>=64&&y<=127||x===169&&y===254||x===172&&y>=16&&y<=31||x===192&&(y===168||y===0||y===88&&z===99)||x===198&&(y===18||y===19||y===51&&z===100)||x===203&&y===0&&z===113);
 }
 if(family===6){
  if(address.includes('.')||address.includes('%'))return false;
  const numeric=value=>{const halves=value.toLowerCase().split('::'),left=halves[0]?halves[0].split(':'):[],right=halves[1]?halves[1].split(':'):[],parts=halves.length===2?[...left,...Array(8-left.length-right.length).fill('0'),...right]:left;return parts.reduce((sum,p)=>(sum<<16n)+BigInt('0x'+p),0n);};
  const value=numeric(address),within=(prefix,bits)=>(value>>BigInt(128-bits))===(numeric(prefix)>>BigInt(128-bits));
  return within('2000::',3)&&!within('2001::',23)&&!within('2001:db8::',32)&&!within('2002::',16)&&!within('3fff::',20);
 }return false;
}
async function resolvePublic(url,resolver,deniedHosts,signal){
 let host=url.hostname;const seen=new Set(),addresses=[];
 for(let depth=0;depth<=8;depth++){
  if(signal.aborted)throw signal.reason;if(seen.has(host)||depth===8)throw denied();seen.add(host);
  try{validateContextUrl('https://'+host,{deniedHosts});}catch{throw denied();}
  const lookup=async method=>{try{return await resolver[method](host);}catch(e){if(['ENODATA','ENOTFOUND'].includes(e.code))return [];throw error(502,'url-dns','No se pudo resolver el enlace.');}};
  const [aliases,v4,v6]=await Promise.all([lookup('resolveCname'),lookup('resolve4'),lookup('resolve6')]);
  for(const address of [...v4,...v6]){if(!isPublicAddress(address))throw denied();addresses.push(address);}
  if(aliases.length>1)throw denied();if(!aliases.length)break;host=String(aliases[0]).toLowerCase().replace(/\.$/,'');
 }
 if(!addresses.length)throw error(502,'url-dns','No se pudo resolver el enlace.');return [...new Set(addresses)];
}
function pinnedTransport(url,{address,headers,signal}){
 return new Promise((resolve,reject)=>{
  const client=url.protocol==='https:'?https:http;let connectTimer;
  const req=client.request(url,{method:'GET',headers,agent:false,signal,servername:url.hostname,family:net.isIP(address),lookup:(_host,options,cb)=>{const r={address,family:net.isIP(address)};options.all?cb(null,[r]):cb(null,address,r.family);}},res=>{clearTimeout(connectTimer);resolve({status:res.statusCode,headers:res.headers,body:res,cancel:()=>res.destroy()});});
  req.on('socket',socket=>{connectTimer=setTimeout(()=>req.destroy(error(504,'url-timeout','La conexión del enlace tardó demasiado.')),10000);socket.once('connect',()=>{const actual=(socket.remoteAddress||'').replace(/^::ffff:/,'');if(actual!==address.replace(/^::ffff:/,''))req.destroy(denied());else clearTimeout(connectTimer);});});
  req.setTimeout(5000,()=>req.destroy(error(504,'url-timeout','La lectura del enlace se interrumpió.')));
  req.on('error',e=>{clearTimeout(connectTimer);reject(e);});req.end();
 });
}
async function boundedBody(response,{limit,signal}){
 let received=0;const source=Readable.from((async function*(){for await(const chunk of response.body){if(signal.aborted)throw signal.reason;received+=chunk.length;if(received>limit)throw error(413,'url-limit','El enlace supera el límite de captura.');yield chunk;}})());
 const encoding=String(response.headers['content-encoding']||'').toLowerCase();let decoded=source;
 if(encoding&&encoding!=='identity'){
  const decoder=encoding==='gzip'?createGunzip():encoding==='deflate'?createInflate():encoding==='br'?createBrotliDecompress():null;
  if(!decoder){source.destroy();throw error(415,'url-encoding','La codificación del enlace no está admitida.');}
  source.on('error',e=>decoder.destroy(e));decoded=source.pipe(decoder);
 }
 const abort=()=>{source.destroy(signal.reason);decoded.destroy(signal.reason);};signal.addEventListener('abort',abort,{once:true});
 try{const parts=[];let size=0;for await(const chunk of decoded){size+=chunk.length;if(size>limit)throw error(413,'url-limit','El enlace supera el límite de captura.');parts.push(Buffer.from(chunk));}return Buffer.concat(parts,size);}finally{signal.removeEventListener('abort',abort);source.destroy();if(decoded!==source)decoded.destroy();response.cancel?.();}
}
function inferredName(url,mediaType,bytes){
 const types={'text/html':'html','application/pdf':'pdf','image/png':'png','image/jpeg':'jpg','image/webp':'webp','text/plain':'txt','text/csv':'csv','application/json':'json','application/vnd.openxmlformats-officedocument.wordprocessingml.document':'docx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'xlsx'};
 let name;try{name=decodeURIComponent(url.pathname.split('/').at(-1)||'source');}catch{name='source';}
 const ext=bytes.subarray(0,5).toString()==='%PDF-'?'pdf':bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':bytes[0]===255&&bytes[1]===216?'jpg':bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP'?'webp':types[mediaType];
 if(ext&&!name.toLowerCase().endsWith('.'+ext))name+='.'+ext;return [...name.replace(/[\u0000-\u001f/\\]/g,'_')].slice(0,180).join('')||'source';
}
export class ContextUrlCapture{
 constructor({resolver=dns,transport=pinnedTransport,deniedHosts=[],timeoutMs=30000}={}){Object.assign(this,{resolver,transport,deniedHosts,timeoutMs});}
 async capture(value,{signal}={}){
  const original=validateContextUrl(value,{deniedHosts:this.deniedHosts}),controller=new AbortController();let response,timer;
  const cancel=()=>controller.abort(error(499,'url-cancelled','La captura se canceló.'));if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{const e=error(504,'url-timeout','La captura del enlace tardó demasiado.');controller.abort(e);reject(e);},this.timeoutMs);});
  const work=async()=>{let current=new URL(original),chain=[];current.hash='';
   for(let redirects=0;redirects<=3;redirects++){
    if(controller.signal.aborted)throw controller.signal.reason;
    const addresses=await resolvePublic(current,this.resolver,this.deniedHosts,controller.signal);
    if(controller.signal.aborted)throw controller.signal.reason;
    response=await this.transport(current,{address:addresses[0],headers:{accept:'text/html, application/pdf, image/*, text/*, application/json, application/octet-stream','accept-encoding':'gzip, deflate, br','user-agent':'V4-Context-Capture/1.0'},signal:controller.signal});
    const metadata={originalUrl:original.href,finalUrl:current.href,redirectChain:chain,httpStatus:response.status};
    if([301,302,303,307,308].includes(response.status)){
     response.cancel?.();if(redirects===3)throw error(502,'url-redirect-limit','El enlace excede el límite de redirecciones.');
     let next;try{next=validateContextUrl(new URL(response.headers.location,current).href,{deniedHosts:this.deniedHosts});}catch{throw denied();}
     if(current.protocol==='https:'&&next.protocol!=='https:')throw denied();next.hash='';chain.push(next.href);current=next;continue;
    }
    if([401,403].includes(response.status)){response.cancel?.();return {...metadata,status:'requires-access',errorCode:'url-access-required'};}
    if(response.status!==200){response.cancel?.();throw error(502,'url-http','El enlace no devolvió un documento disponible.');}
    const mediaType=String(response.headers['content-type']||'application/octet-stream').split(';')[0].trim().toLowerCase(),html=mediaType==='text/html',limit=html?5*1024*1024:20*1024*1024;
    if(Number(response.headers['content-length'])>limit)throw error(413,'url-limit','El enlace supera el límite de captura.');
    const bytes=await boundedBody(response,{limit,signal:controller.signal});if(!bytes.length)throw error(415,'url-unreadable','El enlace no devolvió contenido legible.');
    if(html&&/<input\b[^>]*\btype\s*=\s*["']?password\b/i.test(bytes.toString('utf8'))){return {...metadata,status:'requires-access',errorCode:'url-access-required'};}
    return {...metadata,status:'captured',bytes,name:inferredName(current,mediaType,bytes),mediaType,capturedAt:new Date().toISOString()};
   }
  };
  try{return await Promise.race([work(),timeout]);}catch(e){controller.abort(e);response?.cancel?.();if(e.status)throw e;throw error(502,'url-capture-failed','No se pudo capturar el enlace.');}finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}
 }
}
