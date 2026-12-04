import test from 'node:test';
import assert from 'node:assert/strict';
import {AzureConnections} from '../src/onboarding-v4/azure-connections.js';
import {buildAzureRegistry} from '../scripts/v4-azure-registry.mjs';

// FTD 2026-12-04-v4-azure-multiorg: registro privado multi-organización sin exponer tokens.
const TOKEN_A='synthetic-token-a-not-real',TOKEN_B='synthetic-token-b-not-real';
const identities=[{id:'zeta',tid:'t',oid:'o1',roles:['editor']},{id:'alfa',tid:'t',oid:'o2',roles:['qa']}];
const orgs=[{id:'mobilityappsinc',organization:'https://dev.azure.com/MobilityAppsInc',secretRef:'V4_AZURE_PAT_MOBILITYAPPSINC'},{id:'mobileappsamerica',organization:'https://dev.azure.com/MobileappsAmerica',secretRef:'V4_AZURE_PAT_MOBILEAPPSAMERICA'}];
const env={V4_AZURE_PAT_MOBILITYAPPSINC:TOKEN_A,V4_AZURE_PAT_MOBILEAPPSAMERICA:TOKEN_B};
function fakeAzure({status={}}={}){
 const calls=[];
 const pages={'https://dev.azure.com/mobilityappsinc':[[{name:'Portal'},{name:'App Movil'}],[{name:'Datos'}]],'https://dev.azure.com/mobileappsamerica':[[{name:'agileNestCorp'}]]};
 const fetcher=async(url,options={})=>{const u=new URL(url);calls.push({url:u,auth:options.headers?.authorization});const org=`${u.origin}/${u.pathname.split('/')[1].toLowerCase()}`;
  if(status[org])return new Response('{}',{status:status[org]});
  const page=Number(u.searchParams.get('continuationToken')||0),list=pages[org];
  return new Response(JSON.stringify({count:list[page].length,value:list[page]}),{status:200,headers:page+1<list.length?{'x-ms-continuationtoken':String(page+1)}:{}});};
 return {fetcher,calls};
}

test('builds a valid multi-org registry with every project, all V4 readers and the legacy default',async()=>{
 const {fetcher,calls}=fakeAzure();
 const registry=await buildAzureRegistry({organizations:orgs,env,identities,legacyDefault:{organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp'},revision:1,fetcher});
 assert.doesNotThrow(()=>new AzureConnections({registry,connectorFactory:()=>null}));
 assert.equal(registry.schema,'onboarding.v4.azure-connections.v1');
 assert.deepEqual(registry.legacyDefault,{connectionId:'mobileappsamerica',project:'agileNestCorp'});
 const one=registry.connections.find(c=>c.id==='mobilityappsinc');
 assert.deepEqual(one.projects.map(p=>p.project),['App Movil','Datos','Portal']);
 assert.deepEqual(one.readerActorIds,['alfa','zeta']);
 assert.ok(one.projects.every(p=>p.readerActorIds.join()==='alfa,zeta'&&p.writerActorIds.length===0));
 assert.deepEqual(one.writerActorIds,[]);
 assert.equal(one.secretRef,'V4_AZURE_PAT_MOBILITYAPPSINC');
 assert.equal(one.enabled,true);
 // Paginación seguida y credencial enviada solo como cabecera Basic a dev.azure.com.
 assert.equal(calls.filter(c=>c.url.pathname.toLowerCase().startsWith('/mobilityappsinc/')).length,2);
 assert.ok(calls.every(c=>c.url.origin==='https://dev.azure.com'&&c.url.pathname.endsWith('/_apis/projects')));
 assert.equal(calls[0].auth,'Basic '+Buffer.from(':'+TOKEN_A).toString('base64'));
 const text=JSON.stringify(registry);
 assert.doesNotMatch(text,/synthetic-token/);
});

test('missing or rejected tokens and a missing default project fail without leaking the token',async()=>{
 const base={organizations:orgs,identities,legacyDefault:{organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp'},revision:1};
 await assert.rejects(buildAzureRegistry({...base,env:{V4_AZURE_PAT_MOBILEAPPSAMERICA:TOKEN_B},fetcher:fakeAzure().fetcher}),e=>/V4_AZURE_PAT_MOBILITYAPPSINC/.test(e.message)&&!/synthetic-token/.test(e.message));
 await assert.rejects(buildAzureRegistry({...base,env,fetcher:fakeAzure({status:{'https://dev.azure.com/mobileappsamerica':401}}).fetcher}),e=>/rechaz/i.test(e.message)&&/MobileappsAmerica/i.test(e.message)&&!/synthetic-token/.test(e.message));
 await assert.rejects(buildAzureRegistry({...base,env,legacyDefault:{organization:'https://dev.azure.com/MobileappsAmerica',project:'NoExiste'},fetcher:fakeAzure().fetcher}),e=>/NoExiste/.test(e.message));
 await assert.rejects(buildAzureRegistry({...base,env,identities:[],fetcher:fakeAzure().fetcher}),e=>/identidades/i.test(e.message));
});
