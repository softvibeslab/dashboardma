import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {tokenServer,cleanup,seedLegacyCase,allFilesText,TOKENS} from '../test-support/v4-azure-token-fixture.js';

// Feature 2026-12-04-v4-formulario-tokens-azure · T02 (ESC-03 pasos 1-3, ESC-04; AC-05..10, BR-03, BR-07..09).
const CODE=/azure-token\/([A-Za-z0-9_-]{43})$/;
const link=async(f,organizations=['mobilityappsinc','mobileappsamerica'])=>(await (await f.as('admin','/admin/azure-credentials/links',{method:'POST',body:{clientRequestId:randomUUID(),hours:48,organizations}})).json()).url.match(CODE)[1];
const submit=async(f,code,tokens)=>{const r=await f.pub(code,{method:'POST',body:{tokens}});return {status:r.status,text:await r.text()};};
const noTokens=(text,label)=>{for(const t of Object.values(TOKENS))assert.ok(!text.includes(t),`${label}: el token no debe aparecer en claro`);};

test('a valid token connects the organization without restart, keeps legacy cases and consumes the link',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-'));await cleanup(t,dir);const f=await tokenServer(t,{dir});
 const legacy=await seedLegacyCase(f.dataDir);
 const code=await link(f,['mobilityappsinc']);
 const saved=await submit(f,code,{mobilityappsinc:TOKENS.valid});assert.equal(saved.status,200,saved.text);noTokens(saved.text,'respuesta');
 const body=JSON.parse(saved.text);assert.equal(body.completed,true);
 assert.deepEqual(body.results,[{id:'mobilityappsinc',label:'MobilityAppsInc',status:'connected',projects:['App Movil','Datos','Portal']}]);
 // Sin reiniciar: la importación ofrece la organización nueva y conserva la de por defecto (BR-07).
 const registry=await (await f.as('ba','/azure/connections')).json();noTokens(JSON.stringify(registry),'conexiones');
 assert.deepEqual(registry.connections.map(c=>[c.id,c.projects.map(p=>p.project)]),[['mobilityappsinc',['App Movil','Datos','Portal']],['mobileappsamerica',['agileNestCorp']]]);
 assert.deepEqual(registry.legacyDefault,{connectionId:'mobileappsamerica',project:'agileNestCorp'});
 // AC-10: el caso ya importado de agileNestCorp sigue visible.
 assert.equal((await f.as('ba',`/cases/${legacy.id}`)).status,200);
 assert.ok((await (await f.as('ba','/cases')).json()).items.some(c=>c.id===legacy.id));
 // El conector usa el token guardado de la organización nueva (y el actual para agileNestCorp).
 const resolved=f.credentials.connections([{id:'ba'}]);assert.equal(resolved.connector({id:'ba'},{connectionId:'mobilityappsinc',project:'Portal',workItemId:1}).configured(),true);
 // AC-08: consumido.
 assert.equal((await f.pub(code)).status,404);assert.equal((await submit(f,code,{mobilityappsinc:TOKENS.valid})).status,404);
 const status=await (await f.as('admin','/admin/azure-credentials')).json();
 assert.deepEqual(status.organizations.map(o=>[o.id,o.state,o.projects?.length??0]),[['mobilityappsinc','connected',3],['mobileappsamerica','legacy',1]]);
 assert.equal(status.links[0].status,'used');
 // AC-09: nada en claro en el volumen.
 noTokens(await allFilesText(f.dataDir),'archivos');
});

test('rejected tokens explain the concrete error, store nothing and keep the link; five failures block it',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-'));await cleanup(t,dir);const f=await tokenServer(t,{dir});
 const code=await link(f);
 const cases=[[{mobilityappsinc:TOKENS.rejected},'mobilityappsinc','token-rejected'],[{mobilityappsinc:TOKENS.noProjects},'mobilityappsinc','no-project-permission'],[{mobilityappsinc:TOKENS.noWorkItems},'mobilityappsinc','no-work-items-permission'],[{mobileappsamerica:TOKENS.withoutRequired},'mobileappsamerica','missing-required-project']];
 for(const [tokens,id,expected] of cases){
  const r=await submit(f,code,tokens);assert.equal(r.status,200,r.text);noTokens(r.text,expected);
  const body=JSON.parse(r.text);assert.equal(body.completed,false);
  const result=body.results.find(x=>x.id===id);assert.equal(result.status,'error');assert.equal(result.code,expected);assert.ok(result.message.length>10);
 }
 // D-02: una caída de red no cuenta como intento.
 const network=JSON.parse((await submit(f,code,{mobilityappsinc:TOKENS.network})).text);assert.equal(network.results[0].code,'azure-unavailable');
 // Formato inválido: se rechaza sin llamar a Azure.
 const before=f.azure.calls.length;const bad=JSON.parse((await submit(f,code,{mobilityappsinc:'corto'})).text);assert.equal(bad.results[0].code,'invalid-token-format');assert.equal(f.azure.calls.length,before);
 const status=await (await f.as('admin','/admin/azure-credentials')).json();
 assert.equal(status.links[0].failedAttempts,5);assert.equal(status.links[0].status,'blocked');
 assert.deepEqual(status.organizations.map(o=>o.state),['missing','legacy'],'nada guardado');
 assert.equal((await f.pub(code)).status,404,'bloqueado al sexto');
 noTokens(await allFilesText(f.dataDir),'archivos');
});

test('an invalid replacement keeps the current token; a valid one replaces it (BR-09)',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-'));await cleanup(t,dir);const f=await tokenServer(t,{dir});
 // Envío mixto: uno válido consume el link (D-01); el inválido se informa.
 const mixed=JSON.parse((await submit(f,await link(f),{mobilityappsinc:TOKENS.valid,mobileappsamerica:TOKENS.rejected})).text);
 assert.deepEqual(mixed.results.map(r=>[r.id,r.status]),[['mobilityappsinc','connected'],['mobileappsamerica','error']]);assert.equal(mixed.completed,true);
 const first=(await (await f.as('admin','/admin/azure-credentials')).json()).organizations[0].validatedAt;
 const rejected=JSON.parse((await submit(f,await link(f,['mobilityappsinc']),{mobilityappsinc:TOKENS.noWorkItems})).text);assert.equal(rejected.results[0].status,'error');
 let status=await (await f.as('admin','/admin/azure-credentials')).json();assert.equal(status.organizations[0].state,'connected');assert.equal(status.organizations[0].validatedAt,first);
 const America=JSON.parse((await submit(f,await link(f,['mobileappsamerica']),{mobileappsamerica:TOKENS.validAmerica})).text);assert.deepEqual(America.results[0].projects,['agileNestCorp','Ventas']);
 status=await (await f.as('admin','/admin/azure-credentials')).json();assert.deepEqual(status.organizations.map(o=>o.state),['connected','connected']);
 const registry=await (await f.as('ba','/azure/connections')).json();assert.deepEqual(registry.connections.find(c=>c.id==='mobileappsamerica').projects.map(p=>p.project),['agileNestCorp','Ventas']);
 noTokens(await allFilesText(f.dataDir),'archivos');
});

test('concurrent submissions on the same link are refused while one is in flight',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-'));await cleanup(t,dir);
 let release;const gate=new Promise(r=>{release=r;});
 const {fakeAzure}=await import('../test-support/v4-azure-token-fixture.js');const base=fakeAzure();
 const azure={calls:base.calls,fetcher:async(...a)=>{await gate;return base.fetcher(...a);}};
 const f=await tokenServer(t,{dir,azure});const code=await link(f,['mobilityappsinc']);
 const first=submit(f,code,{mobilityappsinc:TOKENS.valid});await new Promise(r=>setTimeout(r,50));
 assert.equal((await submit(f,code,{mobilityappsinc:TOKENS.valid})).status,409);
 release();assert.equal((await first).status,200);
});
