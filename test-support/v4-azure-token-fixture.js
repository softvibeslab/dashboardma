import {mkdtemp,rm,readdir,readFile,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHmac,randomBytes} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {AzureCredentials} from '../src/onboarding-v4/azure-credentials.js';
import {caseWithAzure} from './v4-discovery-fixture.js';

// Feature 2026-12-04-v4-formulario-tokens-azure · DS-01 (identidades) y DS-02 (Azure simulado). Todo sintético.
export const TENANT='00000000-0000-4000-8000-000000000001',SECRET='synthetic-azure-token-session-secret';
const oid=n=>`00000000-0000-4000-8000-0000000000${n}`;
export const people={
 admin:{id:'admin',name:'Administración sintética',email:'admin@example.test',roles:['editor'],tid:TENANT,oid:oid('0b')},
 ba:{id:'ba',name:'Analista sintético',email:'ba@example.test',roles:['editor'],tid:TENANT,oid:oid('0a')},
 nueva:{id:'nueva',name:'Persona nueva sintética',email:'nueva@example.test',roles:['editor'],tid:TENANT,oid:oid('0c')}
};
export const TOKENS={
 valid:'synthetic-valid-token-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
 validAmerica:'synthetic-valid-token-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
 rejected:'synthetic-rejected-token-cccccccccccccccccccccccccc',
 noProjects:'synthetic-noprojects-token-dddddddddddddddddddddddd',
 noWorkItems:'synthetic-noworkitems-token-eeeeeeeeeeeeeeeeeeeeeeee',
 legacy:'synthetic-legacy-token-ffffffffffffffffffffffffffffff',
 // Extensión de DS-02 (solo datos de prueba): sin el proyecto obligatorio y caída de red (D-02).
 withoutRequired:'synthetic-withoutrequired-token-gggggggggggggggggg',
 network:'synthetic-network-token-hhhhhhhhhhhhhhhhhhhhhhhhhhhhh'
};
export const ORGANIZATIONS=[
 {id:'mobilityappsinc',label:'MobilityAppsInc',organization:'https://dev.azure.com/MobilityAppsInc'},
 {id:'mobileappsamerica',label:'MobileappsAmerica',organization:'https://dev.azure.com/MobileappsAmerica',requiredProject:'agileNestCorp'}
];
const PROJECTS={mobilityappsinc:['Portal','App Movil','Datos'],mobileappsamerica:['agileNestCorp','Ventas']};

export function fakeAzure(){
 const calls=[];
 const fetcher=async(url,options={})=>{
  const u=new URL(url),auth=String(options.headers?.authorization||options.headers?.Authorization||'');
  const token=auth.startsWith('Basic ')?Buffer.from(auth.slice(6),'base64').toString().replace(/^:/,''):'';
  calls.push({url:u.href,token});
  const [org,second]=u.pathname.split('/').slice(1).map(s=>decodeURIComponent(s).toLowerCase());
  if(u.hostname!=='dev.azure.com')throw Error('unexpected host');
  if(token===TOKENS.network)throw Object.assign(Error('connect ECONNRESET'),{code:'ECONNRESET'});
  if(token===TOKENS.rejected)return new Response('',{status:401});
  if(second==='_apis'){
   if(token===TOKENS.noProjects)return new Response('{}',{status:403});
   const names=token===TOKENS.withoutRequired?PROJECTS[org].filter(n=>n!=='agileNestCorp'):PROJECTS[org];
   return Response.json({count:names.length,value:names.map(name=>({name}))});
  }
  if(u.pathname.endsWith('/_apis/wit/workitemtypes')){if(token===TOKENS.noWorkItems)return new Response('{}',{status:403});return Response.json({count:1,value:[{name:'User Story'}]});}
  return new Response('{}',{status:404});
 };
 return {fetcher,calls};
}

export const sessionCookie=who=>{const p=people[who];const b=Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+600,tid:p.tid,oid:p.oid,name:p.name,email:p.email})).toString('base64url');return 'ma_ct_session='+b+'.'+createHmac('sha256',SECRET).update(b).digest('base64url');};

export async function tokenServer(t,{dir,key=randomBytes(32),users=[people.admin,people.ba],azure=fakeAzure(),withKey=true,publicOrigin='https://workspace.example.test'}={}){
 dir??=await mkdtemp(path.join(tmpdir(),'v4-azure-token-'));const dataDir=path.join(dir,'data');
 const credentials=new AzureCredentials({dataDir,key:withKey?key:null,organizations:ORGANIZATIONS,legacy:{connectionId:'mobileappsamerica',organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',token:TOKENS.legacy},fetcher:azure.fetcher});
 const server=createV4Server({dataDir,users,authMode:'sso',sessionSecret:SECRET,adminAllowlist:['admin'],publicOrigin,azureCredentials:credentials});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4',api=base+'/api';
 const close=async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));};
 t.after(close);
 const as=(who,route,{method='GET',body,headers={}}={})=>fetch(route.startsWith('http')?route:api+route,{method,redirect:'manual',headers:{...(who?{cookie:sessionCookie(who)}:{}),origin:'https://workspace.example.test',...(body?{'content-type':'application/json'}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})});
 const pub=(code,{method='GET',body,suffix=''}={})=>fetch(`${base}/azure-token/${code}${suffix}`,{method,redirect:'manual',headers:{origin:'https://workspace.example.test',...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 return {dir,dataDir,key,origin,base,api,as,pub,azure,close,credentials};
}
export async function cleanup(t,dir){t.after(()=>rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100}));}
export async function seedLegacyCase(dataDir){const state=caseWithAzure();await new CaseStore({dataDir}).write(state);return state;}
/** Todo el texto de los archivos bajo dir (para comprobar que ningún token queda en claro). */
export async function allFilesText(dir){let out='';const walk=async d=>{for(const name of await readdir(d)){const p=path.join(d,name);const s=await stat(p);if(s.isDirectory())await walk(p);else out+=await readFile(p,'latin1');}};await walk(dir);return out;}
