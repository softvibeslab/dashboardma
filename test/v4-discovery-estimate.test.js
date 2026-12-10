import test from 'node:test';
import assert from 'node:assert/strict';

const {buildDiscoveryEstimate,routeEnrichQuestion}=await import('../src/onboarding-v4/discovery-estimate.js').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
const ready=()=>{assert.equal(typeof buildDiscoveryEstimate,'function');assert.equal(typeof routeEnrichQuestion,'function');};

const side=(o,m,p)=>({o,m,p});
const story=(id,aprobado,front,back)=>({id,titulo:id,aprobado,front,back,dependsOn:[]});

test('front and back use their own PERT and keep the five percent when the other side is missing',()=>{
 ready();
 const estimate=buildDiscoveryEstimate({
  storyId:'HU 4850',
  stories:[
   story('A','Sí',side('1.00','2.00','4.00'),side(null,null,null)),
   story('B','No',side('8','8','8'),side('8','8','8')),
   story('C','Sí',side('6','6','6'),side(null,null,null)),
   story('D','Sí',side('8','8','8'),side('2','2','2')),
  ],
 });
 const row=id=>estimate.stories.find(s=>s.id===id);
 assert.equal(row('D').back.unitTestingHours,'0.20');
 assert.notEqual(row('D').back.unitTestingHours,row('D').front.unitTestingHours);
 assert.equal(row('C').front.dependencyHours,'0.30');
 assert.equal(row('C').back.status,'pendiente');
 assert.equal(row('A').front.totalHours,'2.49');
 assert.equal(estimate.approvedHours,'20.89');
 assert.equal(estimate.label,'Propuesto IA');
 assert.deepEqual(estimate.capacity.weeks,[]);
 assert.equal(estimate.capacity.status,'pendiente');
 assert.equal(estimate.criticalPath.status,'pendiente');
 assert.equal(estimate.matrix.status,'pendiente');
 assert.equal(estimate.validation.vistoBueno,null);
});

test('the chat cites this report and does not invent a calendar or another case',()=>{
 const estimate=buildDiscoveryEstimate({
  storyId:'HU 4850',
  stories:[story('A','Sí',side('8','8','8'),side('2','2','2'))],
  criticality:[{id:'ESC-01',nivel:'critico'},{id:'ESC-02',nivel:'alto'},{id:'ESC-03',nivel:'medio'}],
  steps:[{id:'back-api',hours:'2.30',dependsOn:[]},{id:'front-ui',hours:'9.20',dependsOn:['back-api']}],
 });
 assert.equal(estimate.matrix.counts.critico,1);
 assert.equal(estimate.matrix.counts.alto,1);
 assert.equal(estimate.matrix.counts.medio,1);
 assert.deepEqual(estimate.criticalPath.steps,['back-api','front-ui']);
 const hours=routeEnrichQuestion(estimate.talk,'cuantas horas de front y back');
 assert.match(hours.text,/Propuesto IA/);
 assert.match(hours.text,/11\.50/);
 assert.ok(hours.cites.includes('Estimación PERT'));
 const calendar=routeEnrichQuestion(estimate.talk,'en que semana termina');
 assert.match(calendar.text,/pendiente/i);
 assert.doesNotMatch(calendar.text,/20\d\d-\d\d-\d\d/);
 const other=routeEnrichQuestion(estimate.talk,'que dice la HU 3567');
 assert.match(other.text,/HU 4850/);
 assert.doesNotMatch(other.text,/11\.50/);
 const gone=routeEnrichQuestion({...estimate.talk,deleted:true},'rearma el html');
 assert.match(gone.text,/eliminado/i);
 const one=routeEnrichQuestion(buildDiscoveryEstimate({storyId:'HU 4850',stories:[story('HU-01','Sí',side('8','8','8'),side('2','2','2'))]}).talk,'detalle de HU-01');
 assert.match(one.text,/9\.20/);
 assert.match(one.text,/2\.30/);
 assert.match(one.text,/Propuesto IA/);
 assert.ok(one.cites.includes('Estimación PERT'));
});
