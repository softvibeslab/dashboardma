import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {mkdtemp,writeFile,rm,mkdir,chmod,access} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createV4ServerFromEnv} from '../src/onboarding-v4/server.js';

// PR #2 review (cubic P1): the published People directory is mounted read-only in deployment
// (deploy/onboarding-v4-people-directory.override.yml), so the guest audit log must land on a
// writable path (the case-store dataDir by default, V4_GUEST_AUDIT_FILE to override) or every
// redemption fails while awaiting the audit write.
test('guest redemption audits to the writable dataDir when the published directory is read-only',async t=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'v4-guest-audit-'));
 const derived=path.join(dir,'derived'),dataDir=path.join(dir,'v4-data');
 await mkdir(derived);await mkdir(dataDir);
 t.after(async()=>{await chmod(derived,0o755);await rm(dir,{recursive:true,force:true});});
 const guestActorId='guest:'+randomUUID(),token='synthetic-audit-path-token-0123456789abcdef01234567';
 await writeFile(path.join(derived,'team-directory.json'),JSON.stringify({schema:'onboarding.v4.team-directory.v2',revision:1,areas:[{id:'qa',name:'QA'}],externalActors:[{actorId:guestActorId,name:'Elena Externa'}],memberships:[{actorId:guestActorId,primaryAreaId:'qa',areaIds:['qa']}]}));
 await writeFile(path.join(derived,'guest-access.json'),JSON.stringify({schema:'onboarding.v4.guest-access.v1',invites:[{actorId:guestActorId,name:'Elena Externa',tokenHash:createHash('sha256').update(token).digest('hex'),expiresAt:new Date(Date.now()+6*24*3600*1000).toISOString()}]}));
 await chmod(derived,0o555); // reproduce the :ro mount of the published directory
 const server=await createV4ServerFromEnv({SESSION_SECRET:'synthetic-audit-secret',V4_TEAM_DIRECTORY_FILE:path.join(derived,'team-directory.json'),V4_DATA_DIR:dataDir});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(()=>new Promise(r=>{server.closeAllConnections();server.close(r);}));
 const origin='http://127.0.0.1:'+server.address().port;
 const response=await fetch(origin+'/dashboard/onboarding-v4/api/guest/session',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token})});
 assert.equal(response.status,200,'redemption must survive a read-only published directory');
 await access(path.join(dataDir,'guest-audit.jsonl'));
 await assert.rejects(access(path.join(derived,'guest-audit.jsonl')),'audit never targets the read-only published directory');
});
