import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHmac,randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {caseWithAzure} from './v4-discovery-fixture.js';

// Feature 2026-12-04-v4-accesos-reportes · DS-01..DS-03 (sintéticos). Tenant y dominio de prueba.
export const TENANT='00000000-0000-4000-8000-000000000001';
export const SECRET='synthetic-report-access-session-secret';
const oid=n=>`00000000-0000-4000-8000-0000000000${n}`;
export const people={
 ba:{id:'ba',name:'Analista sintético',email:'ba@example.test',roles:['editor'],tid:TENANT,oid:oid('0a')},
 admin:{id:'admin',name:'Administración sintética',email:'admin@example.test',roles:['editor'],tid:TENANT,oid:oid('0b')},
 coord:{id:'coord',name:'Coordinación sintética',email:'coord@example.test',roles:['editor','coordinator'],tid:TENANT,oid:oid('0c')},
 'editor-v4':{id:'editor-v4',name:'Edición sintética',email:'editor@example.test',roles:['editor'],tid:TENANT,oid:oid('0d')},
 autorizada:{id:'autorizada',name:'Persona autorizada sintética',email:'autorizada@example.test',roles:['editor'],tid:TENANT,oid:oid('0e')}
};
export const outsiders={
 'org-sin-v4':{tid:TENANT,oid:oid('1a'),name:'Persona de la organización',email:'persona@Example.test'},
 invitado:{tid:TENANT,oid:oid('1b'),name:'Invitado externo',email:'invitado@externo.test'},
 'otro-tenant':{tid:'00000000-0000-4000-8000-000000000099',oid:oid('1c'),name:'Otro tenant',email:'otro@example.test'}
};
export const sessionCookie=who=>{const p=people[who]||outsiders[who];const body=Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+600,tid:p.tid,oid:p.oid,name:p.name,email:p.email})).toString('base64url');return 'ma_ct_session='+body+'.'+createHmac('sha256',SECRET).update(body).digest('base64url');};

export function secondCase(){const s=caseWithAzure();const snap=s.sourceSnapshots[0].snapshot;snap.root={...snap.root,id:3676,fields:{...snap.root.fields,'System.Title':'Rutas de reparto'}};s.title=s.functional.title='Rutas de reparto';s.sourceSnapshots[0].id='AZ-3676-r2-synthetic';return s;}

export async function reportAccessServer(t,{orgTenantId=TENANT,orgDomains=['example.test']}={}){
 const dir=await mkdtemp(path.join(tmpdir(),'v4-report-access-')),dataDir=path.join(dir,'data');
 const store=new CaseStore({dataDir}),r1=caseWithAzure(),r2=secondCase();await store.write(r1);await store.write(r2);
 const server=createV4Server({dataDir,users:Object.values(people),authMode:'sso',sessionSecret:SECRET,adminAllowlist:['admin'],reportAccess:{tenantId:orgTenantId,domains:orgDomains}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,api=origin+'/dashboard/onboarding-v4/api';
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});});
 const as=(who,route,{method='GET',body}={})=>fetch(route.startsWith('http')?route:api+route,{method,redirect:'manual',headers:{...(who?{cookie:sessionCookie(who)}:{}),origin,...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const publish=async id=>{await as('ba',`/cases/${id}/discovery-report`,{method:'POST',body:{clientRequestId:randomUUID()}});for(let i=0;i<200;i++){const {report}=await (await as('ba',`/cases/${id}/discovery-report`)).json();if(report?.status==='published')return report;await new Promise(r=>setTimeout(r,25));}throw Error('report not published');};
 const one=await publish(r1.id),two=await publish(r2.id);
 return {dir,dataDir,origin,api,as,r1,r2,reports:{one,two}};
}
