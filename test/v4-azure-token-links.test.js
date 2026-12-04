import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {tokenServer,cleanup} from '../test-support/v4-azure-token-fixture.js';

// Feature 2026-12-04-v4-formulario-tokens-azure · T01 (ESC-01, ESC-02, ESC-05 parte 2; AC-01..04, AC-13).
const CODE=/\/dashboard\/onboarding-v4\/azure-token\/([A-Za-z0-9_-]{43})$/;
const create=(f,who,body)=>f.as(who,'/admin/azure-credentials/links',{method:'POST',body:{clientRequestId:randomUUID(),hours:48,organizations:['mobilityappsinc','mobileappsamerica'],...body}});

test('only V4 admins create, list and revoke token links; the link is shown once',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-'));await cleanup(t,dir);const f=await tokenServer(t,{dir});
 assert.equal((await create(f,'ba')).status,403);
 assert.equal((await f.as('ba','/admin/azure-credentials')).status,403);
 const r=await create(f,'admin');assert.equal(r.status,201);const {link,url}=await r.json();
 assert.match(url,CODE);assert.equal(link.status,'active');assert.deepEqual(link.organizations,['mobilityappsinc','mobileappsamerica']);
 const status=await (await f.as('admin','/admin/azure-credentials')).json();
 assert.equal(status.enabled,true);
 assert.deepEqual(status.organizations.map(o=>[o.id,o.state]),[['mobilityappsinc','missing'],['mobileappsamerica','legacy']]);
 assert.equal(status.links.length,1);assert.equal(status.links[0].status,'active');assert.equal(status.links[0].createdByName,'Administración sintética');
 assert.doesNotMatch(JSON.stringify(status),new RegExp(url.match(CODE)[1]),'el código no se vuelve a mostrar');
 for(const bad of [{hours:0},{hours:169},{organizations:[]},{organizations:['otra']}])assert.equal((await create(f,'admin',bad)).status,400,JSON.stringify(bad));
 const revoked=await f.as('admin',`/admin/azure-credentials/links/${link.id}/revoke`,{method:'POST',body:{clientRequestId:randomUUID()}});assert.equal(revoked.status,200);
 assert.equal((await (await f.as('admin','/admin/azure-credentials')).json()).links[0].status,'revoked');
});

test('public page shows instructions for a live link and the same unavailable answer otherwise',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-'));await cleanup(t,dir);const f=await tokenServer(t,{dir});
 const {url}=await (await create(f,'admin',{organizations:['mobilityappsinc']})).json();const code=url.match(CODE)[1];
 const page=await f.pub(code);assert.equal(page.status,200);
 assert.equal(page.headers.get('referrer-policy'),'no-referrer');assert.match(page.headers.get('x-robots-tag'),/noindex/);assert.match(page.headers.get('cache-control'),/no-store/);
 assert.match(await page.text(),/Conectar Azure DevOps con Onboarding V4/);
 const info=await (await f.pub(code,{suffix:'/info'})).json();
 assert.deepEqual(info.organizations,[{id:'mobilityappsinc',label:'MobilityAppsInc',url:'https://dev.azure.com/mobilityappsinc'}]);assert.ok(info.expiresAt);
 // Revocado, vencido (simulado con otro link de 1 h y reloj) e inexistente: misma respuesta.
 const other=(await (await create(f,'admin')).json());await f.as('admin',`/admin/azure-credentials/links/${other.link.id}/revoke`,{method:'POST',body:{clientRequestId:randomUUID()}});
 const expired=(await (await create(f,'admin',{hours:1})).json());f.credentials.now=()=>Date.now()+2*3600e3;
 const texts=[];
 for(const c of [other.url.match(CODE)[1],expired.url.match(CODE)[1],'A'.repeat(43)]){
  const r=await f.pub(c);assert.equal(r.status,404);texts.push(await r.text());
  assert.equal((await f.pub(c,{suffix:'/info'})).status,404);
  assert.equal((await f.pub(c,{method:'POST',body:{tokens:{mobilityappsinc:'synthetic-valid-token-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'}}})).status,404);
 }
 assert.ok(texts.every(x=>x===texts[0])&&/Este link ya no está disponible/.test(texts[0]),'misma página para todos los casos');
});

test('without V4_SECRETS_KEY the feature is unavailable and nothing is stored',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-'));await cleanup(t,dir);const f=await tokenServer(t,{dir,withKey:false});
 const status=await f.as('admin','/admin/azure-credentials');assert.equal(status.status,200);assert.equal((await status.json()).enabled,false);
 assert.equal((await create(f,'admin')).status,503);
 assert.equal((await f.pub('A'.repeat(43))).status,404);
});
