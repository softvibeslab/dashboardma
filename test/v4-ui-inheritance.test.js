import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {renderCase} from '../public/onboarding-v4/app.js';

const url=new URL('../public/onboarding-v4/context.js',import.meta.url);
const context=existsSync(url)?await import(url):{};
const source=()=>({id:'source-one',kind:'azure',version:3,sourceHash:'source-current',retrievedAt:'2026-11-26T15:00:00Z',snapshot:{organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',root:{id:901,rev:3,webUrl:'https://dev.azure.com/MobileappsAmerica/agileNestCorp/_workitems/edit/901',fields:{'System.Title':'Consulta sintética','System.TeamProject':'agileNestCorp','System.Description':'<p>Buscar <strong>productos</strong>.</p>','Microsoft.VSTS.Common.AcceptanceCriteria':'<ul><li>Sin coincidencias</li></ul>'},comments:{status:'partial',items:[{id:2,text:'<p>Comentario de origen</p>'}]},attachments:[{name:'wireframe.pdf',status:'metadata-only'},{name:'rules.txt',status:'extracted',text:'Regla sintética'}]},children:[{id:902,rev:1,fields:{'System.Title':'Detalle hijo','System.Description':'Texto hijo'},comments:{items:[]},attachments:[]},{id:903,status:'failed'}],warnings:['Consulta parcial sintética']}});
const summary=()=>({id:'proposal-one',caseId:'case-one',version:1,functionalVersion:2,sourceHash:'source-current',outputHash:'output-current',purpose:'summary',status:'generated-pending-review',output:{businessNeed:{text:'Resolver consulta',sourceRefs:['AZ-901-r3:description']},scope:[{text:'Nombre',sourceRefs:['AZ-901-r3:description']}],criteria:[],ambiguities:[],questions:[],attachments:[{sourceRef:'AZ-901-r3:attachment-0',contribution:'No atribuir este análisis a metadata',usage:'Uso imposible',limitations:'Sin lectura'},{sourceRef:'AZ-901-r3:attachment-1',contribution:'Apoya reglas de consulta',usage:'Contrastar criterio',limitations:'Solo texto extraído'}],instruction:'Verifica la búsqueda parcial.'},fields:[]});
const fixture=()=>({case:{id:'case-one',revision:7,functionalVersion:2,workflowState:'draft',assignments:{},functional:{title:'Consulta',criteria:[],scenarios:[],questions:[]},sourceSnapshots:[source()],proposals:[summary()],seedVersions:[],summaryReviews:[],history:[],audit:[]},permissions:{canEdit:true},integrations:{ai:{enabled:true}},identities:[],blockers:[]});

test('V4 inherited source projection strips active markup and decodes readable paragraphs without mutating input',()=>{
 const raw='&lt;script&gt;alert(1)&lt;/script&gt;<p>Buscar &amp; elegir</p><ul><li>Producto A</li></ul>';
 assert.equal(context.azureText?.(raw),'Buscar & elegir\n\n• Producto A');
 assert.equal(raw.includes('alert(1)'),true);
});
test('V4 canonical source link accepts only the server-bound Azure project and item URL',()=>{
 const snapshot=source().snapshot;
 assert.equal(context.canonicalSourceUrl?.(snapshot),snapshot.root.webUrl);
 snapshot.root.webUrl='https://evil.invalid/?id=901';assert.equal(context.canonicalSourceUrl?.(snapshot),'');
 snapshot.root.webUrl='javascript:alert(1)';assert.equal(context.canonicalSourceUrl?.(snapshot),'');
});
test('V4 Contexto is the default first step and distinguishes read source, partial comments and unread attachments',()=>{
 const html=renderCase(fixture());
 assert.match(html,/data-tab="context"[^>]*aria-current="page"/);
 for(const label of ['Contexto','Funcional','Preguntas','Revisión','Entrega','Historial','Buscar productos.','Sin coincidencias','Detalle hijo','Comentario de origen','Contenido no leído','Consulta parcial sintética'])assert.ok(html.includes(label),label);
 assert.doesNotMatch(html,/<p>Buscar <strong>productos/);
 assert.match(html,/href="https:\/\/dev.azure.com\/MobileappsAmerica\/agileNestCorp\/_workitems\/edit\/901"/);
 assert.match(html,/data-tab="functional"[^>]*>Continuar/);
});
test('V4 summary presents cited groups and attachment limits instead of raw JSON as primary content',()=>{
 const html=context.renderProposalSummary?.(summary(),fixture().case)||'';
 for(const label of ['Qué necesita el negocio','Alcance propuesto','Criterios propuestos','Ambigüedades','Preguntas pendientes','AZ-901-r3:description','Apoya reglas de consulta','Solo texto extraído'])assert.ok(html.includes(label),label);
 assert.doesNotMatch(html,/No atribuir este análisis a metadata/);
 assert.doesNotMatch(html,/<pre>/);
});
test('V4 reviewed summary and saved guidance are bound to current documentary source and latest summary',()=>{
 const c=fixture().case;c.seedVersions=[{text:'Guía vigente',version:1,sourceHash:'source-current'},{text:'Guía ajena',version:2,sourceHash:'source-old'}];
 c.summaryReviews=[{proposalId:'proposal-one',version:1,sourceHash:'source-current',outputHash:'output-current'}];
 let selected=context.documentaryContext?.(c);assert.equal(selected?.seed?.text,'Guía vigente');assert.equal(selected?.reviewed,true);
 c.proposals.push({...summary(),id:'proposal-two',version:2,outputHash:'new-output'});assert.equal(context.documentaryContext?.(c)?.reviewed,false);
 c.proposals.pop();c.sourceSnapshots[0].sourceHash='new-source';assert.equal(context.documentaryContext?.(c)?.reviewed,false);
});
test('V4 instruction is an explicit editable guidance action and inclusion requires exact reviewed summary',()=>{
 const view=fixture();let html=renderCase(view,'context');
 assert.match(html,/data-action="use-instruction"/);
 assert.match(html,/<input[^>]*id="ai-include-summary"[^>]*disabled/);
 view.case.summaryReviews=[{proposalId:'proposal-one',version:1,sourceHash:'source-current',outputHash:'output-current'}];
 html=renderCase(view,'context');assert.match(html,/<input[^>]*id="ai-include-summary"(?![^>]*disabled)[^>]*>/);
 assert.match(html,/No se guarda ni se genera automáticamente/);
});
test('V4 proposal incorporation becomes unavailable when saved guidance changes after generation',()=>{
 const view=fixture(),p=view.case.proposals[0];p.derivatives={seed:{version:0,text:'',hash:'empty'},reviewedSummary:null};
 let html=renderCase(view,'context');assert.match(html,/<button class="button primary small">Incorporar selección/);
 view.case.seedVersions.push({version:8,text:'Nueva guía humana',hash:'new-seed',sourceHash:'source-current'});
 html=renderCase(view,'context');assert.doesNotMatch(html,/<button class="button primary small">Incorporar selección/);assert.match(html,/La guía guardada cambió/);
});
test('V4 enrichment proposal becomes unavailable if its included reviewed summary is superseded',()=>{
 const c=fixture().case,p={...summary(),id:'enrichment',purpose:'enrich',includeSummary:true,derivatives:{seed:{version:0,text:'',hash:'empty'},reviewedSummary:{version:1,outputHash:'output-current'}}};
 c.summaryReviews=[{proposalId:'proposal-one',version:1,sourceHash:'source-current',outputHash:'output-current'}];
 assert.equal(context.proposalAvailability?.(p,c)?.current,true);
 c.proposals.push({...summary(),id:'proposal-two',version:2,outputHash:'new-summary'});
 assert.equal(context.proposalAvailability?.(p,c)?.current,false);
});
