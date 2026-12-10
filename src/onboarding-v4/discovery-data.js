/**
 * Datos y render del Reporte de descubrimiento con paridad de plantilla enrich/sfa
 * (feature 2026-12-03-v4-reporte-descubrimiento, extensión «paridad total» aprobada por el PO).
 *
 * `composeDiscoveryData` arma el objeto DATA que consume `discovery-report-template.html`
 * (fork del dashboard de SFA Rutas 2026): base determinista desde el caso (funcional +
 * propuestas del ecosistema + snapshot Azure) y, encima, el análisis que Hermes redacta por
 * secciones (funcional / calidad / plan) SIEMPRE marcado «Propuesto IA». Sin Hermes la página
 * se publica igual con la base del caso; nada se inventa como hecho.
 */
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {buildDiscoveryEstimate,routeEnrichQuestion} from './discovery-estimate.js';

const list=v=>Array.isArray(v)?v:[];
const text=v=>typeof v==='string'?v:v==null?'':String(v);
const row=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:null;
const rows=v=>list(v).map(row).filter(Boolean);
const strings=v=>list(v).map(text).filter(Boolean);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function reportHandoff(caseId,reportId){
 if(typeof caseId!=='string'||typeof reportId!=='string'||!UUID.test(caseId)||!UUID.test(reportId))return null;
 return {caseId,reportId,caseUrl:`/dashboard/onboarding-v4/?guideReport=${reportId}#case/${caseId}/context`};
}

/** Áreas internas (mismo mapa del dashboard sfa). */
export const AREAS={PM:'PM / Gobierno',UX:'UX/UI',IN:'Infra / DevOps',DA:'Data',BE:'Backend',FE:'Frontend',AN:'Android',QA:'QA',SE:'Seguridad'};

export const ANALYSIS_SECTIONS=['funcional','calidad','plan'];

/**
 * Prompts por sección COMPACTA. Contrato real del worker Hermes: la salida se corta en
 * 2000 tokens por llamada (`max_output_tokens`, onboarding-v4-hermes-broker/worker), así que
 * el análisis se pide en 8 secciones chicas con topes de lista y se fusiona por grupo
 * (funcional / calidad / plan). Cada prompt exige JSON compacto que quepa en ese presupuesto.
 */
export function analysisRequests(){
 const common='Analista de descubrimiento. Lee authorized_context (ticket Azure, adjuntos, comentarios, propuestas). Responde SOLO un objeto JSON válido COMPACTO (sin markdown, sin texto fuera del JSON, sin espacios de relleno), en español, usando EXACTAMENTE las claves del formato. Tu respuesta completa debe caber en 1800 tokens: sé breve y prioriza lo importante. Todo es PROPUESTA: no inventes hechos ni decisiones; lo incierto es pregunta abierta.';
 return [
  {seccion:'resumen',group:'funcional',prompt:{seccion:'resumen',task:common+' Resumen del requerimiento.',
   formato:{summary:'resumen ejecutivo ≤900 caracteres',statement:'Como <rol> quiero <qué> para <valor>',role:'rol principal',design:'estado del diseño UI',epics:['EP-01 … (≤5)'],excluded:['fuera de alcance (≤6)'],todo:[{strong:'',text:'qué falta para arrancar (≤5)'}]}}},
  {seccion:'negocio',group:'funcional',prompt:{seccion:'negocio',task:common+' Reglas, actores e integraciones.',
   formato:{integrations:[{Elemento:'',Tipo:'','Cambio esperado':'',Responsable:''}],roles:[{Rol:'','Que puede hacer':'','Que no puede hacer':''}],rules:[{ID:'BR-01',Regla:'',Fuente:'',Ejemplo:''}],nfr:[{ID:'NFR-01',Atributo:'','Requisito medible':''}],risks:[{Tipo:'Riesgo|Dependencia',Descripcion:'',Mitigacion:'',Responsable:''}],flow:{main:['pasos (≤8)'],alt:['flujos de error (≤5)']},nota:'≤10 reglas, ≤5 por el resto'}}},
  {seccion:'preguntas',group:'funcional',prompt:{seccion:'preguntas',task:common+' Preguntas abiertas (≤8) y documento.',
   formato:{questions:[{ID:'Q-01',Categoria:'','Pregunta o supuesto':'','Recomendacion IA':'','Impacto si se decide mal':'','Para quien':'',Bloquea:'Sí|No',Estado:'Abierta'}],questionAreas:{'Q-01':{area:'AN|BE|FE|QA|UX|DA|IN|SE|PM',why:''}},designScreens:[{'Pantalla / componente':'','Existe en el diseno':'',Observaciones:''}],layers:['consideraciones de solución (≤5)'],docFields:[{field:'',type:'',required:'',description:'',rule:'BR-xx'}]}}},
  {seccion:'criterios',group:'calidad',prompt:{seccion:'criterios',task:common+' Criterios de aceptación (≤10) y cobertura.',
   formato:{ac:[{ID:'AC-01','Criterio (Dado / Cuando / Entonces)':'',Tipo:'Funcional|Negativo|Borde','Estado PO':'Propuesto IA'}],coverage:[{AC:'AC-01',Escenarios:'ESC-01, ESC-02',Estado:'Cubierto|Hueco declarado'}]}}},
  {seccion:'escenarios',group:'calidad',prompt:{seccion:'escenarios',task:common+' Escenarios de prueba: TODOS los del requerimiento y los faltantes que detectes (≤12), con su prueba automatizada prevista.',
   formato:{esc:[{ID:'ESC-01','AC cubiertos':'AC-01',Tipo:'','Resultado esperado':'',Datos:'DS-01','Nivel de prueba':'UI|API|Unitaria','Estado PO':'Propuesto IA'}],tests:[{Escenario:'ESC-01','Prueba automatizada prevista':'nombre del spec'}]}}},
  {seccion:'datos',group:'calidad',prompt:{seccion:'datos',task:common+' Datos de prueba SIMULADOS por escenario (≤8 juegos), nunca reales.',
   formato:{ds:[{ID:'DS-01',Descripcion:'',Registros:1,'Validado PO':'Propuesto IA'}]}}},
  {seccion:'fases',group:'plan',prompt:{seccion:'fases',task:common+' Fases propuestas (≤4) y planeación.',
   formato:{phases:[{Fase:'F0 Nombre',Contenido:'','REQ cubiertos':'',Salida:''}],phaseNames:{F0:'Nombre'},planning:[{Fase:'F0 Nombre','Horas totales (suma manual)':'','Fecha inicio':'Pendiente','Fecha fin':'Pendiente','Hito de salida':'','Aprobada por PO':'Pendiente'}],fase6Status:'Propuesta IA',gate:[{text:'',done:false}]}}},
  {seccion:'wbs',group:'plan',prompt:{seccion:'wbs',task:common+' Desglose de tareas (≤20 subtareas hoja; horas de desarrollo asistido por IA y harness, sin inflar esfuerzo manual) y pares TDD (≤8 pares).',
   formato:{wbs:[{id:'1',task:'',area:'AN|BE|FE|QA|UX|DA|IN|SE|PM',phase:'F0',dep:'—',leaf:false,parent:false,hours:''},{id:'1.1',task:'subtarea',area:'AN',phase:'F0',dep:'—',leaf:true,parent:true,hours:'4'}],tdd:[{ID:'T01-test','AC / REQ':'AC-01',Tarea:''},{ID:'T01-impl','AC / REQ':'AC-01',Tarea:''}]}}},
  {seccion:'estimacion',group:'plan',prompt:{seccion:'estimacion',task:common+' Estimación propuesta. Separa front y back. Solo O, M y P en horas. No calcules fechas ni semanas. Sin horas, deja null. Criticidad solo si el requerimiento la trae.',
   formato:{stories:[{id:'HU-01',titulo:'',aprobado:'Sí|No',front:{o:null,m:null,p:null},back:{o:null,m:null,p:null}}],criticality:[{id:'ESC-01',nivel:'critico|alto|medio'}],steps:[{id:'back-1',hours:null,dependsOn:[]}]}}}];
}

/** Extrae el primer objeto JSON del texto de Hermes (tolerante a texto alrededor). */
export function parseAnalysisJson(value){
 const raw=text(value);
 const start=raw.indexOf('{');
 if(start<0)return null;
 for(let end=raw.lastIndexOf('}');end>start;end=raw.lastIndexOf('}',end-1)){
  try{const parsed=JSON.parse(raw.slice(start,end+1));return row(parsed);}catch{}
 }
 return null;
}

function azureSnapshot(state){
 return (state.sourceSnapshots||[]).findLast(s=>s.kind==='azure'||s.snapshot?.root)||null;
}
function latestCompletedJob(state){
 return (state.ecosystem?.jobs||[]).findLast(j=>j.status==='completed')||null;
}
function proposedByField(job){
 const byField=new Map();
 for(const stage of job?.stages||[])for(const op of list(stage.result?.operations)){
  if(!byField.has(op.field))byField.set(op.field,[]);
  byField.get(op.field).push(op.value);
 }
 return byField;
}
const flat=values=>values.flatMap(v=>Array.isArray(v)?v:[v]);
const person=v=>row(v)?.displayName?text(v.displayName):text(v).replace(/<[^>]+>/g,'').trim();
const pad=n=>String(n).padStart(2,'0');

export function composeDiscoveryData(state,{analysis={},generatedAt=new Date(),reportId=null}={}){
 const snapshot=azureSnapshot(state),root=snapshot?.snapshot?.root||{},fields=root.fields||{};
 const azureId=root.id??null;
 const job=latestCompletedJob(state);
 const proposed=proposedByField(job);
 const F=state.functional||{};
 const fx=row(analysis.funcional)||{};
 const qx=row(analysis.calidad)||{};
 const px=row(analysis.plan)||{};
 const title=text(F.title)||text(fields['System.Title'])||`Requerimiento ${azureId??''}`.trim();
 const fecha=`${generatedAt.getFullYear()}-${pad(generatedAt.getMonth()+1)}-${pad(generatedAt.getDate())}`;

 // --- base determinista desde el caso ---
 const mergedStrings=field=>[...strings(F[field]),...strings(flat(proposed.get(field)||[]))];
 const baseRules=mergedStrings('businessRules').map((r,i)=>({ID:`BR-${pad(i+1)}`,Regla:r,Fuente:i<strings(F.businessRules).length?'Expediente':'Propuesto IA',Ejemplo:''}));
 const caseCriteria=[...list(F.criteria),...flat(proposed.get('criteria')||[]).map(row).filter(Boolean)];
 const baseAc=caseCriteria.map((c,i)=>({ID:`AC-${pad(i+1)}`,'Criterio (Dado / Cuando / Entonces)':[text(c.text),text(c.expectedOutcome)].filter(Boolean).join(' → '),Tipo:'Funcional','Estado PO':'Propuesto IA'}));
 const caseScenarios=[...list(F.scenarios),...flat(proposed.get('scenarios')||[]).map(row).filter(Boolean)];
 const baseEsc=caseScenarios.map((s,i)=>({ID:`ESC-${pad(i+1)}`,'AC cubiertos':'',Tipo:'Funcional','Resultado esperado':text(s.expectedResult),Datos:text(s.testData),'Nivel de prueba':'Funcional','Estado PO':'Propuesto IA'}));
 const diagnosed=(job?.stages||[]).flatMap(st=>list(st.result?.diagnosis?.questions));
 const baseQuestions=[
  ...list(F.questions).map((q,i)=>({ID:`Q-${pad(i+1)}`,Categoria:'General','Pregunta o supuesto':text(q.text),'Recomendacion IA':'','Impacto si se decide mal':'','Para quien':'PO','Respuesta / decision':text(q.answer),Bloquea:q.blocking?'Sí':'No',Estado:text(q.answer)?'Respondida':'Abierta'})),
  ...diagnosed.map((q,i)=>({ID:`Q-${pad(list(F.questions).length+i+1)}`,Categoria:'Diagnóstico','Pregunta o supuesto':text(q.text),'Recomendacion IA':text(q.suggestedAnswer?.text),'Impacto si se decide mal':text(q.reason),'Para quien':'PO','Respuesta / decision':'',Bloquea:q.blocking?'Sí':'No',Estado:'Abierta'})),
 ];
 const baseFlow={main:mergedStrings('processSteps').slice(0,10),alt:[]};
 const pendingSummary='Pendiente: el perfil Hermes no estuvo disponible al redactar; vuelve a generar el reporte para completarlo.';

 // --- preferencia: análisis de Hermes (Propuesto IA) sobre la base ---
 const pick=(analyzed,base)=>analyzed.length?analyzed:base;
 const ac=pick(rows(qx.ac),baseAc);
 const esc=pick(rows(qx.esc),baseEsc);
 const questions=pick(rows(fx.questions).map(q=>({'Respuesta / decision':'',Estado:'Abierta',...q})),baseQuestions);
 const rules=pick(rows(fx.rules),baseRules);
 const wbs=rows(px.wbs).map(w=>({id:text(w.id),task:text(w.task),area:AREAS[w.area]?text(w.area):'PM',phase:text(w.phase),dep:text(w.dep)||'—',leaf:Boolean(w.leaf),parent:Boolean(w.parent),validation:'Pendiente',hours:text(w.hours)}));
 const phases=rows(px.phases);
 const flow=row(fx.flow)&&strings(fx.flow.main).length?{main:strings(fx.flow.main),alt:strings(fx.flow.alt)}:baseFlow;

 // --- ruta del descubrimiento (gates reales del caso, no declarativos) ---
 const incorporated=Object.keys(state.ecosystem?.acceptedDetails||{}).length>0||list(state.proposals).length>0;
 const cps=[
  {key:'CP0',name:'Intake desde Azure',status:snapshot?'Completo':'Pendiente',gate:[{text:`Requerimiento #${azureId??'—'} importado con comentarios y adjuntos`,done:Boolean(snapshot)}]},
  {key:'Descubrimiento',name:'Enriquecimiento del Ecosistema 360',status:job?'Completo':'Pendiente',gate:[
   {text:'Etapas de análisis Hermes ejecutadas',done:Boolean(job)},
   {text:'Propuestas incorporadas al expediente por un editor («Incorporar»)',done:incorporated}]},
  {key:'Reporte',name:'Reporte de descubrimiento publicado',status:'Publicado',gate:[
   {text:`Publicado en /dashboard/enrich/${azureId??'—'}/ tras la sesión corporativa`,done:true},
   {text:'Aprobación del PO: alcance, criterios, escenarios y estimación propuesta',done:false}]},
 ];

 const vaultItems=list(state.vaultIngests).at(-1)?.items||[];
 const comments=list(root.comments?.items);
 const analyzedSections=ANALYSIS_SECTIONS.filter(s=>row(analysis[s]));
 const sources=[
  azureId!=null?`Azure #${azureId} r${root.rev??'—'}: título, descripción y criterios del work item`:null,
  comments.length?`${comments.length} comentario(s) del work item`:null,
  ...vaultItems.map(i=>`Adjunto ${text(i.name)}: ${i.outcome==='ingested'?'extraído en la bóveda':'no leído ('+text(i.errorCode||i.outcome)+')'}`),
  `Caso Onboarding V4 ${text(state.id).slice(0,8)} (funcional v${state.functionalVersion??0})`,
  analyzedSections.length?`Análisis Hermes: ${analyzedSections.join(', ')} (Propuesto IA)`:'Análisis Hermes: no disponible en esta generación',
 ].filter(Boolean);

 const org=text(snapshot?.snapshot?.organization),project=text(snapshot?.snapshot?.project);
 const azureUrl=org&&project&&azureId!=null?`${org}/${encodeURIComponent(project)}/_workitems/edit/${azureId}`:null;
 const caseUrl=`/dashboard/onboarding-v4/#case/${text(state.id)}/context`;

 const planning=rows(px.planning);
 const defaultGate=[
  {text:'El PO aprueba el desglose y las horas propuestas',done:false},
  {text:'Personas asignadas por área',done:false}];

 return {
  generated:`${fecha} ${pad(generatedAt.getHours())}:${pad(generatedAt.getMinutes())}`,
  story:{
   id:azureId!=null?`HU ${azureId}`:'HU —',title,lane:azureId!=null?'Carril Descubrimiento · propuesta sin aprobar':'Carril Descubrimiento · sin Azure · propuesta sin aprobar',
   readiness:'EN REVISION',solicitante:person(fields['System.CreatedBy'])||'Equipo del cliente',
   po:text(fx.po)||'Pendiente de nombrar',fecha,design:text(fx.design)||'No registrado',
   designNote:text(fx.designNote)||undefined,decision_po:'Pendiente',
   summary:text(fx.summary)||pendingSummary,
   statement:text(fx.statement)||text(F.need)||'',role:text(fx.role)||'',
   epics:strings(fx.epics),
   excluded:[...new Set([...mergedStrings('outOfScope'),...strings(fx.excluded)])],
   integrations:rows(fx.integrations),roles:rows(fx.roles),rules,
   nfr:rows(fx.nfr),risks:rows(fx.risks),
   ac,esc,ds:rows(qx.ds),coverage:rows(qx.coverage),tests:rows(qx.tests),
   questions,questionAreas:row(fx.questionAreas)||{},
   flow,designScreens:rows(fx.designScreens),
   revisions:[{Version:'v1',Fecha:fecha,Cambio:'Reporte de descubrimiento generado desde el caso',Motivo:`Requerimiento Azure #${azureId??'—'}`}],
  },
  cps,showFutureCps:false,
  doc:{header:`${title} — Documento de requerimientos (propuesta)`,raci:rows(fx.raci),layers:strings(fx.layers),fields:rows(fx.docFields),pdf:null},
  phases,tdd:rows(px.tdd),
  fase6:{status:text(px.fase6Status)||(wbs.length?'Propuesta IA':'Pendiente de análisis'),planning,gate:rows(px.gate).length?rows(px.gate):defaultGate},
  wbs,areas:{...AREAS},
  estimate:buildDiscoveryEstimate({storyId:azureId!=null?`HU ${azureId}`:'HU —',stories:rows(px.stories),criticality:rows(px.criticality),steps:rows(px.steps),phases}),
  phaseNames:row(px.phaseNames)||Object.fromEntries(phases.map(p=>{const m=text(p.Fase).match(/^(F\d)\s*(.*)$/);return m?[m[1],m[2]||m[1]]:null;}).filter(Boolean)),
  verify:{ran:false,items:[],result:'Pendiente: corre sobre el expediente de la historia (carril Descubrimiento)',ok:false},
  links:null,board:null,v4Case:null,docVersions:null,
  handoff:reportHandoff(state.id,reportId),
  next:{title:'Revisar y aprobar esta propuesta',items:[
   ...(azureUrl?[{href:azureUrl,text:`Work item #${azureId} en Azure DevOps`,tail:'— fuente del requerimiento.'}]:[]),
   {href:caseUrl,text:'Caso en Onboarding V4',tail:'— revisar las propuestas del ecosistema e «Incorporar» las aceptadas.'},
   {text:'Aprobación del PO:',tail:'alcance, criterios, escenarios, datos de prueba y estimación propuesta; nada de esta página está aprobado todavía.'},
  ]},
  todo:rows(fx.todo).length?rows(fx.todo):[
   {strong:'Revisión con el PO:',text:'aceptar o descartar los criterios y escenarios propuestos por IA.'},
   {strong:'Incorporar',text:'las propuestas del ecosistema al expediente en Onboarding V4.'},
   {strong:'Estimación:',text:'validar el desglose y las horas propuestas para cotizar.'},
  ],
  sources,
  texts:{
   tabTareas:'Tareas propuestas',fase6Name:'Planeación',fase6Sub:'Desglose, asignación y horas (propuesta IA)',
   routeTitle:'Ruta del descubrimiento al cierre',routeNote:'Los gates se detienen en las aprobaciones humanas; esta página es una propuesta de descubrimiento.',
   verifyNote:'El verificador de historia corre cuando el expediente del carril Descubrimiento existe en el repositorio.',
   heatNote:'Haz clic en una celda para ver sus subtareas. Desglose Propuesto IA, pendiente de aprobación.',
   escNote:'Propuestos IA desde el requerimiento; los acepta el PO',tddNote:'Pares RED → GREEN propuestos para el arranque',
   phasesNote:'Fases propuestas por IA a partir del requerimiento; cada fase refina sus historias antes de implementar.',
   blockNote:'Mientras sigan abiertas, el alcance y la cotización llevan más contingencia.',
   docNote:'Formato: plantilla marca blanca de documento de requerimientos v1.1. Generado desde el caso en Onboarding V4; propuesta sin aprobar.',
   flowNote:'Flujo del proceso principal propuesto a partir del requerimiento.',
   genNote:'desde el caso en Onboarding V4 · contenido «Propuesto IA» sin aprobar',
   regenNote:'Regenerar: pestaña «Reporte ↗» del caso → «Generar y publicar reporte».',
  },
 };
}

/**
 * Tablero de responsables por reporte (feature 2026-12-04-v4-reporte-cliente-y-progreso, REQ-01).
 * Mismo mapa de áreas internas → áreas de Equipo que el dashboard de SFA (build.py TEAM_AREAS).
 */
export const TEAM_AREAS={PM:'product',UX:'808175d3-c8ef-46eb-85f9-fa7587c44e38',IN:'devops',DA:'data',BE:'backend',FE:'frontend',AN:'mobile',QA:'qa',SE:'security'};
export const boardIdFor=azureId=>`azure-${azureId}`;
export function boardApi(azureId,basePath='/dashboard/onboarding-v4'){return `${basePath}/api/assignment-boards/${boardIdFor(azureId)}`;}
const ITEM_ID=/^[A-Za-z0-9][A-Za-z0-9._-]{0,72}$/;

/** Manifiesto (onboarding.v4.assignment-board-manifest.v1): preguntas y subtareas hoja; sin personas. */
export function boardManifest(data,board){
 const boardId=typeof board==='string'?board:boardIdFor(board);
 const S=data.story,area=code=>TEAM_AREAS[code]?code:'PM',items=[],seen=new Set();
 const add=(kind,id,code)=>{const key=`${kind}:${id}`;if(!ITEM_ID.test(id)||seen.has(key))return;seen.add(key);items.push({key,kind,area:area(code),label:id});};
 for(const q of list(S.questions))add('question',text(q.ID),row(S.questionAreas?.[q.ID])?.area);
 for(const w of list(data.wbs))if(w.leaf)add('task',text(w.id),w.area);
 return {schema:'onboarding.v4.assignment-board-manifest.v1',boardId,title:`${text(S.title).slice(0,180)||'Requerimiento'} · ${text(S.id)}`.slice(0,200),
  areas:Object.entries(TEAM_AREAS).map(([code,teamAreaId])=>({code,label:AREAS[code],teamAreaId})),items};
}

/**
 * Copia para el cliente (ADR-013): solo Resumen, Tareas sin personas ni horas, Criterios y
 * pruebas, Fases y Documento. Sin preguntas internas, reglas/roles/riesgos, tablero, enlaces
 * internos, ruta de gates ni nombres de personas.
 */
export function clientDiscoveryData(data,{createdAt,expiresAt}){
 const d=structuredClone(data),S=d.story;
 Object.assign(S,{questions:[],questionAreas:{},rules:[],roles:[],risks:[],nfr:[],integrations:[],solicitante:'MobilityApps',po:'Por confirmar'});
 d.wbs=list(d.wbs).map(w=>({...w,hours:''}));
 d.fase6={...d.fase6,planning:list(d.fase6?.planning).map(p=>({...p,'Horas totales (suma manual)':''})),gate:[]};
 d.doc={...d.doc,raci:[]};
 d.cps=[];d.todo=[];
 d.verify={ran:false,items:[],result:'',ok:false};
 Object.assign(d,{board:null,next:null,v4Case:null,docVersions:null,links:null});
 delete d.handoff;
 d.estimate={label:'Propuesto IA',stories:[],approvedHours:null,factors:{note:'La versión del cliente no incluye horas.'},capacity:{status:'pendiente',weeks:[],note:'Calendario pendiente. No hay semanas calculadas.'},criticalPath:{status:'pendiente',steps:[],note:'La entrega al cliente es por fase, no por subtarea.'},matrix:{status:'pendiente',counts:{critico:0,alto:0,medio:0},unclassified:[],note:'Sin criticidad en la versión del cliente.'},delivery:{note:'La entrega al cliente es por fase, no por subtarea.'},validation:{vistoBueno:null,ajuste:null,estado:'Propuesto IA',note:'Pendiente de aprobación.'},talk:null};
 d.sources=list(d.sources).filter(s=>/^Azure #|^Adjunto /.test(text(s))).map(s=>text(s).replace(/^Azure #(\d+).*$/,'Requerimiento #$1'));
 d.texts={...d.texts,regenNote:'',genNote:'versión para el cliente · contenido «Propuesto IA» sin aprobar',verifyNote:''};
 d.client={createdAt,expiresAt};
 return redactEmails(d);
}

// NFR-03: la copia del cliente no lleva correos, tampoco en texto libre (TRUST 5 FND-3).
const EMAIL=/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
function redactEmails(value){
 if(typeof value==='string')return value.replace(EMAIL,'[correo omitido]');
 if(Array.isArray(value))return value.map(redactEmails);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[redactEmails(k),redactEmails(v)]));
 return value;
}

/** DATA embebido en una página publicada (mismo formato que escribe renderDiscoveryPage). */
export function readPublishedData(html){
 const m=text(html).match(/^const DATA = (\{.*\});$/m);
 if(!m)return null;
 try{return row(JSON.parse(m[1]));}catch{return null;}
}

let templateCache=null;
function template(){
 if(!templateCache)templateCache=readFileSync(path.join(import.meta.dirname,'discovery-report-template.html'),'utf8');
 return templateCache;
}
const escapeHtml=v=>text(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const escapeCssString=v=>text(v).replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/[\r\n\u2028\u2029<]/g,' ');

/** Página publicada: plantilla + DATA embebido (mismo mecanismo que build.py del dashboard sfa).
 * Una sola pasada con función de reemplazo: ningún texto del caso se interpreta como patrón `$`
 * ni se vuelve a escanear como marcador (TRUST 5 FND-1). `<`, U+2028 y U+2029 van escapados para
 * que el DATA no cierre el script y quede en una sola línea legible (FND-2). */
export function renderDiscoveryPage(data){
 const payload=JSON.stringify(data).replace(/[<\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
 const values={
  '__TITLE__':escapeHtml(`Reporte de descubrimiento — ${data.story.title}`),
  '__DOC_HEADER__':escapeCssString(data.doc.header),
  '__DOC_VERSION__':escapeCssString(data.story.revisions.at(-1)?.Version||'v1'),
  '/*__DATA__*/null':payload,
  '/*__ENRICH_ROUTE__*/':routeEnrichQuestion.toString(),
 };
 const seen=new Set();
 return template().replace(/__TITLE__|__DOC_HEADER__|__DOC_VERSION__|\/\*__DATA__\*\/null|\/\*__ENRICH_ROUTE__\*\//g,m=>{if(seen.has(m))return m;seen.add(m);return values[m];});
}
