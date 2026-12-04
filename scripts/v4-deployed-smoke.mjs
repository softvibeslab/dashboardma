// Public, anonymous deployment verification. Never follows OAuth or mutates data.
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const defaultOrigin='https://iamobilityappsinc.com';
const maxBodyBytes=512*1024;
const timeoutMs=5000;
const result=(name,ok,status,detail)=>({name,ok,status,detail});
const inputFailure=()=>({ok:false,checks:[result('routing.input',false,null,'Origen o ruta de verificación inválidos.')]});
const looksLikeHtml=text=>/^<(?:!doctype\s+html|html|head|body|form)\b/i.test(
  text.replace(/^\uFEFF/,'').trimStart().replace(/^(?:<!--[\s\S]*?-->\s*)+/,''));

async function boundedText(response){
  if(!response.body)return '';
  const reader=response.body.getReader(),decoder=new TextDecoder();
  let bytes=0,text='';
  try{
    while(true){
      const {done,value}=await reader.read();if(done)break;
      bytes+=value.byteLength;
      if(bytes>maxBodyBytes){void reader.cancel().catch(()=>{});throw Object.assign(new Error('body-limit'),{code:'body-limit'});}
      text+=decoder.decode(value,{stream:true});
    }
    return text+decoder.decode();
  }finally{reader.releaseLock();}
}

/** Verify routing, public V4 assets and anonymous denial without accepting redirects. */
export async function verifyV4Deployment({origin,fetchImpl=fetch,basePath='/dashboard/onboarding-v4'}={}){
  let target;
  try{
    target=new URL(origin);
    if(!['https:','http:'].includes(target.protocol)||target.username||target.password||target.search||target.hash||target.pathname!=='/'
      ||typeof basePath!=='string'||!/^\/[a-zA-Z0-9/_-]+$/.test(basePath))return inputFailure();
    basePath=basePath.replace(/\/$/,'');
  }catch{return inputFailure();}
  const descriptors=[
    {name:'config.sso',route:'/api/config',status:200,mimes:['application/json'],type:'config'},
    {name:'routing.index',route:'/',status:200,mimes:['text/html'],type:'index'},
    ...['app.js','context.js'].map(asset=>({name:'assets.'+asset,route:'/'+asset,status:200,mimes:['text/javascript','application/javascript'],type:'asset'})),
    {name:'assets.styles.css',route:'/styles.css',status:200,mimes:['text/css'],type:'asset'},
    ...['access','cases'].map(resource=>({name:'private-auth.'+resource,route:'/api/'+resource,status:401,mimes:['application/json'],type:'private'}))
  ];
  const checks=await Promise.all(descriptors.map(async descriptor=>{
    let status=null;
    const check=(ok,detail)=>result(descriptor.name,ok,status,detail);
    try{
      const response=await fetchImpl(target.origin+basePath+descriptor.route,{
        method:'GET',redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(timeoutMs)
      });
      status=response.status;
      // Never inspect an OAuth body or an unexpectedly public private document.
      if(status!==descriptor.status){
        if(response.body)void response.body.cancel().catch(()=>{});
        return check(false,status>=300&&status<400?'La ruta redirige; no demuestra una publicación V4.':
          descriptor.type==='private'?'El endpoint privado no devuelve el 401 esperado.':'La ruta pública no devuelve HTTP 200.');
      }
      const mime=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
      if(!descriptor.mimes.includes(mime)){
        if(response.body)void response.body.cancel().catch(()=>{});
        return check(false,'El tipo de contenido no corresponde al recurso esperado.');
      }
      const text=await boundedText(response);
      if(descriptor.type==='config'||descriptor.type==='private'){
        let data;try{data=JSON.parse(text);}catch{return check(false,'La respuesta no contiene JSON válido.');}
        if(!data||typeof data!=='object'||Array.isArray(data))return check(false,'La respuesta no contiene el objeto JSON esperado.');
        if(descriptor.type==='config'&&(data.authMode!=='sso'||data.basePath!==basePath))return check(false,'La configuración no identifica V4 en modo SSO y en la ruta esperada.');
        if(descriptor.type==='private'&&data.error?.code!=='authentication')return check(false,'El JSON 401 no identifica el rechazo de autenticación de V4.');
        return check(true,descriptor.type==='config'?'Configuración V4 y modo SSO verificados.':'Acceso anónimo rechazado con HTTP 401 y código authentication.');
      }
      if(descriptor.type==='index')return /<title>\s*Equipo\s*·\s*MobilityApps\s+V4\s*<\/title>/i.test(text)
        ?check(true,'HTML de V4 identificado por su título.')
        :check(false,'El HTML no contiene el marcador de la interfaz V4.');
      if(!text.trim()||looksLikeHtml(text))return check(false,'El asset está vacío o contiene una página HTML de sustitución.');
      return check(true,'Asset disponible con contenido y MIME compatibles.');
    }catch(error){
      return check(false,error?.code==='body-limit'?'La respuesta supera el límite de lectura de 512 KiB.':
        ['TimeoutError','AbortError'].includes(error?.name)?'La consulta excedió su tiempo de espera.':'No se pudo consultar o leer el recurso.');
    }
  }));
  return {ok:checks.every(check=>check.ok),checks};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2);
  let origin=defaultOrigin,valid=true;
  if(args.length===2&&args[0]==='--origin')origin=args[1];
  else if(args.length===1&&args[0].startsWith('--origin='))origin=args[0].slice('--origin='.length);
  else if(args.length)valid=false;
  const report=valid?await verifyV4Deployment({origin}):inputFailure();
  console.log(JSON.stringify(report,null,2));
  if(!report.ok)process.exitCode=1;
}
