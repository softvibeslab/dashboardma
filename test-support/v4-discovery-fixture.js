import {randomUUID} from 'node:crypto';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {actor} from './v4-fixture.js';

// Fixtures compartidos del reporte de descubrimiento (service test + browser test).

/** Análisis sintético por sección, con las mismas columnas que la plantilla de enrich/sfa. */
export const syntheticAnalysis={
 funcional:{summary:'Resumen ejecutivo sintético: la exhibición de productos ordena el catálogo del promotor.',
  statement:'Como promotor quiero exhibir productos con existencias para decidir el acomodo.',role:'Promotor',design:'No existe',
  epics:['EP-01 Exhibición de catálogo'],excluded:['No se modifica el catálogo maestro'],
  integrations:[{Elemento:'Servicio de catálogo',Tipo:'API existente','Cambio esperado':'Ninguno',Responsable:'Backend'}],
  roles:[{Rol:'Promotor','Que puede hacer':'Ver la exhibición','Que no puede hacer':'Editar el catálogo'}],
  rules:[{ID:'BR-01',Regla:'Solo se exhiben productos con existencia.',Fuente:'Ticket Azure',Ejemplo:'EXH-001'}],
  nfr:[{ID:'NFR-01',Atributo:'Desempeño','Requisito medible':'El Home carga en menos de 2 segundos.'}],
  risks:[{Tipo:'Riesgo',Descripcion:'Servicio de catálogo caído.',Mitigacion:'Usar caché local.',Responsable:'Backend'}],
  flow:{main:['Abrir el Home','Consultar catálogo','Ver exhibición'],alt:['Servicio caído → último catálogo en caché']},
  designScreens:[{'Pantalla / componente':'Home','Existe en el diseno':'Sí',Observaciones:'Se agrega la exhibición'}],
  questions:[{ID:'Q-01',Categoria:'Alcance','Pregunta o supuesto':'¿Qué pasa cuando no hay existencias?','Recomendacion IA':'Mostrar estado vacío.','Impacto si se decide mal':'Confusión del promotor.','Para quien':'PO',Bloquea:'Sí',Estado:'Abierta'}],
  questionAreas:{'Q-01':{area:'QA',why:'Define el escenario vacío.'}},
  layers:['App móvil Android'],docFields:[{field:'Existencia',type:'Número',required:'Sí',description:'Existencia visible por producto',rule:'BR-01'}],
  todo:[{strong:'Revisión con el PO:',text:'aceptar o descartar los criterios propuestos.'}]},
 calidad:{ac:[{ID:'AC-01','Criterio (Dado / Cuando / Entonces)':'Filtrar catálogo por existencia.',Tipo:'Funcional','Estado PO':'Propuesto IA'}],
  esc:[{ID:'ESC-01','AC cubiertos':'AC-01',Tipo:'Funcional','Resultado esperado':'EXH-001 visible.',Datos:'DS-01','Nivel de prueba':'UI','Estado PO':'Propuesto IA'}],
  ds:[{ID:'DS-01',Descripcion:'Producto con existencia (simulado).',Registros:1,'Validado PO':'Propuesto IA'}],
  coverage:[{AC:'AC-01',Escenarios:'ESC-01',Estado:'Cubierto'}],
  tests:[{Escenario:'ESC-01','Prueba automatizada prevista':'exhibicion.spec'}]},
 plan:{phases:[{'Fase':'F0 Fundaciones',Contenido:'Badge y catálogo base','REQ cubiertos':'AC-01',Salida:'Exhibición visible'}],
  phaseNames:{F0:'Fundaciones'},
  wbs:[{id:'1',task:'Exhibición de productos',area:'AN',phase:'F0',dep:'—',leaf:false,parent:false,hours:''},
   {id:'1.1',task:'Badge de exhibición en Home',area:'AN',phase:'F0',dep:'—',leaf:true,parent:true,hours:'6'}],
  tdd:[{ID:'T01-test','AC / REQ':'AC-01',Tarea:'Prueba del badge en Home'},{ID:'T01-impl','AC / REQ':'AC-01',Tarea:'Implementar el badge'}],
  planning:[{'Fase':'F0 Fundaciones','Horas totales (suma manual)':'6','Fecha inicio':'Pendiente','Fecha fin':'Pendiente','Hito de salida':'Exhibición en Home','Aprobada por PO':'Pendiente'}],
  fase6Status:'Propuesta IA',gate:[{text:'El PO aprueba el desglose propuesto',done:false}]}};

/** Caso sintético con snapshot Azure importado (ticket 3675). */
export function caseWithAzure(){
 const snapshot={organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',root:{id:3675,rev:2,fields:{'System.TeamProject':'agileNestCorp','System.Title':'Exhibición de productos','System.Description':'Como promotor quiero exhibir productos del catálogo con existencias visibles para decidir el acomodo.'},comments:{items:[{id:1,version:1,text:'El acomodo cambia por temporada.'}]},attachments:[],relations:[]},children:[]};
 const state=createCase({id:randomUUID(),title:'Exhibición de productos',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 state.functional.title='Exhibición de productos';state.functional.need='Exhibir productos del catálogo.';
 state.sourceSnapshots=[{id:`AZ-3675-r2-${hash(snapshot).slice(0,12)}`,kind:'azure',version:1,sourceHash:hash(snapshot),retrievedAt:new Date().toISOString(),snapshot,sourceRefs:[]}];
 return state;
}

/** Respuestas por sección compacta (contrato real: worker Hermes corta la salida en 2000 tokens,
 * así que el servicio pide 8 secciones chicas y las fusiona por grupo funcional/calidad/plan). */
export const sectionResponses={
 resumen:(({summary,statement,role,design,epics,excluded,todo})=>({summary,statement,role,design,epics,excluded,todo}))(syntheticAnalysis.funcional),
 negocio:(({integrations,roles,rules,nfr,risks,flow})=>({integrations,roles,rules,nfr,risks,flow}))(syntheticAnalysis.funcional),
 preguntas:(({questions,questionAreas,designScreens,layers,docFields})=>({questions,questionAreas,designScreens,layers,docFields}))(syntheticAnalysis.funcional),
 criterios:(({ac,coverage})=>({ac,coverage}))(syntheticAnalysis.calidad),
 escenarios:(({esc,tests})=>({esc,tests}))(syntheticAnalysis.calidad),
 datos:(({ds})=>({ds}))(syntheticAnalysis.calidad),
 fases:(({phases,phaseNames,planning,fase6Status,gate})=>({phases,phaseNames,planning,fase6Status,gate}))(syntheticAnalysis.plan),
 wbs:(({wbs,tdd})=>({wbs,tdd}))(syntheticAnalysis.plan),
};

/** Lee el objeto DATA embebido en la página publicada. */
export function readEmbeddedData(html){
 const m=html.match(/const DATA = (\{[\s\S]*?\});\n/);
 if(!m)throw Error('DATA embebido no encontrado en la página');
 return JSON.parse(m[1].replaceAll('<\\/','</'));
}
