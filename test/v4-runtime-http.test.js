import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createHmac,randomUUID} from 'node:crypto';
import * as module from '../src/onboarding-v4/server.js';

test('V4 explicit runtime inheritance uses existing signed identities and keeps V3 state intact',async t=>{
 assert.equal(typeof module.createV4ServerFromEnv,'function','V4 needs explicit runtime inheritance wiring');
 const dir=await mkdtemp(path.join(tmpdir(),'v4-inherit-http-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const usersFile=path.join(dir,'roles.json'),v3Data=path.join(dir,'v3-state.json'),secret='synthetic-inherited-session-secret';
 await writeFile(usersFile,JSON.stringify([{id:'person',name:'Integrante sintético',tid:'t',oid:'o',roles:['editor','coordinator']}]));
 await writeFile(v3Data,'{"sentinel":"unchanged"}');
 const env={V4_INHERIT_V3:'true',V3_IDENTITY_ROLES_FILE:usersFile,V3_AUTH_MODE:'local-review',V3_DATA_FILE:v3Data,V3_BASE_PATH:'/dashboard/onboarding-v3',V3_PORT:'4193',V3_PUBLIC_ORIGIN:'https://workspace.example.test',SESSION_SECRET:secret,V4_DATA_DIR:path.join(dir,'v4')};
 const server=await module.createV4ServerFromEnv(env);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve);}));
 const url=`http://127.0.0.1:${server.address().port}/dashboard/onboarding-v4`;
 const config=await (await fetch(url+'/api/config')).json();assert.equal(config.authMode,'sso');assert.equal(config.basePath,'/dashboard/onboarding-v4');
 assert.equal((await fetch(url+'/api/cases')).status,401);
 const claims=Buffer.from(JSON.stringify({tid:'t',oid:'o',exp:Math.floor(Date.now()/1000)+600})).toString('base64url');
 const cookie='ma_ct_session='+claims+'.'+createHmac('sha256',secret).update(claims).digest('base64url');
 const access=await (await fetch(url+'/api/access',{headers:{cookie}})).json();assert.equal(access.actor.id,'person');assert.deepEqual(access.actor.roles,['editor','coordinator']);assert.equal(access.identities.length,1);
 assert.ok(!JSON.stringify(access).includes(secret));
 const created=await fetch(url+'/api/cases',{method:'POST',headers:{cookie,origin:env.V3_PUBLIC_ORIGIN,'content-type':'application/json'},body:JSON.stringify({title:'Expediente sintético heredado',clientRequestId:randomUUID()})});assert.equal(created.status,201);
 assert.equal(await readFile(v3Data,'utf8'),'{"sentinel":"unchanged"}');
 assert.equal((await fetch(url+'/api/login',{method:'POST',headers:{origin:env.V3_PUBLIC_ORIGIN,'content-type':'application/json'},body:JSON.stringify({token:'synthetic-v3-review-token'})})).status,403);
});

test('V4 runtime inheritance fails closed without a configured corporate identity file',async()=>{
 assert.equal(typeof module.createV4ServerFromEnv,'function','V4 needs explicit runtime inheritance wiring');
 await assert.rejects(()=>module.createV4ServerFromEnv({V4_INHERIT_V3:'true',SESSION_SECRET:'synthetic-session-secret'}),/identidad|identity|roles/i);
});

test('V4 configuration preflight rejects identities the running server would reject and redacts secrets',async t=>{
 const {execFile}=await import('node:child_process');const {promisify}=await import('node:util');const execute=promisify(execFile);
 const dir=await mkdtemp(path.join(tmpdir(),'v4-preflight-'));t.after(()=>rm(dir,{recursive:true,force:true}));const file=path.join(dir,'roles.json');
 await writeFile(file,JSON.stringify([{id:'fixture',tid:'t',oid:'o',roles:['unknown-role']}]));
 let exit=0,stdout='';try{({stdout}=await execute(process.execPath,['src/onboarding-v4/server.js','--inherit-v3','--check-config'],{env:{PATH:process.env.PATH,V3_IDENTITY_ROLES_FILE:file,SESSION_SECRET:'synthetic-must-not-be-printed'},cwd:path.resolve(import.meta.dirname,'..')}));}catch(error){exit=error.code;stdout=error.stdout;}
 assert.equal(exit,1,'Preflight must use the same identity validation as the running server');assert.ok(!stdout.includes('synthetic-must-not-be-printed'));
 const result=JSON.parse(stdout);assert.equal(result.ssoConfigured,false);assert.equal(result.runtimeValid,false);
});
