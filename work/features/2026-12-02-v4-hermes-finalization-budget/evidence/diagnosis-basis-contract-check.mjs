import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {validateDiagnosisOutput}=await import(pathToFileURL(path.join(process.cwd(),'src/onboarding-v4/diagnosis-contract.js')));
const sources=['supported','hypothesis','pending'].map(basis=>({id:'synthetic-'+basis,kind:'derived-proposal',basis,coverage:'complete',decisionState:'incorporated-not-approved'}));
const context={manifest:{sources},coverage:{partial:false}},readSourceIds=sources.map(source=>source.id),options={context,readSourceIds,areas:[]},before=JSON.stringify(context),checks=[];
const output=(finding,answer)=>({status:'needs-answers',summary:'Confirmar las decisiones pendientes.',findings:finding?[finding]:[],questions:answer?[{text:'¿Se confirma el supuesto?',reason:'Requiere revisión humana.',areaId:null,blocking:true,sourceRefs:answer.sourceRefs,suggestedAnswer:answer}]:[]});
const finding=(kind,basis)=>({kind,text:'El detalle incorporado sigue pendiente de confirmación.',sourceRefs:['synthetic-'+basis]});
const answer=(basis,sourceBasis)=>({basis,text:'Propuesta para revisar antes de confirmar.',sourceRefs:['synthetic-'+sourceBasis]});
const check=(name,value,allowed)=>{const original=JSON.stringify(value);if(allowed)validateDiagnosisOutput(value,options);else assert.throws(()=>validateDiagnosisOutput(value,options),error=>error.code==='invalid-output');assert.equal(JSON.stringify(value),original);checks.push({name,result:allowed?'accepted':'rejected'});};
for(const basis of ['hypothesis','pending']){
 check('known cannot cite '+basis+' even to describe its status',output(finding('known',basis)),false);
 check('supported answer cannot cite '+basis,output(null,answer('supported',basis)),false);
 check('gap may describe confirmation missing from '+basis,output(finding('gap',basis)),true);
 check('hypothetical answer may cite '+basis,output(null,answer('hypothesis',basis)),true);
 check('contradiction may cite '+basis,output({...finding('contradiction',basis),sourceRefs:['synthetic-supported','synthetic-'+basis]}),true);
}
check('known may cite supported derived evidence',output({...finding('known','supported'),text:'La fuente sustenta el contenido descrito; su incorporación no aprueba el requerimiento.'}),true);
check('supported answer may cite supported derived evidence',output(null,answer('supported','supported')),true);
assert.equal(JSON.stringify(context),before);
console.log(JSON.stringify({status:'PASS',checks:checks.length,contextUnchanged:true,inferences:0,writes:0,cases:checks},null,2));
