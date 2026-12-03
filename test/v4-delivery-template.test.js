import test from 'node:test';
import assert from 'node:assert/strict';
import * as context from '../public/onboarding-v4/context.js';
import {renderCase} from '../public/onboarding-v4/app.js';

// The baseline renders the existing page, so RED describes missing behavior,
// rather than a missing export or an import/compilation failure.
const render = view => context.renderDeliveryDocument ? context.renderDeliveryDocument(view) : renderCase(view,'delivery');
const fixture = () => ({
 case:{id:'synthetic-case',revision:8,functionalVersion:2,workflowState:'draft',createdAt:'2026-11-20T12:00:00Z',createdBy:'author',
  assignments:{functionalOwnerId:'owner',functionalApproverId:'approver'},functionalAuthorId:'author',
  functional:{title:'Consulta de productos',initiative:'Consulta comercial',need:'Como vendedor necesito consultar productos para preparar el pedido.',
   inScope:['Consulta por nombre'],outOfScope:['Creación de productos'],actors:['Vendedor'],processSteps:['Capturar búsqueda','Consultar catálogo','Mostrar coincidencias'],
   preconditions:['Sesión iniciada'],dependencies:['Catálogo disponible'],businessRules:['Solo productos activos'],wireframes:['https://example.invalid/prototipo'],
   criteria:[{id:'AC-1',text:'Consultar un producto existente',expectedOutcome:'Mostrar el producto coincidente',sourceRefs:['AZ-901-r3:description']}],
   scenarios:[{id:'S-1',criterionId:'AC-1',preconditions:'Catálogo de prueba listo',steps:['Escribir PAN','Confirmar búsqueda'],expectedResult:'Ver PAN sintético',testData:'Simulado IA: PAN',status:'planned'}],
   questions:[{id:'Q-1',text:'¿Permite coincidencias parciales?',answer:'Sí, por nombre',rationale:'Confirmado por negocio',ownerId:'owner',blocking:false}]},
  sectionDeclarations:{},sourceSnapshots:[{id:'source-1',kind:'azure',version:3,sourceHash:'source-hash',retrievedAt:'2026-11-20T12:00:00Z',snapshot:{organization:'https://dev.azure.com/example',project:'project-guid',root:{id:901,rev:3,fields:{'System.TeamProject':'Proyecto sintético','System.Title':'Fuente original'}}}}],
  proposals:[{purpose:'enrich',output:{need:'PROPUESTA SIN INCORPORAR'}}],functionalDecisions:[],criterionReviews:[],history:[],handoffs:[],comments:[],
  audit:[{type:'create',actor:'author',at:'2026-11-20T12:00:00Z',revision:0,functionalVersion:0},{type:'functional',actor:'author',at:'2026-11-21T12:00:00Z',revision:3,functionalVersion:1,functionalHash:'old-hash'},{type:'assignments',actor:'coordinator',at:'2026-11-22T12:00:00Z',revision:5,functionalVersion:2,functionalHash:'current-hash'}]},
 functionalHash:'current-hash',criterionHashes:{},blockers:[],reviewBlockers:[],nextActions:[],permissions:{canEdit:false,canAssign:false,canHandoff:false,answerQuestions:[],reviewCriteria:[],resolveComments:[]},
 identities:[{id:'author',name:'Autor inicial'},{id:'owner',name:'Responsable funcional'},{id:'approver',name:'Aprobador funcional'},{id:'coordinator',name:'Coordinador del cambio'},{id:'archiver',name:'Archivador posterior'}],integrations:{}
});
const accept = view => {
 view.case.workflowState='accepted';
 view.case.functionalDecisions.push({functionalVersion:2,functionalHash:'current-hash',actor:'approver',decision:'accept',at:'2026-11-23T12:00:00Z',mode:'sso'});
 return view;
};

test('delivery follows the three template blocks and displays the saved enriched story',()=>{
 const html=render(fixture());
 const headings=['I. Especificación funcional','II. Especificación técnica','III. Control documental'];
 let previous=-1;for(const heading of headings){const at=html.indexOf(heading);assert.ok(at>previous,`Missing or unordered template block: ${heading}`);previous=at;}
 for(const label of ['Rol (dentro de la aplicación)','Épica / iniciativa','Historia','A. Diagrama de proceso de negocio','B. Dependencias y precondiciones','C. Reglas de negocio','D. Maquetas y prototipos'])assert.ok(html.includes(label),label);
 assert.match(html,/Como vendedor necesito consultar productos para preparar el pedido/);
 assert.match(html,/Mostrar el producto coincidente/);
 assert.doesNotMatch(html,/PROPUESTA SIN INCORPORAR|AAA-NN|Versión 1\.1/);
});

test('delivery identifies Azure and V4 separately and never turns project IDs into customer names',()=>{
 const view=fixture(),html=render(view);
 assert.match(html,/Cliente: No registrado en V4/);
 assert.match(html,/Proyecto de origen: Proyecto sintético/);
 assert.match(html,/Azure #901/);assert.match(html,/Caso V4: synthetic-case/);
 assert.match(html,/Iniciativa registrada; no confirma una épica de Azure/);
 delete view.case.sourceSnapshots[0].snapshot.root.fields['System.TeamProject'];
 const onlyId=render(view);assert.match(onlyId,/Referencia de proyecto: project-guid/);assert.doesNotMatch(onlyId,/Proyecto de origen: project-guid/);
 view.case.sourceSnapshots=[];assert.match(render(view),/Proyecto de origen: No registrado en V4/);
});

test('the template keeps Historia inside the identification table and does not claim an absent initiative is registered',()=>{
 const view=fixture(),html=render(view),identity=html.match(/<table class="[^"]*delivery-identity-table[^"]*">([\s\S]*?)<\/table>/)?.[1]||'';
 assert.match(identity,/<th\b[^>]*colspan="4"[^>]*>Historia<\/th>/);
 assert.match(identity,/<td\b[^>]*colspan="4"[^>]*>[\s\S]*Como vendedor necesito consultar productos para preparar el pedido\./);
 view.case.functional.initiative='';const empty=render(view);assert.match(empty,/No registrada/);assert.doesNotMatch(empty,/Iniciativa registrada; no confirma/);
});

test('delivery preserves explicit non-applicability and exposes uncaptured technical fields honestly',()=>{
 const view=fixture();view.case.functional.dependencies=[];view.case.sectionDeclarations.dependencies={status:'not-applicable',rationale:'Opera de forma independiente'};
 const html=render(view);
 assert.match(html,/No aplica: Opera de forma independiente/);
 assert.match(html,/A. Consideraciones de diseño de solución/);
 assert.match(html,/B. Descripción de la estructura de datos/);
 assert.match(html,/Pendiente de análisis técnico/);
 for(const label of ['Campo','Tipo','Obligatorio','Descripción','Tamaño','Observaciones'])assert.ok(html.includes(label));
 assert.match(html,/Consultado/);assert.match(html,/Informado/);assert.match(html,/No registrado/);
});

test('current acceptance is visible to readers without handoff permission and never inferred from workflow alone',()=>{
 const view=accept(fixture());assert.equal(view.permissions.canHandoff,false);
 assert.match(render(view),/VERSIÓN FUNCIONAL ACEPTADA/);
 const changes=[v=>v.case.functionalVersion++,v=>v.functionalHash='other-hash',v=>v.case.assignments.functionalApproverId='other',v=>v.case.workflowState='draft',v=>v.blockers.push('Fuente pendiente'),v=>v.reviewBlockers.push('Criterio pendiente'),v=>delete v.reviewBlockers];
 for(const change of changes){const stale=structuredClone(view);change(stale);const html=render(stale);assert.match(html,/BORRADOR — PENDIENTE DE ACEPTACIÓN/);assert.match(html,/Aceptación anterior — no vigente para esta versión/);assert.doesNotMatch(html,/VERSIÓN FUNCIONAL ACEPTADA/);}
 const unproven=fixture();unproven.case.workflowState='accepted';assert.match(render(unproven),/BORRADOR — PENDIENTE DE ACEPTACIÓN/);
});

test('a later return decision supersedes an earlier matching acceptance',()=>{
 const view=accept(fixture());view.case.functionalDecisions.push({...view.case.functionalDecisions[0],decision:'return',at:'2026-11-24T12:00:00Z'});
 const html=render(view);assert.doesNotMatch(html,/VERSIÓN FUNCIONAL ACEPTADA/);assert.match(html,/Aceptación anterior — no vigente para esta versión/);
});

test('documentary control shows real R/A assignments and acceptance evidence without manufactured signatures',()=>{
 const html=render(accept(fixture()));
 assert.match(html,/A. Firmas de aceptación de diseño de requerimiento/);
 assert.match(html,/Responsable funcional/);assert.match(html,/Aprobador funcional/);
 assert.match(html,/Aceptación registrada en V4/);
 assert.match(html,/Firma no registrada/);
 assert.doesNotMatch(html,/Firmado digitalmente|Firma verificada/);
});

test('version control uses version audit events rather than the timestamp and actor archiving an old snapshot',()=>{
 const view=fixture();view.case.history=[{functionalVersion:1,functionalHash:'old-hash',functional:{...view.case.functional,title:'Título anterior'},at:'2099-01-01T00:00:00Z',actor:'archiver',functionalAuthorId:'author'}];
 const html=render(view),versions=html.split('B. Control de versiones')[1]?.split('Anexos')[0]||'';
 assert.match(versions,/Autor inicial/);assert.match(versions,/Coordinador del cambio/);
 assert.doesNotMatch(versions,/Archivador posterior|2099/);
 assert.match(versions,/Actualización de asignaciones/);
 view.case.audit=[];const missing=render(view).split('B. Control de versiones')[1]?.split('Anexos')[0]||'';assert.match(missing,/Sin registro/);assert.doesNotMatch(missing,/Archivador posterior|2099/);
});

test('delivery annexes retain scope, complete planned scenarios, questions and saved source references',()=>{
 const html=render(fixture());
 for(const value of ['Anexos','Consulta por nombre','Creación de productos','S-1','AC-1','Catálogo de prueba listo','Escribir PAN','Confirmar búsqueda','Ver PAN sintético','Simulado IA: PAN','Planificado','¿Permite coincidencias parciales?','Sí, por nombre','Confirmado por negocio','AZ-901-r3:description','source-1'])assert.ok(html.includes(value),`Missing preserved data: ${value}`);
});

test('all document content stays escaped and executable links remain plain text',()=>{
 const view=fixture();view.case.functional.title='<script>alert(1)</script>';view.case.functional.processSteps=['<img src=x onerror=alert(1)>'];view.case.functional.wireframes=['javascript:alert(1)','https://example.invalid/prototipo?x=1&y=2'];view.case.functional.scenarios[0].testData='<svg onload=alert(1)>';
 const html=render(view);
 assert.match(html,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);assert.match(html,/&lt;img/);assert.match(html,/&lt;svg/);
 assert.doesNotMatch(html,/<script>|<img |<svg |href="javascript:/);
 assert.match(html,/href="https:\/\/example\.invalid\/prototipo\?x=1&amp;y=2"/);
});
