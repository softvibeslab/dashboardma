import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const moduleAt=name=>import(pathToFileURL(path.join(process.cwd(),'src/onboarding-v4',name)));
const [{createCase,hash,functionalHash},{validateProposal}]=await Promise.all(['model.js','chat-contract.js'].map(moduleAt));
const actor={id:'synthetic-editor',authenticated:true,roles:['editor']};
const state=createCase({id:randomUUID(),title:'Synthetic request',actor,clientRequestId:randomUUID(),payloadHash:hash('create')});
state.functional.need='Synthetic business rules.';
state.functional.criteria=['a','b'].map(key=>({id:'AC-existing-'+key,text:'Existing criterion '+key,expectedOutcome:'Human review',sourceRefs:[],reviewerId:''}));
state.functional.scenarios=['a','b'].map(key=>({id:'SC-existing-'+key,criterionId:'AC-existing-'+key,preconditions:'Ready',steps:['Review'],expectedResult:'Reviewed',testData:'Synthetic',status:'planned'}));
state.functional.questions=['a','b'].map(key=>({id:'Q-existing-'+key,text:'Existing question '+key,blocking:true,ownerId:'',answer:'',rationale:''}));
const context={scope:{actorId:actor.id,caseId:state.id,projectId:null,clientId:null},functionalHash:functionalHash(state),manifest:{hash:hash('context'),sources:[{id:'synthetic-source',kind:'case-field',scope:'case',version:0,contentHash:hash(state.functional.need),locator:'functional.need',coverage:'complete'}]}};
const before=hash(state),cases=[];
const operation=(field,op,value,targetId)=>({field,op,value,...(targetId?{targetId}:{}),evidenceRefs:['synthetic-source'],explanation:'Synthetic evidence.'});
const validate=operations=>validateProposal({summary:'Synthetic proposal',operations,citations:['synthetic-source']},{state,actor,context,sessionId:randomUUID()});
const accept=(name,operations)=>{const result=validate(operations);assert.equal(result.operations.length,operations.length);cases.push({name,result:'accepted'});return result;};
const reject=(name,operations)=>{assert.throws(()=>validate(operations),error=>error.code==='invalid-output');cases.push({name,result:'rejected'});};
const rules=['Synthetic rule one','Synthetic rule two','Synthetic rule three'];
const batched=accept('one array for all proposed list items',[operation('businessRules','append',rules)]);
assert.deepEqual(batched.operations[0].value,rules);
reject('three append operations on one simple-list field',rules.map(rule=>operation('businessRules','append',[rule])));
reject('set and append on the same simple-list field',[operation('businessRules','set',[rules[0]]),operation('businessRules','append',[rules[1]])]);
reject('repeated scalar field',[operation('need','set','First need'),operation('need','set','Second need')]);
const kinds=[
 ['criteria','AC-existing-',key=>({text:'Criterion '+key,expectedOutcome:'Reviewed',sourceRefs:[]})],
 ['scenarios','SC-existing-',key=>({criterionRef:{criterionId:'AC-existing-a'},preconditions:'Ready',steps:['Step '+key],expectedResult:'Reviewed',testData:'Simulado IA'})],
 ['questions','Q-existing-',key=>({text:'Question '+key+'?',blocking:true})]
];
for(const [field,prefix,value]of kinds){
 const added=accept(field+': multiple new rows',['a','b'].map(key=>operation(field,'append',value(key))));
 assert.equal(new Set(added.operations.map(op=>op.rowId)).size,2);
 accept(field+': distinct existing rows',['a','b'].map(key=>operation(field,'set',value(key),prefix+key)));
 reject(field+': repeated existing row',['a','b'].map(key=>operation(field,'set',value(key),prefix+'a')));
}
assert.equal(hash(state),before);
console.log(JSON.stringify({status:'PASS',checks:cases.length,caseObjectUnchanged:true,inferences:0,writes:0,cases},null,2));
