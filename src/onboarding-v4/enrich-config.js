import path from 'node:path';
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import {fail} from './model.js';
import {ECOSYSTEM_STAGES} from './ecosystem-contract.js';

/**
 * Configuración del enriquecimiento automático al importar
 * (feature 2026-12-03-v4-azure-import-enriquecimiento-inicial, E2 · REQ-008/009).
 *
 * Entidad única `data/onboarding-v4/enrich-config.json` con un solo escritor y
 * escritura atómica (tmp + rename). Cada cambio queda versionado en `history`
 * con el actor y el estado previo. El flag arranca APAGADO: nadie hereda el
 * disparo automático sin una decisión del administrador.
 */
const SCHEMA='onboarding.v4.enrich-config.v1';
const STAGE_IDS=ECOSYSTEM_STAGES.map(s=>s.id);
const MODES=new Set(['full','diagnose-only']);
const now=()=>new Date().toISOString();
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const exact=(value,keys)=>{if(!plain(value)||Object.keys(value).some(k=>!keys.includes(k)))fail(400,'invalid-input','La configuración contiene campos no admitidos.');};

export function defaultEnrichConfig(){
 return {schema:SCHEMA,revision:0,flag:{enabled:false},discoveryReport:{auto:false},
  presets:[{id:'full',name:'Enriquecimiento completo',stages:[...STAGE_IDS],mode:'full',active:true}],
  caps:{perImportRuns:8,dailyRuns:100},updatedBy:null,updatedAt:null,history:[]};
}

function validate(input){
 exact(input,['expectedRevision','flag','caps','presets','discoveryReport']);
 if('discoveryReport' in input){exact(input.discoveryReport,['auto']);if(typeof input.discoveryReport.auto!=='boolean')fail(400,'invalid-input','discoveryReport.auto debe ser verdadero o falso.');}
 if(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<0)fail(400,'invalid-input','Revisión de configuración inválida.');
 exact(input.flag,['enabled']);if(typeof input.flag.enabled!=='boolean')fail(400,'invalid-input','El flag debe ser verdadero o falso.');
 exact(input.caps,['perImportRuns','dailyRuns']);
 if(!Number.isSafeInteger(input.caps.perImportRuns)||input.caps.perImportRuns<1||input.caps.perImportRuns>50)fail(400,'invalid-input','El tope por importación debe estar entre 1 y 50.');
 if(!Number.isSafeInteger(input.caps.dailyRuns)||input.caps.dailyRuns<1||input.caps.dailyRuns>1000)fail(400,'invalid-input','El tope diario debe estar entre 1 y 1000.');
 if(!Array.isArray(input.presets)||!input.presets.length||input.presets.length>10)fail(400,'invalid-input','Define entre 1 y 10 presets.');
 const ids=new Set();
 for(const preset of input.presets){
  exact(preset,['id','name','stages','mode','active']);
  if(typeof preset.id!=='string'||!/^[a-z0-9][a-z0-9-]{0,39}$/.test(preset.id)||ids.has(preset.id))fail(400,'invalid-input','Identificador de preset inválido o repetido.');
  ids.add(preset.id);
  if(typeof preset.name!=='string'||!preset.name.trim()||preset.name.length>80)fail(400,'invalid-input','El nombre del preset debe tener entre 1 y 80 caracteres.');
  if(!Array.isArray(preset.stages)||!preset.stages.length||new Set(preset.stages).size!==preset.stages.length||preset.stages.some(id=>!STAGE_IDS.includes(id)))fail(400,'invalid-input','Las etapas del preset deben existir en el Ecosistema 360, sin repetirse.');
  if(!MODES.has(preset.mode))fail(400,'invalid-input','El modo del preset debe ser full o diagnose-only.');
  if(typeof preset.active!=='boolean')fail(400,'invalid-input','Indica si el preset está activo.');
 }
 if(input.presets.filter(p=>p.active).length!==1)fail(400,'invalid-input','Debe haber exactamente un preset activo.');
}

export class EnrichConfigService{
 constructor({dataDir}={}){
  if(!dataDir)throw Error('EnrichConfigService requiere dataDir.');
  this.dataDir=dataDir;this.file=path.join(dataDir,'enrich-config.json');this.queue=Promise.resolve();
 }
 serial(fn){const run=this.queue.then(fn);this.queue=run.then(()=>{},()=>{});return run;}
 async read(){
  try{
   const value=JSON.parse(await readFile(this.file,'utf8'));
   if(value?.schema!==SCHEMA)fail(503,'config-integrity','La configuración de enriquecimiento requiere revisión operativa.');
   // Campo agregado por la feature reporte-descubrimiento: archivos previos lo heredan apagado.
   return {discoveryReport:{auto:false},...value};
  }catch(e){if(e.code==='ENOENT')return defaultEnrichConfig();throw e;}
 }
 /** Preset vigente SOLO si el flag está encendido; null apaga el disparo completo. */
 async activePreset(){const config=await this.read();return config.flag.enabled?config.presets.find(p=>p.active)||null:null;}
 async update(actor,input){
  if(!actor?.authenticated||!actor.id)fail(401,'authentication','Identificación requerida.');
  validate(input);
  return this.serial(async()=>{
   const current=await this.read();
   if(input.expectedRevision!==current.revision)fail(409,'stale-revision','La configuración cambió; revisa la versión vigente.',current.revision);
   const at=now();
   const next={schema:SCHEMA,revision:current.revision+1,
    flag:{enabled:input.flag.enabled},
    discoveryReport:{auto:Boolean(input.discoveryReport?.auto??current.discoveryReport?.auto??false)},
    presets:input.presets.map(p=>({id:p.id,name:p.name,stages:[...p.stages],mode:p.mode,active:p.active})),
    caps:{perImportRuns:input.caps.perImportRuns,dailyRuns:input.caps.dailyRuns},
    updatedBy:actor.id,updatedAt:at,
    history:[...current.history,{revision:current.revision+1,actor:actor.id,at,previous:{flag:current.flag,caps:current.caps,presets:current.presets}}].slice(-50)};
   await mkdir(this.dataDir,{recursive:true});
   const tmp=this.file+'.tmp';
   await writeFile(tmp,JSON.stringify(next,null,1),{mode:0o600});
   await rename(tmp,this.file);
   return next;
  });
 }
}
