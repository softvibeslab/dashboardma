import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {validateTeamDirectory,teamDirectoryHash,areaProfile} from '../src/onboarding-v4/team-directory.js';
import {GuestAccess,validateGuestAccess} from '../src/onboarding-v4/guest-access.js';

const areas=[{id:'qa',name:'QA'}];
const guestId='guest:11111111-1111-4111-8111-111111111111';
const hashOf=token=>createHash('sha256').update(token).digest('hex');
const futureIso=(ms=3600000)=>new Date(Date.now()+ms).toISOString();

// T05a · ADR-001: el prefijo guest: solo es válido en v2 y declarado en externalActors.
test('directory v2 accepts declared guest actors while v1 and undeclared guests fail closed',()=>{
 const v2={schema:'onboarding.v4.team-directory.v2',revision:1,areas,externalActors:[{actorId:guestId,name:'Elena Externa'}],memberships:[{actorId:guestId,primaryAreaId:'qa',areaIds:['qa']}]};
 const valid=validateTeamDirectory(v2);
 assert.deepEqual(areaProfile(valid,guestId),{primaryAreaId:'qa',areaIds:['qa']});
 assert.throws(()=>validateTeamDirectory({...v2,schema:'onboarding.v4.team-directory.v1'}),/configuración válida/);
 assert.throws(()=>validateTeamDirectory({...v2,externalActors:[]}),/configuración válida/);
 assert.throws(()=>validateTeamDirectory({...v2,externalActors:[{actorId:'not-guest',name:'X'}]}),/configuración válida/);
 assert.throws(()=>validateTeamDirectory({...v2,externalActors:[{actorId:guestId,name:'Elena',email:'x@x.invalid'}]}),/configuración válida/);
 const v1={schema:'onboarding.v4.team-directory.v1',revision:1,areas,memberships:[]};
 assert.equal(teamDirectoryHash({...v1,schema:'onboarding.v4.team-directory.v2',externalActors:[]}),teamDirectoryHash(v1));
 assert.notEqual(teamDirectoryHash(valid),teamDirectoryHash({...v1,memberships:v2.memberships.filter(()=>false)}));
});

// T05b · REQ-005/006: canje por hash en reposo con vigencia; causas indistinguibles (null).
test('guest access redeems a valid token by hash and returns null for absent, expired or revoked links',async t=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'v4-guest-access-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const filePath=path.join(dir,'guest-access.json');
 const access=new GuestAccess({filePath,sessionSecret:'synthetic-guest-secret'});
 assert.deepEqual((await access.load()).invites,[],'missing file acts as no invites');
 assert.equal(await access.redeem('missing-token-of-reasonable-length'),null);
 const token='synthetic-token-0123456789abcdef0123456789abcdef';
 await writeFile(filePath,JSON.stringify({schema:'onboarding.v4.guest-access.v1',invites:[{actorId:guestId,name:'Elena Externa',tokenHash:hashOf(token),expiresAt:futureIso()}]}));
 const invite=await access.redeem(token);
 assert.equal(invite.actorId,guestId);
 assert.equal(invite.name,'Elena Externa');
 assert.equal(await access.redeem(token.slice(0,-1)+'X'),null,'wrong token');
 assert.equal(await access.redeem(''),null);
 await writeFile(filePath,JSON.stringify({schema:'onboarding.v4.guest-access.v1',invites:[{actorId:guestId,name:'Elena Externa',tokenHash:hashOf(token),expiresAt:new Date(Date.now()-1000).toISOString()}]}));
 assert.equal(await access.redeem(token),null,'expired link');
 await writeFile(filePath,JSON.stringify({schema:'onboarding.v4.guest-access.v1',invites:[]}));
 assert.equal(await access.redeem(token),null,'revoked link');
 assert.throws(()=>validateGuestAccess({schema:'otra-cosa',invites:[]}));
 assert.throws(()=>validateGuestAccess({schema:'onboarding.v4.guest-access.v1',invites:[{actorId:guestId,name:'X',tokenHash:'corto',expiresAt:futureIso()}]}));
});

// T05c · AC-08/D-08: la sesión firmada se re-verifica contra el archivo vigente en cada uso.
test('guest sessions are signed, tamper-proof and die immediately on renewal, revocation or expiry',async t=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'v4-guest-session-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const filePath=path.join(dir,'guest-access.json');
 const token='synthetic-token-0123456789abcdef0123456789abcdef';
 const write=invites=>writeFile(filePath,JSON.stringify({schema:'onboarding.v4.guest-access.v1',invites}));
 await write([{actorId:guestId,name:'Elena Externa',tokenHash:hashOf(token),expiresAt:futureIso()}]);
 const access=new GuestAccess({filePath,sessionSecret:'synthetic-guest-secret'});
 const invite=await access.redeem(token);
 const session=access.issueSession(invite);
 assert.ok(session.cookieValue.includes('.'));
 assert.ok(session.maxAge>0&&session.maxAge<=7*24*3600);
 assert.ok(!session.cookieValue.includes(token),'cookie never embeds the raw token');
 const verified=await access.verifySession(session.cookieValue);
 assert.equal(verified.actorId,guestId);
 assert.equal(verified.name,'Elena Externa');
 // Manipulación: firma inválida.
 assert.equal(await access.verifySession(session.cookieValue.slice(0,-2)+'zz'),null);
 // Otro secreto no valida.
 assert.equal(await new GuestAccess({filePath,sessionSecret:'otro-secreto'}).verifySession(session.cookieValue),null);
 // Renovación: el hash cambió y la sesión anterior muere.
 await write([{actorId:guestId,name:'Elena Externa',tokenHash:hashOf('otro-token-9876543210fedcba9876543210fedcba'),expiresAt:futureIso()}]);
 assert.equal(await access.verifySession(session.cookieValue),null,'renewed link kills prior sessions');
 // Revocación/desactivación: invite ausente.
 await write([{actorId:guestId,name:'Elena Externa',tokenHash:hashOf(token),expiresAt:futureIso()}]);
 assert.ok(await access.verifySession(session.cookieValue));
 await write([]);
 assert.equal(await access.verifySession(session.cookieValue),null,'revocation is immediate');
 // Expiración del invite vigente.
 await write([{actorId:guestId,name:'Elena Externa',tokenHash:hashOf(token),expiresAt:new Date(Date.now()-1000).toISOString()}]);
 assert.equal(await access.verifySession(session.cookieValue),null,'expiry is enforced per request');
 // Auditoría JSONL sin token.
 await access.audit({event:'redeem-invalid',ip:'127.0.0.1'});
 await access.audit({event:'scope-denied',actorId:guestId,route:'/api/cases'});
 const lines=(await readFile(path.join(dir,'guest-audit.jsonl'),'utf8')).trim().split('\n').map(l=>JSON.parse(l));
 assert.equal(lines.length,2);
 assert.equal(lines[1].event,'scope-denied');
 assert.ok(lines.every(l=>typeof l.at==='string'));
 assert.ok(!JSON.stringify(lines).includes(token));
});
