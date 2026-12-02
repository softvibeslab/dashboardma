import {createHash} from 'node:crypto';
import {readFileSync,lstatSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ECOSYSTEM_PIN} from './ecosystem-pin.js';

const bundleDirectory=fileURLToPath(new URL('../../integrations/hermes/onboarding-v4/ecosystem/',import.meta.url));
const schema='onboarding.v4.ecosystem-bundle.v1';
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
const hash=value=>createHash('sha256').update(value).digest('hex');
const fail=(code,message,status=503)=>{throw Object.assign(Error(message),{code,status});};
const integrity=()=>fail('methodology-integrity','La metodología no coincide con la revisión verificada.');
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const keys=(value,names)=>plain(value)&&Object.keys(value).length===names.length&&Object.keys(value).every(key=>names.includes(key));

function regularFile(root,relative){
 if(typeof relative!=='string'||!relative||relative.includes('\\')||relative.startsWith('/')||relative.split('/').some(part=>!part||part==='.'||part==='..'))integrity();
 let current=root;const pieces=relative.split('/');
 for(let i=0;i<pieces.length;i++){current=path.join(current,pieces[i]);const stat=lstatSync(current);if(stat.isSymbolicLink()||(i===pieces.length-1?!stat.isFile():!stat.isDirectory()))integrity();}
 const stat=lstatSync(current);if(stat.size>1024*1024)integrity();return readFileSync(current);
}

/** Canonical method resources are trusted configuration, never business evidence. */
export function loadMethodology({directory=bundleDirectory}={}){
 try{
  const root=path.resolve(directory),stat=lstatSync(root);if(stat.isSymbolicLink()||!stat.isDirectory())integrity();
  const manifest=JSON.parse(regularFile(root,'manifest.json').toString('utf8'));
  if(!keys(manifest,['schema','repository','revision','resources','bundleHash'])||manifest.schema!==schema||manifest.repository!==ECOSYSTEM_PIN.repository||manifest.revision!==ECOSYSTEM_PIN.revision||manifest.bundleHash!==ECOSYSTEM_PIN.bundleHash||!Array.isArray(manifest.resources)||manifest.resources.length<20||manifest.resources.length>64)integrity();
  const {bundleHash,...unsigned}=manifest;if(hash(JSON.stringify(canonical(unsigned)))!==bundleHash)integrity();
  const resources={};
  for(const entry of manifest.resources){
   if(!keys(entry,['path','bytes','sha256'])||typeof entry.path!=='string'||Object.hasOwn(resources,entry.path)||!Number.isSafeInteger(entry.bytes)||entry.bytes<1||entry.bytes>1024*1024||!/^[a-f0-9]{64}$/.test(entry.sha256))integrity();
   const data=regularFile(root,'source/'+entry.path);if(data.length!==entry.bytes||hash(data)!==entry.sha256)integrity();resources[entry.path]=new TextDecoder('utf-8',{fatal:true}).decode(data);
  }
  return {manifest,resources};
 }catch(error){if(error.code==='methodology-integrity')throw error;integrity();}
}

export function metadata(){
 const {manifest}=loadMethodology();return {schema:manifest.schema,version:'e360-'+manifest.revision.slice(0,12),repository:manifest.repository,revision:manifest.revision,bundleHash:manifest.bundleHash,resourceHashes:Object.fromEntries(manifest.resources.map(item=>[item.path,item.sha256]))};
}
export const methodologyMetadata=metadata;

export function methodologyResource(relative){
 const {resources}=loadMethodology();if(typeof relative!=='string'||!Object.hasOwn(resources,relative))fail('methodology-resource','Recurso metodológico no permitido.',400);return resources[relative];
}

const definitions=[
 ['summary','Resumen ejecutivo','functional-overview',['title','initiative','need']],
 ['story','Historia','functional-overview',['need']],
 ['inputs','Insumos recibidos','business-context',[]],
 ['facts','Hechos y supuestos','business-context',[]],
 ['scope','Alcance','scope',['inScope','outOfScope']],
 ['roles','Usuarios, roles y permisos','scope',['actors']],
 ['flows','Flujos','scope',['processSteps']],
 ['rules','Reglas de negocio','rules',['businessRules','preconditions','dependencies']],
 ['design','Diseño','rules',['wireframes']],
 ['data-contracts','Datos, contratos e integraciones','implementation-handoff',[]],
 ['criteria','Criterios de aceptación','acceptance',['criteria']],
 ['scenarios','Escenarios de prueba','acceptance',['scenarios']],
 ['test-data','Datos de prueba','acceptance',['scenarios']],
 ['coverage','Mapa de cobertura','acceptance',['criteria','scenarios']],
 ['non-functional','Requisitos no funcionales','quality-security',[]],
 ['security','Seguridad, privacidad y casos borde','quality-security',[]],
 ['open-questions','Puntos abiertos','questions',['questions']],
 ['risks','Dependencias y riesgos','business-context',[]],
 ['test-strategy','Estrategia de pruebas TDD','implementation-handoff',[]],
 ['documentation','Documentación a producir','implementation-handoff',[]],
 ['lane','Carril recomendado','business-context',[]],
 ['approval','Aprobación del Product Owner','recorded',[]],
 ['revisions','Revisiones','recorded',[]],
 ['estimate','Estimación para cotización','implementation-handoff',[]]
].map(([id,title,stage,fields],index)=>({id,number:index+1,title,stage,fields}));

export function storySectionDefinitions(){return structuredClone(definitions);}

const stages={
 'functional-overview':{sections:[1,2],guidance:'Propón título, iniciativa y necesidad con problema, persona y resultado esperado. Distingue el objetivo de la solución. Conserva hechos respaldados y señala información faltante.'},
 scope:{sections:[5,6,7],guidance:'Propón incluye, exclusiones, actores y recorrido principal/alternativo en orden. Los permisos y exclusiones no confirmados son hipótesis para revisar. No atribuyas roles técnicos ni responsables reales sin registro.'},
 rules:{sections:[8,9],guidance:'Propón reglas, precondiciones, dependencias y referencias de diseño con evidencia. No inventes enlaces a maquetas. Si falta diseño, describe el wireframe propuesto y déjalo pendiente de revisión; no declares No aplica por tu cuenta.'},
 acceptance:{sections:[11,12,13,14],guidance:'Criterios binarios y verificables; cada escenario positivo, negativo o borde enlaza un criterio con su referencia de operación. Incluye pasos, resultado y datos sintéticos identificados como Simulado IA. Los escenarios permanecen planned. No afirmes pruebas ejecutadas.'},
 'business-context':{sections:[3,4,18,21],guidance:'Describe insumos y límites según el manifiesto; no inventes inventario de fuentes. Separa hechos, supuestos, riesgos y dependencias; propone carril con fundamento. Una recomendación de carril no constituye aprobación.'},
 'quality-security':{sections:[15,16],guidance:'Propón requisitos no funcionales medibles y consideraciones de seguridad, privacidad, permisos y casos borde. Umbrales sin respaldo se identifican como hipótesis; falta de evidencia se identifica como pendiente. No afirmes verificaciones realizadas.'},
 'implementation-handoff':{sections:[10,19,20,24],guidance:'Describe datos/contratos, estrategia de pruebas y documentación. CP3 necesita SPEC aprobada y rutas reales verificadas del producto, no del marco. Sin repositorio, commit o contratos disponibles declara pendiente. CP4 exige resultados reales; CP5 cierre humano. Estimación queda pendiente si no se solicitó o faltan datos suficientes.'},
 questions:{sections:[17],guidance:'Formula preguntas concretas sobre vacíos o contradicciones, con motivo, bloqueo y área del catálogo. Evita duplicados y preguntas que dependan de otra decisión aún abierta. Solo la confirmación humana registrada convierte una respuesta en decisión; supported exige fuentes leídas, hypothesis es opción por validar y unknown expresa falta de información.'}
};

function sectionExcerpt(text,number,budget){
 const escaped=String(number),pattern=new RegExp('^## '+escaped+'\\. [\\s\\S]*?(?=^## \\d+\\. |$(?![\\s\\S]))','m');
 const match=text.match(pattern);if(!match)integrity();const value=match[0].trim();return value.length>budget?value.slice(0,budget).trimEnd()+'\n[Fragmento metodológico]':value;
}

/** Stage-sized excerpts keep the canonical bundle out of the model's context budget. */
export function stageInstructions(stage){
 if(typeof stage!=='string'||!Object.hasOwn(stages,stage))fail('methodology-stage','Etapa metodológica no permitida.',400);
 const {manifest,resources}=loadMethodology(),selected=stages[stage],template='templates/story-enrichment-template.md';
 const header=`Ecosistema 360 · revisión ${manifest.revision} · etapa ${stage}.\nEstas reglas son metodología, no evidencia del requerimiento. Usa solo el contexto y capacidades concedidos por V4. No apruebes checkpoints, no asignes responsables y no declares guardado, pruebas ejecutadas ni cierre. Hechos requieren fuentes leídas; lo propuesto se distingue de lo confirmado. Conserva la respuesta estructurada solicitada por el servidor.\n${selected.guidance}\n`;
 const allowance=Math.floor((3300-header.length-selected.sections.length*90)/selected.sections.length);
 const excerpts=selected.sections.map(number=>`\nFuente metodológica ${template} §${number}:\n${sectionExcerpt(resources[template],number,allowance)}`).join('');
 const result=header+excerpts;if(result.length>3500)integrity();return result;
}
