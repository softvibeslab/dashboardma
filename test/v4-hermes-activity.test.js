import test from 'node:test';
import assert from 'node:assert/strict';
import * as chat from '../public/onboarding-v4/chat.js';
const create=()=>chat.createHermesActivity?.()||{begin(){},succeed(){},fail(){},observe(){},snapshot(){return {tasks:[]}},reset(){}};
const view=(id='a',questions=[])=>({case:{id,revision:4,functional:{need:'Original',questions},aiExecutions:[]},questionWorkspace:{jobs:[]}});
test('Hermes activity tracks accepted async work until its persisted terminal state',()=>{
 const a=create(),v=view(),token=a.begin('/cases/a/ai/generate',{method:'POST',body:{executionId:'e',purpose:'enrich'}},v);
 assert.equal(a.snapshot('a').status,'running');a.succeed(token,{execution:{executionId:'e',purpose:'enrich',status:'in-progress'}});
 assert.equal(a.snapshot('a').status,'running');v.case.aiExecutions=[{executionId:'e',purpose:'enrich',status:'completed'}];a.observe('a',v);
 assert.equal(a.snapshot('a').status,'completed');assert.match(a.snapshot('a').tasks.at(-1).summary,/revisar/);assert.doesNotMatch(a.snapshot('a').tasks.at(-1).summary,/guardad/);
 const serial=a.snapshot('a').tasks.at(-1).serial;a.observe('a',v);assert.equal(a.snapshot('a').tasks.at(-1).serial,serial,'polling does not reopen same result');
});
test('Hermes activity explains only persisted changed fields and newly added questions',()=>{
 const a=create(),before=view(),t=a.begin('/cases/a/ai/review-points/adopt',{method:'POST',body:{clientRequestId:'adopt'}},before),after=view('a',[{id:'Q1',text:'Nueva pregunta'}]);after.case.revision=5;after.case.functional.need='Nueva necesidad';a.succeed(t,after);
 const snapshot=a.snapshot('a');assert.equal(snapshot.status,'completed');assert.match(snapshot.tasks.at(-1).summary,/1 pregunta/);assert.match(snapshot.tasks.at(-1).summary,/Necesidad/);assert.match(snapshot.tasks.at(-1).summary,/5/);
});
test('Hermes activity isolates cases, ignores old results, and resets on identity changes',()=>{
 const a=create(),v=view();v.case.aiExecutions=[{executionId:'old',status:'completed'}];a.observe('a',v);assert.equal(a.snapshot('a').tasks.length,0);
 a.begin('/cases/a/diagnosis',{method:'POST',body:{clientRequestId:'d'}},v);assert.equal(a.snapshot('b').tasks.length,0);a.reset();assert.equal(a.snapshot('a').tasks.length,0);
});
test('Hermes activity distinguishes unknown network outcome, failure, cancelled and recovery',()=>{
 const a=create(),t=a.begin('/cases/a/ai/generate',{method:'POST',body:{executionId:'e',purpose:'summary'}},view());a.fail(t,Error('network'));
 assert.equal(a.snapshot('a').status,'unknown');a.observe('a',{case:{id:'a',aiExecutions:[{executionId:'e',purpose:'summary',status:'failed',code:'timeout'}]}});assert.equal(a.snapshot('a').status,'failed');
 const run=a.begin('/cases/a/chat/sessions/s/messages',{method:'POST',body:{clientRequestId:'m',questionId:'Q1'}},view());a.succeed(run,{run:{id:'r',status:'queued',questionId:'Q1'}});assert.equal(a.snapshot('a').status,'running');a.observe('a',{run:{id:'r',status:'cancelled'}});assert.equal(a.snapshot('a').tasks.at(-1).status,'cancelled');
});
test('one diagnostic graph job is not duplicated by the two projections',()=>{
 const a=create(),t=a.begin('/cases/a/context/analyze',{method:'POST',body:{clientRequestId:'map'}},view());a.succeed(t,{job:{id:'same',status:'queued'}});
 a.observe('a',{questionWorkspace:{jobs:[{id:'same',status:'in-progress',cause:'context-analyze'}]}});a.observe('a',{jobs:[{id:'same',kind:'analyze',status:'completed'}]});
 assert.equal(a.snapshot('a').tasks.length,1);assert.equal(a.snapshot('a').status,'completed');
});
test('a polling failure reports uncertainty and an observed result resolves it',()=>{
 const a=create(),v=view();v.case.aiExecutions=[{executionId:'e',purpose:'enrich',status:'in-progress'}];a.observe('a',v);a.unconfirmed?.('a');assert.equal(a.snapshot('a').status,'unknown');v.case.aiExecutions[0].status='completed';a.observe('a',v);assert.equal(a.snapshot('a').status,'completed');
});
test('late responses from a previous identity cannot repopulate activity',()=>{
 const a=create(),epoch=a.epoch,t=a.begin('/cases/a/ai/generate',{method:'POST',body:{executionId:'old-user'}},view());a.reset();a.succeed(t,{execution:{executionId:'old-user',status:'in-progress'}});a.observe('a',{run:{id:'old-run',status:'running'}},epoch);assert.equal(a.snapshot('a').tasks.length,0);
});
test('an older in-flight read cannot turn a finished task back into running',()=>{
 const a=create(),v=view();v.case.aiExecutions=[{executionId:'e',purpose:'enrich',status:'in-progress'}];a.observe('a',v);v.case.aiExecutions[0].status='completed';a.observe('a',v);v.case.aiExecutions[0].status='in-progress';a.observe('a',v);assert.equal(a.snapshot('a').status,'completed');
});
