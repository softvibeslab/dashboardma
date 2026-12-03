import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {azureContextSourceRecords} from '../src/onboarding-v4/context-state.js';
import {EcosystemService} from '../src/onboarding-v4/ecosystem-service.js';
import {ECOSYSTEM_STAGES} from '../src/onboarding-v4/ecosystem-contract.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {users,actor} from '../test-support/v4-fixture.js';

// FTD 2026-12-03-ftd-contexto-etapa-completo — la historia debe llegar completa y legible
// al contexto de cada etapa del ecosistema (informe E2E #3675 + caso real 795af1bf).
const LONG=(seed,chars)=>Array.from({length:Math.ceil(chars/60)},(_,i)=>`${seed} ${i}: detalle funcional con decisiones y datos de la historia.`).join(' ').slice(0,chars);

function snapshotRealista(){
 const html='<div>Como <b>promotor</b> quiero exhibir productos.<br>1. Dado un cat&aacute;logo, cuando filtro, entonces veo existencias.</div><p>2. Dado un pedido, cuando confirmo, entonces se notifica.</p>';
 return {organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',
  root:{id:3675,rev:2,fields:{'System.TeamProject':'agileNestCorp','System.Title':'Exhibición de productos',
   'System.Description':LONG('Descripción',2810),'Microsoft.VSTS.Common.AcceptanceCriteria':html},
   comments:{items:[1,2,3,4].map(i=>({id:17929450+i,version:1,text:LONG('Comentario '+i,1200)}))},
   attachments:[],relations:[]},children:[]};
}

function caseWith(snapshot){
 const state=createCase({id:randomUUID(),title:'Exhibición de productos',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 state.functional.title='Exhibición de productos';state.functional.need='Exhibir productos del catálogo en punto de venta.';
 state.sourceSnapshots=[{id:`AZ-3675-r2-${hash(snapshot).slice(0,12)}`,kind:'azure',version:1,sourceHash:hash(snapshot),retrievedAt:new Date().toISOString(),snapshot,sourceRefs:[]}];
 return state;
}

// A través del servicio real: es EcosystemService quien decide el presupuesto por etapa,
// y es exactamente ese presupuesto el que recortaba la historia en producción.
async function stageContext(t,state){
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-stage-ctx-')),store=new CaseStore({dataDir});
 await store.write(state);
 const directory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'}],memberships:[{actorId:'ba',areaIds:['qa'],primaryAreaId:'qa'}]};
 const method={metadata:()=>({schema:'ecosystem.methodology.v1',version:1,repository:'https://example.test/m',revision:'a'.repeat(40),bundleHash:'b'.repeat(64),resourceHashes:{}}),stageInstructions:s=>'Metodología sintética '+s,storySectionDefinitions:()=>[]};
 const service=new EcosystemService({caseStore:store,catalog:new KnowledgeCatalog(),profile:null,users,teamDirectory:new TeamDirectory({directory}),methodology:method,view:async s=>({case:s})});
 await service.ready;
 t.after(async()=>rm(dataDir,{recursive:true,force:true}));
 const job={methodology:method.metadata(),allowPartial:true,stages:[]};
 const {payload}=await service.payload(state,actor('ba'),job,ECOSYSTEM_STAGES[0],'run-synthetic');
 return payload.context;
}

test('stage_context_carries_full_story_without_omitting_azure_sources',async t=>{
 const snapshot=snapshotRealista(),state=caseWith(snapshot);
 const context=await stageContext(t,state);
 const byId=Object.fromEntries(context.sources.map(s=>[s.id.split(':').pop(),s]));
 const description=context.sources.find(s=>s.id.endsWith(':description'));
 assert.ok(description,'la descripción entra al contexto');
 assert.equal(description.coverage,'complete',`descripción completa, no recortada (quedó ${description.text.length} caracteres)`);
 assert.equal(description.text.length,2810,'los 2810 caracteres de la historia llegan a Hermes');
 const comments=context.sources.filter(s=>s.id.includes(':comment-'));
 assert.equal(comments.length,4,'los cuatro comentarios entran');
 for(const c of comments)assert.ok(c.text.length>=1000,`comentario con sustancia, no rebanada de 200 (quedó ${c.text.length})`);
 // Ninguna fuente azure del expediente puede quedar fuera del contexto de la etapa.
 const omitted=(context.coverage.omittedSourceIds||[]).filter(id=>id.startsWith('AZ-'));
 assert.deepEqual(omitted,[],'sin fuentes Azure omitidas');
 assert.ok(byId.acceptanceCriteria,'los criterios de Azure entran como fuente');
});

test('azure_rich_text_sources_arrive_as_readable_plain_text',()=>{
 const records=azureContextSourceRecords(caseWith(snapshotRealista()));
 const criteria=records.find(r=>r.id.endsWith(':acceptanceCriteria'));
 assert.ok(criteria,'fuente de criterios presente');
 assert.ok(!/[<>]/.test(criteria.text),`sin etiquetas HTML: ${criteria.text.slice(0,80)}`);
 assert.ok(criteria.text.includes('catálogo'),'entidades HTML decodificadas (&aacute;)');
 assert.ok(criteria.text.includes('promotor'),'el contenido del marcado se conserva');
 assert.ok(/1\. Dado[\s\S]*\n[\s\S]*2\. Dado/.test(criteria.text),'los bloques quedan en líneas separadas');
 assert.equal(criteria.contentHash,records.find(r=>r.id.endsWith(':acceptanceCriteria')).contentHash,'hash estable sobre el texto expuesto');
});
