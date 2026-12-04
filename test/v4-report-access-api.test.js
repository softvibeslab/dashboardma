import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {reportAccessServer} from '../test-support/v4-report-access-fixture.js';

// Feature 2026-12-04-v4-accesos-reportes · T02 (ESC-04, ESC-05; AC-06..09, AC-12).

test('panel list and detail are for admins and coordinators only and never expose emails',async t=>{
 const f=await reportAccessServer(t);
 for(const who of ['admin','coord']){
  const r=await f.as(who,'/report-access');assert.equal(r.status,200,who);const text=await r.text();assert.doesNotMatch(text,/@/);
  const {reports}=JSON.parse(text);assert.equal(reports.length,2);
  const one=reports.find(x=>x.caseId===f.r1.id);
  assert.equal(one.azureId,3675);assert.equal(one.title,'Exhibición de productos');assert.equal(one.url,'/dashboard/enrich/3675/');
  assert.deepEqual(one.policy,{mode:'org',count:0,revision:0});assert.equal(one.activeShares,0);assert.ok(one.version>=1);assert.ok(one.publishedAt);
 }
 for(const who of ['editor-v4','autorizada','ba']){assert.equal((await f.as(who,'/report-access')).status,403,who);assert.equal((await f.as(who,`/report-access/${f.r1.id}`)).status,403,who);}
 const detail=await f.as('coord',`/report-access/${f.r1.id}`);assert.equal(detail.status,200);const body=await detail.text();assert.doesNotMatch(body,/@/);
 const d=JSON.parse(body);assert.equal(d.policy.mode,'org');assert.deepEqual(d.history,[]);
 assert.ok(d.people.some(p=>p.id==='autorizada'&&p.name==='Persona autorizada sintética'));assert.ok(d.people.every(p=>Object.keys(p).sort().join()==='id,name'));
 const access=await (await f.as('coord','/access')).json();assert.equal(access.permissions.canManageReports,true);
 assert.equal((await (await f.as('editor-v4','/access')).json()).permissions.canManageReports,false);
 assert.equal((await f.as('admin',`/report-access/${randomUUID()}`)).status,404);
});

test('changing a policy applies immediately, records history and rejects stale revisions and unknown people',async t=>{
 const f=await reportAccessServer(t);
 const save=(who,body)=>f.as(who,`/report-access/${f.r1.id}`,{method:'POST',body});
 const ok=await save('coord',{mode:'restricted',actorIds:['autorizada'],expectedRevision:0});assert.equal(ok.status,200);
 assert.deepEqual((await ok.json()).policy.actorIds,['autorizada']);
 assert.equal((await f.as('org-sin-v4',f.origin+'/dashboard/enrich/3675/')).status,403);
 assert.equal((await f.as('autorizada',f.origin+'/dashboard/enrich/3675/')).status,200);
 const stale=await save('admin',{mode:'org',actorIds:[],expectedRevision:0});assert.equal(stale.status,409);const conflict=await stale.json();assert.equal(conflict.error.code,'access-conflict');assert.equal(conflict.currentRevision,1);
 assert.equal((await save('admin',{mode:'restricted',actorIds:['no-existe'],expectedRevision:1})).status,400);
 assert.equal((await save('admin',{mode:'restricted',actorIds:['autorizada','autorizada'],expectedRevision:1})).status,400);
 assert.equal((await save('admin',{mode:'org',actorIds:[],expectedRevision:1,extra:true})).status,400);
 assert.equal((await save('editor-v4',{mode:'org',actorIds:[],expectedRevision:1})).status,403);
 const back=await save('admin',{mode:'org',actorIds:[],expectedRevision:1});assert.equal(back.status,200);
 assert.equal((await f.as('org-sin-v4',f.origin+'/dashboard/enrich/3675/')).status,200);
 const {history,policy}=await (await f.as('admin',`/report-access/${f.r1.id}`)).json();
 assert.equal(policy.revision,2);assert.equal(history.length,2);
 assert.equal(history[0].actor.name,'Administración sintética');assert.deepEqual(history[0].before,{mode:'restricted',actorIds:['autorizada']});assert.deepEqual(history[0].after,{mode:'org',actorIds:[]});
 assert.equal(history[1].actor.name,'Coordinación sintética');assert.ok(history[1].at);
 const list=await (await f.as('admin','/report-access')).json();assert.deepEqual(list.reports.find(x=>x.caseId===f.r1.id).policy,{mode:'org',count:0,revision:2});
});

test('admins and coordinators create, list and revoke external links from the panel',async t=>{
 const f=await reportAccessServer(t);
 // Sin relación con el caso ni lista privada de quienes comparten: basta ser coordinador (Q-05).
 const created=await f.as('coord',`/report-access/${f.r1.id}/shares`,{method:'POST',body:{clientRequestId:randomUUID(),days:7}});
 assert.equal(created.status,201);const {share,url}=await created.json();
 assert.match(url,/\/dashboard\/onboarding-v4\/compartido\/[A-Za-z0-9_-]{43}$/);
 const page=await fetch(f.origin+new URL(url,f.origin).pathname);assert.equal(page.status,200);assert.match(await page.text(),/Exhibición de productos/);
 const listed=await (await f.as('admin',`/report-access/${f.r1.id}/shares`)).json();assert.equal(listed.shares[0].status,'active');assert.equal(listed.canShare,true);
 assert.equal((await (await f.as('admin','/report-access')).json()).reports.find(x=>x.caseId===f.r1.id).activeShares,1);
 assert.equal((await f.as('editor-v4',`/report-access/${f.r1.id}/shares`,{method:'POST',body:{clientRequestId:randomUUID(),days:7}})).status,403);
 const revoked=await f.as('admin',`/report-access/${f.r1.id}/shares/${share.id}/revoke`,{method:'POST',body:{clientRequestId:randomUUID()}});assert.equal(revoked.status,200);
 assert.equal((await fetch(f.origin+new URL(url,f.origin).pathname)).status,410,'ADR-013: revocado = 410');
});

// TRUST 5 hallazgo 1 (T05): la lista privada para compartir no salta la política del reporte.
test('a listed sharer outside a restricted report cannot create an external link for it',async t=>{
 const f=await reportAccessServer(t);
 const {mkdir,writeFile}=await import('node:fs/promises');const path=await import('node:path');
 await mkdir(path.join(f.dataDir,'discovery-shares'),{recursive:true});
 await writeFile(path.join(f.dataDir,'discovery-shares','access.json'),JSON.stringify({schema:'onboarding.v4.discovery-share-access.v1',sharers:['ba','autorizada']}));
 assert.equal((await f.as('admin',`/report-access/${f.r2.id}`,{method:'POST',body:{mode:'restricted',actorIds:['autorizada'],expectedRevision:0}})).status,200);
 const outside=await f.as('ba',`/cases/${f.r2.id}/discovery-shares`,{method:'POST',body:{clientRequestId:randomUUID(),days:7}});
 assert.equal(outside.status,403,'ba no ve el reporte restringido y no puede sacarlo por link');
 // Con relación al caso y ahora dentro de la lista restringida, conserva el permiso de compartir.
 assert.equal((await f.as('admin',`/report-access/${f.r2.id}`,{method:'POST',body:{mode:'restricted',actorIds:['autorizada','ba'],expectedRevision:1}})).status,200);
 const inside=await f.as('ba',`/cases/${f.r2.id}/discovery-shares`,{method:'POST',body:{clientRequestId:randomUUID(),days:7}});
 assert.equal(inside.status,201);
});
