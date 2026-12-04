import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createHmac,randomUUID} from 'node:crypto';
import {createV4ServerFromEnv} from '../src/onboarding-v4/server.js';
import {resolveV4Runtime} from '../src/onboarding-v4/runtime-config.js';

// Feature 2026-12-04-v4-accesos-reportes · T04 (BR-02): la organización se configura en privado; sin ella, fallo seguro.
const TENANT='00000000-0000-4000-8000-000000000001',SECRET='synthetic-report-access-env-secret';
const cookie=claims=>{const b=Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+600,...claims})).toString('base64url');return 'ma_ct_session='+b+'.'+createHmac('sha256',SECRET).update(b).digest('base64url');};

test('runtime reads V4_ORG_TENANT_ID and V4_ORG_EMAIL_DOMAINS',()=>{
 assert.deepEqual(resolveV4Runtime({V4_ORG_TENANT_ID:TENANT,V4_ORG_EMAIL_DOMAINS:' Example.test, @otra.test ,'}).orgAccess,{tenantId:TENANT,domains:['example.test','otra.test']});
 assert.deepEqual(resolveV4Runtime({}).orgAccess,{tenantId:'',domains:[]});
});

async function boot(t,extra){
 const dir=await mkdtemp(path.join(tmpdir(),'v4-report-access-env-'));t.after(()=>rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100}));
 const usersFile=path.join(dir,'roles.json');await writeFile(usersFile,JSON.stringify([{id:'ba',name:'Analista sintético',tid:TENANT,oid:'00000000-0000-4000-8000-00000000000a',roles:['editor']}]));
 const server=await createV4ServerFromEnv({V4_IDENTITY_ROLES_FILE:usersFile,SESSION_SECRET:SECRET,V4_DATA_DIR:path.join(dir,'v4'),V4_PUBLIC_ORIGIN:'https://workspace.example.test',...extra});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>{server.closeAllConnections();server.close(r);}));
 const origin=`http://127.0.0.1:${server.address().port}`,api=origin+'/dashboard/onboarding-v4/api',ba=cookie({tid:TENANT,oid:'00000000-0000-4000-8000-00000000000a'});
 const headers={cookie:ba,origin:'https://workspace.example.test','content-type':'application/json'};
 const {case:created}=await (await fetch(api+'/cases',{method:'POST',headers,body:JSON.stringify({title:'Expediente sintético',clientRequestId:randomUUID()})})).json();
 await fetch(`${api}/cases/${created.id}/discovery-report`,{method:'POST',headers,body:JSON.stringify({clientRequestId:randomUUID()})});
 for(let i=0;i<200;i++){const {report}=await (await fetch(`${api}/cases/${created.id}/discovery-report`,{headers:{cookie:ba}})).json();if(report?.status==='published')break;await new Promise(r=>setTimeout(r,25));}
 return {reportUrl:`${origin}/dashboard/enrich/cases/${created.id}/`};
}
const orgReader=cookie({tid:TENANT,oid:'00000000-0000-4000-8000-0000000001aa',name:'Persona de la organización',email:'persona@example.test'});

test('server from env lets organization accounts read when configured',async t=>{
 const f=await boot(t,{V4_ORG_TENANT_ID:TENANT,V4_ORG_EMAIL_DOMAINS:'example.test'});
 assert.equal((await fetch(f.reportUrl,{headers:{cookie:orgReader},redirect:'manual'})).status,200);
});

test('server from env without organization config keeps reports to V4 identities',async t=>{
 const f=await boot(t,{});
 assert.equal((await fetch(f.reportUrl,{headers:{cookie:orgReader},redirect:'manual'})).status,403);
});
