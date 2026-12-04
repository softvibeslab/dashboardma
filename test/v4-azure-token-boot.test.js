import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {tokenServer,cleanup,seedLegacyCase,fakeAzure,people,sessionCookie,SECRET,TOKENS} from '../test-support/v4-azure-token-fixture.js';
import {resolveV4Runtime} from '../src/onboarding-v4/runtime-config.js';
import {createV4ServerFromEnv} from '../src/onboarding-v4/server.js';

// Feature 2026-12-04-v4-formulario-tokens-azure · T03 (ESC-03 paso 4, ESC-05; AC-11, AC-12, AC-13, BR-04..06).
const CODE=/azure-token\/([A-Za-z0-9_-]{43})$/;
async function connect(f){
 const {url}=await (await f.as('admin','/admin/azure-credentials/links',{method:'POST',body:{clientRequestId:randomUUID(),hours:48,organizations:['mobilityappsinc']}})).json();
 const r=await f.pub(url.match(CODE)[1],{method:'POST',body:{tokens:{mobilityappsinc:TOKENS.valid}}});assert.equal(r.status,200);
}
const orgIds=async(f,who)=>(await (await f.as(who,'/azure/connections')).json()).connections.map(c=>c.id);

test('restart rebuilds the connection without calling Azure and recalculates readers for new identities',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-'));await cleanup(t,dir);const key=randomBytes(32);
 const first=await tokenServer(t,{dir,key});const legacy=await seedLegacyCase(first.dataDir);await connect(first);await first.close();
 const azure=fakeAzure();const second=await tokenServer(t,{dir,key,azure,users:[people.admin,people.ba,people.nueva]});
 assert.deepEqual(await orgIds(second,'ba'),['mobilityappsinc','mobileappsamerica']);
 assert.equal(azure.calls.length,0,'el arranque no llama a Azure');
 // AC-12: identidad dada de alta después del guardado.
 assert.deepEqual(await orgIds(second,'nueva'),['mobilityappsinc','mobileappsamerica']);
 // D-04: ver un caso concreto depende de la regla de proyecto/participación existente; aquí se verifica la lectura Azure.
 assert.equal((await second.as('ba',`/cases/${legacy.id}`)).status,200,'el caso importado sigue visible tras reiniciar');
 assert.equal((await (await second.as('admin','/admin/azure-credentials')).json()).organizations[0].state,'connected');
});

test('a different key marks stored tokens unreadable without breaking V4',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-'));await cleanup(t,dir);
 const first=await tokenServer(t,{dir});await connect(first);await first.close();
 const other=await tokenServer(t,{dir,key:randomBytes(32)});
 const status=await (await other.as('admin','/admin/azure-credentials')).json();
 assert.deepEqual(status.organizations.map(o=>[o.id,o.state]),[['mobilityappsinc','unreadable'],['mobileappsamerica','legacy']]);
 assert.equal((await other.as('ba','/azure/connections')).status,200);
 assert.equal((await other.as('ba','/cases')).status,200);
});

test('runtime reads V4_SECRETS_KEY as 32 base64 bytes and refuses a malformed key',()=>{
 const key=randomBytes(32);
 assert.ok(resolveV4Runtime({V4_SECRETS_KEY:key.toString('base64')}).secretsKey.equals(key));
 assert.equal(resolveV4Runtime({}).secretsKey,null);
 assert.throws(()=>resolveV4Runtime({V4_SECRETS_KEY:'corta'}),/V4_SECRETS_KEY/);
});

test('createV4ServerFromEnv wires the token form with the private key and the current token as legacy',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-env-'));t.after(()=>rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100}));
 const usersFile=path.join(dir,'roles.json');await writeFile(usersFile,JSON.stringify([people.admin,people.ba].map(({email,...p})=>p)));
 const env={V4_IDENTITY_ROLES_FILE:usersFile,SESSION_SECRET:SECRET,V4_DATA_DIR:path.join(dir,'v4'),V4_PUBLIC_ORIGIN:'https://workspace.example.test',V4_ADMIN_ALLOWLIST:'admin',V4_AZURE_PAT:TOKENS.legacy};
 const boot=async extra=>{const server=await createV4ServerFromEnv({...env,...extra});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>{server.closeAllConnections();server.close(r);}));return `http://127.0.0.1:${server.address().port}/dashboard/onboarding-v4/api/admin/azure-credentials`;};
 const enabled=await (await fetch(await boot({V4_SECRETS_KEY:randomBytes(32).toString('base64')}),{headers:{cookie:sessionCookie('admin')}})).json();
 assert.equal(enabled.enabled,true);assert.deepEqual(enabled.organizations.map(o=>[o.id,o.state]),[['mobilityappsinc','missing'],['mobileappsamerica','legacy']]);
 const disabled=await (await fetch(await boot({}),{headers:{cookie:sessionCookie('admin')}})).json();assert.equal(disabled.enabled,false);
});

test('damaged credential files leave V4 running with the legacy connection (TRUST 5 F1)',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-'));await cleanup(t,dir);const key=randomBytes(32);
 const first=await tokenServer(t,{dir,key});await connect(first);await first.close();
 const {writeFile:write}=await import('node:fs/promises');
 await write(path.join(first.dataDir,'azure-credentials','credentials.json'),'{"schema":"onboarding.v4.azure-credentials.v1","organi');
 await write(path.join(first.dataDir,'azure-credentials','links.json'),'no es json');
 const second=await tokenServer(t,{dir,key});
 assert.equal((await second.as('ba','/cases')).status,200,'V4 sigue respondiendo');
 assert.equal((await second.as('ba','/azure/connections')).status,200);
 const status=await (await second.as('admin','/admin/azure-credentials')).json();
 assert.equal(status.storage,'unreadable');assert.deepEqual(status.organizations.map(o=>o.state),['missing','legacy']);
 // No se sobrescribe lo dañado: crear links queda bloqueado hasta revisar los archivos.
 assert.equal((await second.as('admin','/admin/azure-credentials/links',{method:'POST',body:{clientRequestId:randomUUID(),hours:48,organizations:['mobilityappsinc']}})).status,503);
});
