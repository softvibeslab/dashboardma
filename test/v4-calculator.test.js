import test from 'node:test';
import assert from 'node:assert/strict';
const {calculateDevelopmentEstimate}=await import('../src/onboarding-v4/calculator.js').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
const row=(id,o,m,p,status='unconfirmed',hours=null,reason='')=>({id,taskId:id,areaId:'frontend',requirementApproval:'pending',optimisticHours:o,mostLikelyHours:m,pessimisticHours:p,unitTestingRate:'0.10',dependencyAdjustment:{status,hours,reason},basis:'human-estimate',sourceRefs:[],assumptions:[]});
const calc=(rows,options={})=>{assert.equal(typeof calculateDevelopmentEstimate,'function','exact PERT calculator must exist');return calculateDevelopmentEstimate(rows,{functionalVersion:1,functionalHash:'synthetic',preparedBy:'ba',...options});};
test('PERT uses unrounded rational arithmetic and no automatic 5 percent',()=>{
 const r=calc([row('A','1.00','2.00','4.00'),row('B','2','5','9'),row('C','0.25','0.75','1.75')]);
 assert.deepEqual(r.results.map(x=>[x.pertHours,x.unitTestingHours,x.subtotalHours,x.totalHours]),[['2.17','0.22','2.38',null],['5.17','0.52','5.68',null],['0.83','0.08','0.92',null]]);
 assert.equal(r.results[0].exact.subtotal.numerator,'143');assert.equal(r.results[0].exact.subtotal.denominator,'60');
 assert.equal(r.totals.subtotalHours,'8.98');assert.equal(r.totals.totalHours,null);assert.equal(r.totals.pendingAdjustmentCount,3);
});
test('PERT rounds half up only for display and sums exact rows',()=>{
 const r=calc([row('A','0.05','0.05','0.05','not-applicable',null,'Sin dependencia.'),row('B','0.05','0.05','0.05','not-applicable',null,'Sin dependencia.')]);
 assert.equal(r.results[0].unitTestingHours,'0.01');assert.equal(r.results[0].subtotalHours,'0.06');assert.equal(r.totals.totalHours,'0.11');
});
test('PERT distinguishes missing values, explicit zero and manual dependency adjustment',()=>{
 const r=calc([row('A',null,null,null),row('B','0','0','0','not-applicable',null,'No requiere esfuerzo.'),row('C','1','2','4','confirmed-hours','0.50','Dependencia revisada.')]);
 assert.equal(r.results[0].subtotalHours,null);assert.equal(r.results[1].totalHours,'0.00');assert.equal(r.results[2].totalHours,'2.88');assert.equal(r.totals.complete,false);
 assert.equal(r.totals.totalHours,null);assert.ok(!Object.hasOwn(r,'endDate'));
});
test('PERT rejects invalid decimals, order, factors and silent dependency assumptions',()=>{
 for(const value of ['-1','NaN','1e2','1,2','1.001','1000001'])assert.throws(()=>calc([row('A',value,'2','4')]),e=>e.code==='invalid-estimate');
 assert.throws(()=>calc([row('A','3','2','4')]),e=>e.code==='invalid-estimate');
 assert.throws(()=>calc([{...row('A','1','2','4'),unitTestingRate:'0.15'}]),e=>e.code==='invalid-estimate');
 assert.throws(()=>calc([row('A','1','2','4','not-applicable',null,'')]),e=>e.code==='invalid-estimate');
 assert.throws(()=>calc([row('A','1','2','4')],{explicitUnitTestingTaskIds:['test-task']}),e=>e.code==='unit-testing-overlap');
});
test('requirement approval does not change base PERT arithmetic',()=>{
 const a=calc([row('A','1','2','4')]),b=calc([{...row('A','1','2','4'),requirementApproval:'approved'}]);
 assert.deepEqual(a.results,b.results);assert.equal(a.totals.approvedSubtotalHours,'0.00');assert.equal(b.totals.approvedSubtotalHours,'2.38');
});
