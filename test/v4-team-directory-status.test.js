import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rename,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHmac} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import * as directory from '../src/onboarding-v4/team-directory.js';

test('team directory status uses exact SSO identity, reveals only revision/hash, and consumes atomic updates',async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'v4-team-status-')),file=path.join(root,'team.json'),dataDir=path.join(root,'data'),secret='synthetic-status-session-secret';
 const data={schema:'onboarding.v4.team-directory.v1',revision:4,areas:[{id:'qa',name:'PRIVATE_SYNTHETIC_AREA'}],memberships:[{actorId:'synthetic-member',primaryAreaId:'qa',areaIds:['qa']}]};
 await writeFile(file,JSON.stringify(data));
 const server=createV4Server({dataDir,authMode:'sso',sessionSecret:secret,users:[{id:'synthetic-member',tid:'synthetic-tenant',oid:'synthetic-object',name:'PRIVATE_SYNTHETIC_NAME',roles:[]}],teamDirectory:new directory.TeamDirectory({filePath:file})});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));await server.questions.ready;
 t.after(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(root,{recursive:true,force:true});});
 const url=`http://127.0.0.1:${server.address().port}/dashboard/onboarding-v4/api/team-directory-status`;
 const cookie=(claims={})=>{const body=Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+600,tid:'synthetic-tenant',oid:'synthetic-object',...claims})).toString('base64url');return 'ma_ct_session='+body+'.'+createHmac('sha256',secret).update(body).digest('base64url');};
 assert.equal((await fetch(url)).status,401);assert.equal((await fetch(url,{headers:{cookie:cookie({oid:'unassigned-object'})}})).status,403);
 const response=await fetch(url,{headers:{cookie:cookie()}});assert.equal(response.status,200);const first=await response.json();assert.deepEqual(Object.keys(first).sort(),['contentHash','revision']);assert.equal(first.revision,4);assert.match(first.contentHash,/^[a-f0-9]{64}$/);assert.equal(first.contentHash,directory.teamDirectoryHash(data));assert.doesNotMatch(JSON.stringify(first),/PRIVATE|synthetic-member/);
 data.revision++;data.areas[0].active=false;const pending=path.join(root,'next.json');await writeFile(pending,JSON.stringify(data));await rename(pending,file);
 const next=await fetch(url,{headers:{cookie:cookie()}}).then(r=>r.json());assert.equal(next.revision,5);assert.notEqual(next.contentHash,first.contentHash);assert.equal(next.contentHash,directory.teamDirectoryHash(data));
 assert.deepEqual(await readdir(path.join(dataDir,'cases')).catch(e=>e.code==='ENOENT'?[]:Promise.reject(e)),[]);
 data.areas[0].active=true;await writeFile(pending,JSON.stringify(data));await rename(pending,file);assert.equal((await fetch(url,{headers:{cookie:cookie()}})).status,503);
});
