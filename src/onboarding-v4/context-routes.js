const fail=(status,code,message)=>{throw Object.assign(Error(message),{status,code});};
const maxUpload=20*1024*1024+16384;
/** Strict two-part multipart reader. The bytes themselves never become strings. */
export async function parseContextUpload(req){
 const type=String(req.headers['content-type']||''),matched=type.match(/^multipart\/form-data;\s*boundary=(?:"([^"\r\n]+)"|([^;\s]+))$/i),boundary=matched?.[1]||matched?.[2];
 if(!boundary||boundary.length>70||!/^[A-Za-z0-9'()+_,./:=? -]+$/.test(boundary))fail(400,'context-multipart','Envía exactamente metadatos y un archivo multipart.');
 if(Number(req.headers['content-length'])>maxUpload)fail(413,'context-limit','El envío supera 20 MiB más metadatos.');
 const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>maxUpload)fail(413,'context-limit','El envío supera el límite permitido.');chunks.push(Buffer.from(chunk));}
 const data=Buffer.concat(chunks,size),opening=Buffer.from('--'+boundary+'\r\n'),separator=Buffer.from('\r\n--'+boundary),parts=new Map();let cursor=0;
 if(!data.subarray(0,opening.length).equals(opening))fail(400,'context-multipart','Formulario multipart inválido.');cursor=opening.length;
 while(cursor<data.length){
  const endHeaders=data.indexOf(Buffer.from('\r\n\r\n'),cursor);if(endHeaders<0||endHeaders-cursor>8192)fail(400,'context-multipart','Cabeceras multipart inválidas.');
  const headers=data.subarray(cursor,endHeaders).toString('utf8'),disposition=headers.match(/^content-disposition:\s*form-data;([^\r\n]*)$/im)?.[1],name=disposition?.match(/(?:^|;)\s*name="([^"\r\n]+)"(?:;|$)/)?.[1],filename=disposition?.match(/(?:^|;)\s*filename="([^"\r\n]*)"(?:;|$)/)?.[1];
  if(!['metadata','file'].includes(name)||parts.has(name)||name==='file'&&filename===undefined||name==='metadata'&&filename!==undefined)fail(400,'context-multipart','Envía exactamente metadata y file.');
  const bodyStart=endHeaders+4,endBody=data.indexOf(separator,bodyStart);if(endBody<0)fail(400,'context-multipart','El archivo no llegó completo.');
  const body=data.subarray(bodyStart,endBody);if(name==='metadata'&&body.length>8192)fail(413,'context-limit','Los metadatos exceden el límite.');parts.set(name,{body,filename});cursor=endBody+separator.length;
  if(data.subarray(cursor,cursor+2).toString()==='--'){
   cursor+=2;if(data.subarray(cursor).toString()!=='\r\n'&&cursor!==data.length)fail(400,'context-multipart','Datos adicionales no admitidos.');break;
  }
  if(data.subarray(cursor,cursor+2).toString()!=='\r\n')fail(400,'context-multipart','Separador multipart inválido.');cursor+=2;
 }
 if(parts.size!==2)fail(400,'context-multipart','Falta archivo o metadatos.');let input;try{input=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(parts.get('metadata').body));}catch{fail(400,'context-multipart','Metadatos JSON inválidos.');}
 return {input,file:{name:parts.get('file').filename,bytes:parts.get('file').body}};
}

export async function handleContextRoutes({req,res,url,id,tail,actor,service,profileService,findingsService,send,parseBody}){
 if(!tail.startsWith('/context'))return false;
 let match;
 if(req.method==='GET'&&['/context/profile','/context/findings'].includes(tail)){if(url.search)fail(400,'context-query','No se admiten parámetros adicionales.');const target=tail==='/context/profile'?profileService:findingsService;if(!target)return false;send(res,200,await target.project(id,actor));return true;}
 if(tail==='/context'&&req.method==='GET'){if(url.search)fail(400,'context-query','No se admiten parámetros adicionales.');send(res,200,await service.project(id,actor));return true;}
 if((match=tail.match(/^\/context\/(files|urls)\/([a-f0-9-]+)\/(versions|captures)\/([1-9]\d*)\/content$/))&&req.method==='GET'){
  res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
  if(match[1]==='files'&&match[3]!=='versions'||match[1]==='urls'&&match[3]!=='captures'||[...url.searchParams.keys()].some(k=>k!=='mode')||url.searchParams.getAll('mode').length!==1)fail(400,'context-query','Selecciona vista previa o descarga sin parámetros adicionales.');
  const result=await service.content(id,actor,{kind:match[1]==='files'?'file':'url',id:match[2],version:Number(match[4]),mode:url.searchParams.get('mode')});
  res.setHeader('Content-Security-Policy',result.contentType==='application/pdf'?"default-src 'none'; object-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'":"default-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
  res.writeHead(200,{'content-type':result.contentType,'content-disposition':result.disposition,'content-length':result.body.length,'cache-control':'private, no-store','x-content-type-options':'nosniff'});res.end(result.body);return true;
 }
 if(req.method!=='POST')return false;if(url.search)fail(400,'context-query','No se admiten parámetros adicionales.');
 if(tail==='/context/profile'&&profileService){send(res,200,await profileService.save(id,actor,await parseBody(req)));return true;}
 if(tail==='/context/findings/review'&&findingsService){send(res,200,await findingsService.review(id,actor,await parseBody(req)));return true;}
 if((match=tail.match(/^\/context\/(files|urls)\/([a-f0-9-]+)\/promote$/))){send(res,200,await service.promote(id,actor,match[1]==='files'?'file':'url',match[2],await parseBody(req)));return true;}
 if(tail==='/context/files'||(match=tail.match(/^\/context\/files\/([a-f0-9-]+)\/versions$/))){
  await service.get(id,actor,{edit:true});const {input,file}=await parseContextUpload(req);send(res,202,await service.upload(id,actor,input,file,match?.[1]||null));return true;
 }
 if(tail==='/context/urls'){send(res,201,await service.registerUrl(id,actor,await parseBody(req)));return true;}
 if((match=tail.match(/^\/context\/urls\/([a-f0-9-]+)\/captures$/))){send(res,202,await service.captureUrl(id,actor,match[1],await parseBody(req)));return true;}
 if((match=tail.match(/^\/context\/files\/([a-f0-9-]+)\/versions\/([1-9]\d*)\/retry$/))){send(res,202,await service.retry(id,actor,match[1],Number(match[2]),await parseBody(req)));return true;}
 if(tail==='/context/selection'){send(res,200,await service.select(id,actor,await parseBody(req)));return true;}
 if((match=tail.match(/^\/context\/(files|urls)\/([a-f0-9-]+)\/rename$/))){send(res,200,await service.rename(id,actor,match[1]==='files'?'file':'url',match[2],await parseBody(req)));return true;}
 if((match=tail.match(/^\/context\/(files|urls)\/([a-f0-9-]+)\/delete$/))){send(res,200,await service.retire(id,actor,match[1]==='files'?'file':'url',match[2],await parseBody(req)));return true;}
 if((match=tail.match(/^\/context\/urls\/([a-f0-9-]+)\/replace$/))){send(res,202,await service.replaceUrl(id,actor,match[1],await parseBody(req)));return true;}
 return false;
}
