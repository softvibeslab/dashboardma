import test from 'node:test';
import assert from 'node:assert/strict';
import {buildGuide,parseAzureInput,createRateLimiter,isImportCommand} from '../src/onboarding-v4/guide.js';

// Historia: work/stories/2026-12-02-onboarding-v4-guia-inicio.md (BR-01, BR-03, BR-04, BR-07).
const item=(type,caseId,at,extra={})=>({type,caseId,caseTitle:'Caso '+caseId,tab:'context',text:type+' '+caseId,at,...extra});

test('guide_suggestions_follow_priority_and_limits (BR-01)',()=>{
 const guide=buildGuide({needsAreas:true,items:[
  item('proposal','C9','2026-12-02T10:00:00Z'),
  item('owned','C3','2026-12-02T09:00:00Z'),
  item('criterion','C2','2026-12-02T08:00:00Z'),
  item('question','C1','2026-12-01T08:00:00Z'),
  item('question','C5','2026-12-02T11:00:00Z'),
  item('decision','C4','2026-12-02T07:00:00Z'),
 ]});
 assert.deepEqual(guide.suggestions.map(s=>s.type+':'+(s.caseId||'')),['areas:','question:C5','question:C1','criterion:C2','decision:C4'],'priority, then most recent first, max 5');
 assert.deepEqual(guide.counts,{areas:1,blockingQuestions:2,criteriaToReview:1,decisions:1,ownedWithBlockers:1,proposals:1,total:7});
 assert.equal(guide.idle,false);
 const idle=buildGuide({needsAreas:false,items:[]});
 assert.equal(idle.idle,true);assert.deepEqual(idle.suggestions,[]);assert.equal(idle.counts.total,0);
 assert.throws(()=>buildGuide({needsAreas:false,items:[item('unknown','C1','2026-12-02T00:00:00Z')]}),/tipo/i);
});

test('parseAzureInput reads ids, both link formats of the configured project, titles; rejects foreign and invalid (BR-03)',()=>{
 const config={organization:'OrgEjemplo',project:'ProyectoEjemplo'};
 assert.deepEqual(parseAzureInput(' 901 ',config),{kind:'id',id:901});
 assert.deepEqual(parseAzureInput('https://dev.azure.com/OrgEjemplo/ProyectoEjemplo/_workitems/edit/901',config),{kind:'link',id:901});
 assert.deepEqual(parseAzureInput('https://dev.azure.com/orgejemplo/proyectoejemplo/_workitems/edit/901/',config),{kind:'link',id:901},'case-insensitive');
 assert.deepEqual(parseAzureInput('https://orgejemplo.visualstudio.com/ProyectoEjemplo/_workitems/edit/902',config),{kind:'link',id:902});
 assert.deepEqual(parseAzureInput('https://dev.azure.com/OrgEjemplo/Proyecto%20Ejemplo/_workitems/edit/7',{organization:'OrgEjemplo',project:'Proyecto Ejemplo'}),{kind:'link',id:7},'encoded project');
 assert.deepEqual(parseAzureInput('https://dev.azure.com/OtraOrg/OtroProyecto/_workitems/edit/5',config),{kind:'foreign'});
 assert.deepEqual(parseAzureInput('https://dev.azure.com/OrgEjemplo/OtroProyecto/_workitems/edit/5',config),{kind:'foreign'});
 assert.deepEqual(parseAzureInput('sintética',config),{kind:'title',query:'sintética'});
 for(const bad of ['0','a','',' ','x'.repeat(121),null,42])assert.deepEqual(parseAzureInput(bad,config),{kind:'invalid'},String(bad));
});

test('isImportCommand recognizes explicit confirmations only (BR-04)',()=>{
 for(const yes of ['importar','Importar','importa',' sí ','si','Sí.','importar!'])assert.equal(isImportCommand(yes),true,yes);
 for(const no of ['importar 901','no','quizás importar','buscar','',null])assert.equal(isImportCommand(no),false,String(no));
});

test('createRateLimiter allows 10 per minute per actor (BR-07)',()=>{
 let now=0;const limiter=createRateLimiter({limit:10,windowMs:60000,now:()=>now});
 for(let i=0;i<10;i++)assert.equal(limiter.allow('ana'),true);
 assert.equal(limiter.allow('ana'),false,'11th in window');
 assert.equal(limiter.allow('bruno'),true,'per actor');
 now=60001;assert.equal(limiter.allow('ana'),true,'window slides');
});

test('browser isImportCommand matches the server rule (BR-04)',async()=>{
 const {isImportCommand:client}=await import('../public/onboarding-v4/guide.js');
 for(const text of ['importar','Importar','importa',' sí ','si','Sí.','importar!','importar 901','no','quizás importar','buscar','',null])assert.equal(client(text),isImportCommand(text),String(text));
});
