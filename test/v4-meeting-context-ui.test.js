import test from 'node:test';import assert from 'node:assert/strict';
import {handleContextRoutes} from '../src/onboarding-v4/context-routes.js';
const ui=await import('../public/onboarding-v4/context-profile-ui.js').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
test('CTX routes delegate profile findings and explicit partial promotion',async()=>{
 const calls=[],service={promote:async(...args)=>{calls.push(['promote',args]);return {ok:true};}},profileService={project:async()=>({profile:null}),save:async()=>({profile:{version:1}})},findingsService={project:async()=>({findings:[]}),review:async()=>({finding:{status:'dismissed'}})};
 for(const [method,tail]of [['GET','/context/profile'],['POST','/context/profile'],['GET','/context/findings'],['POST','/context/findings/review'],['POST','/context/files/abcdef/promote']]){let output;const handled=await handleContextRoutes({req:{method},res:{},url:new URL('https://example.test'+tail),id:'synthetic',tail,actor:{id:'actor'},service,profileService,findingsService,send:(_res,status,value)=>{output={status,value};},parseBody:async()=>({synthetic:true})});assert.equal(handled,true,tail+' must be routed');assert.equal(output.status,200);}
 assert.equal(calls[0][1][2],'file');
});
test('CTX UI escapes declared labels and distinguishes stale or absent analysis',()=>{
 assert.equal(typeof ui.renderContextProfile,'function');assert.equal(typeof ui.renderContextFindings,'function');
 const html=ui.renderContextProfile({profile:{relationship:'prospect',engagement:'presales',purpose:'adaptation',productLabel:'<script>injection</script>'},permissions:{canEdit:true},warnings:[{message:'Falta evidencia'}]},{sources:[]});assert.match(html,/&lt;script&gt;/);assert.match(html,/Guardar contexto/);assert.match(html,/Falta evidencia/);assert.match(html,/Adaptar producto/);
 assert.match(ui.renderContextFindings({diagnosisId:null,current:false,findings:[]},{}),/Analiza el contexto/);assert.match(ui.renderContextFindings({diagnosisId:'synthetic',current:false,findings:[]},{}),/anterior/i);assert.doesNotMatch(ui.renderContextFindings({diagnosisId:null,current:false,findings:[]},{}),/Sin contradicciones/);
});

test('CTX source UI shows pending candidate separately and asks before partial promotion',async()=>{
 const {renderContextFiles}=await import('../public/onboarding-v4/context-files-ui.js');const source={id:'FILE-synthetic-v1',kind:'file',version:1,name:'Reglas',status:'ready',selected:true},file={id:'synthetic',activeVersion:1,pendingVersion:2,versions:[{version:1,sourceId:source.id,status:'ready'},{version:2,sourceId:'FILE-synthetic-v2',status:'partial',fragmentCount:1,extractedHash:'synthetic',coverage:{limitations:['Lectura incompleta']}}]};const html=renderContextFiles({sources:[source],files:[file]},{canEdit:true});assert.match(html,/v2/);assert.match(html,/Aceptar versión parcial/);assert.match(html,/data-context-promote/);
});

test('CTX profile renderer respects existing CSP without inline style attributes',()=>{assert.doesNotMatch(ui.renderContextProfile({profile:null,permissions:{canEdit:true}},{sources:[]}),/\sstyle=/);});
