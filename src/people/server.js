import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {getSession} from '../auth.js';
import {PeopleStore,fail} from './store.js';
import {PeopleV4Directory} from './v4-directory.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const bases=['/dashboard/people','/dashboard/equipo'];
export function createPeopleServer({directoryFile,dataFile,users=[],sessionSecret,publicOrigin='',v4Directory}={}){
 if(!sessionSecret||!directoryFile||!dataFile)throw Error('People requiere sesión y rutas privadas explícitas.');
 const directory=async()=>{
  const raw=await readFile(directoryFile,'utf8');if(Buffer.byteLength(raw)>8*1024*1024)throw Error('source');const s=JSON.parse(raw);
  if(s.source!=='azure-devops-snapshot'||!Number.isFinite(Date.parse(s.syncedAt))||!Array.isArray(s.users)||s.users.length>10000||new Set(s.users.map(u=>u?.id)).size!==s.users.length||s.users.some(u=>!u||typeof u.id!=='string'||!u.id.trim()||u.id.length>500||typeof u.name!=='string'||u.name.length>300||typeof u.email!=='string'||u.email.length>300||!Array.isArray(u.projects)||u.projects.some(p=>typeof p!=='string'||p.length>200)))throw Error('source');
  return {source:s.source,syncedAt:s.syncedAt,coverage:'Identidades presentes en la copia Azure configurada; no garantiza todo el tenant ni sincronización en vivo.',users:s.users.map(u=>({id:u.id,name:u.name&&u.name!==u.id?u.name:'Nombre no disponible',email:u.email||'',projects:u.projects||[]}))};
 };
 const store=new PeopleStore(dataFile,{projection:v4Directory?new PeopleV4Directory(v4Directory):undefined});
 const body=async req=>{let raw='';for await(const c of req){raw+=c;if(Buffer.byteLength(raw)>65536)fail('Solicitud demasiado grande.',413);}try{return JSON.parse(raw);}catch{fail('JSON inválido.');}};
 const send=(res,status,value)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
 const server=http.createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
   const base=bases.find(b=>url.pathname===b||url.pathname.startsWith(b+'/'));if(!base)return send(res,404,{error:'Ruta no disponible.'});
   const p=url.pathname.slice(base.length)||'/',loginUrl='/dashboard/auth/login?returnTo='+encodeURIComponent(base+'/');
   if(req.method!=='GET'&&req.headers.origin!==(publicOrigin||`http://${req.headers.host}`))return send(res,403,{error:'Origen no permitido.'});
   if(p==='/api/health'&&req.method==='GET')return send(res,200,{ok:true,service:'people',schema:'people.v1'});
   if(p.startsWith('/api/')){
    let session;try{session=getSession(req,{enabled:true,sessionSecret});}catch{}
    if(!session?.tid||!session?.oid)return send(res,401,{error:'Inicia sesión corporativa para consultar personas.',loginUrl});
    // Autoservicio de áreas propias: autorizado por binding de sesión, sin roles de People.
    if(p==='/api/self'&&req.method==='GET')return send(res,200,await store.selfView(session,await directory()));
    if(p==='/api/self'&&req.method==='POST')return send(res,200,await store.selfAct(await body(req),session,await directory()));
    const u=users.find(u=>u.tid===session.tid&&u.oid===session.oid);if(!u||!u.roles?.length)return send(res,403,{error:'La cuenta no tiene acceso asignado al dashboard.'});
    const actor={id:u.id,name:session.name||u.name||'Nombre no disponible',email:session.email||u.email||'',roles:u.roles};
    if(p==='/api/state'&&req.method==='GET'){
     const source=await directory(),view=await store.view(source);
     return send(res,200,{directory:source,permissions:source.users.map(p=>{const linked=users.filter(u=>u.azureIdentityKey===p.id);return {id:p.id,mapped:linked.length===1,roles:linked.length===1?linked[0].roles:[]};}),...view,actor,canManage:u.roles.includes('coordinator'),catalogEndpoint:'/dashboard/onboarding-v2/api/people-catalog',catalogConsumerEndpoint:'/dashboard/onboarding-v3/api/classifications'});
    }
    if(p==='/api/action'&&req.method==='POST'){const next=await store.act(await body(req),actor,await directory(),{withProjection:true});return send(res,200,next);}
    if(p==='/api/v4/publish'&&req.method==='POST')return send(res,200,await store.retry(await body(req),actor,await directory()));
    return send(res,404,{error:'Ruta no disponible.'});
   }
   if(req.method!=='GET')return send(res,405,{error:'Método no permitido.'});
   const assets={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/styles.css':'styles.css'};
   if(!assets[p])return send(res,404,{error:'Ruta no disponible.'});
   const data=await readFile(path.join(root,base.endsWith('/equipo')?'public/equipo':'public/people',assets[p]));
   res.writeHead(200,{'content-type':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'text/html; charset=utf-8'});res.end(data);
  }catch(e){send(res,e.status||503,{error:e.status?e.message:'Fuente o almacenamiento privado no disponible. Recarga o solicita revisión al operador.'});}
 });
 server.ready=v4Directory?directory().then(source=>store.view(source)).catch(()=>null):Promise.resolve();
 return server;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const users=JSON.parse(await readFile(process.env.PEOPLE_ROLES_FILE,'utf8'));
 const hasProjection=['PEOPLE_V4_DIRECTORY_DIR','PEOPLE_V4_BINDINGS_FILE','PEOPLE_V4_IDENTITIES_FILE'].some(key=>process.env[key]);
 const v4Directory=hasProjection?{directoryDir:process.env.PEOPLE_V4_DIRECTORY_DIR,bindingsFile:process.env.PEOPLE_V4_BINDINGS_FILE,identitiesFile:process.env.PEOPLE_V4_IDENTITIES_FILE}:undefined;
 createPeopleServer({users,directoryFile:process.env.PEOPLE_DIRECTORY_FILE,dataFile:process.env.PEOPLE_DATA_FILE,sessionSecret:process.env.SESSION_SECRET,publicOrigin:process.env.PEOPLE_PUBLIC_ORIGIN,v4Directory}).listen(Number(process.env.PEOPLE_PORT||4195),process.env.PEOPLE_HOST||'127.0.0.1');
}
