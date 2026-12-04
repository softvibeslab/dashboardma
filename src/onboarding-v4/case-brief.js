import {hash} from './model.js';
import {contextCoverageSummary} from './context-coverage.js';

/**
 * Brief del caso (feature 2026-12-03-v4-azure-import-enriquecimiento-inicial,
 * E4 · REQ-013/014 · resuelve Q-06).
 *
 * Resumen persistente ≤ 4 KB con el estado real del expediente: secciones pobladas y
 * vacíos, preguntas abiertas/bloqueantes, fuentes legibles y no leídas con su motivo, y
 * el siguiente paso sugerido. Se regenera al terminar el job inicial y en cada
 * enrichment-applied / answer-confirmed / review-points-adopted / azure-refresh; el
 * catálogo lo antepone como fragmento fijo citable (`case.<id>.brief`) y su huella queda
 * en el manifiesto. Nunca inventa contenido: solo refleja lo que ya vive en el caso.
 */
const SCHEMA='onboarding.v4.case-brief.v1';
const MAX_BYTES=4096;
const TEXT_BUDGET=2600;
const now=()=>new Date().toISOString();
const bytes=value=>Buffer.byteLength(typeof value==='string'?value:JSON.stringify(value));
const SECTION_LABELS={title:'título',initiative:'iniciativa',need:'necesidad',inScope:'alcance',outOfScope:'fuera de alcance',actors:'actores',processSteps:'proceso',businessRules:'reglas',preconditions:'precondiciones',dependencies:'dependencias',wireframes:'maqueta',criteria:'criterios',scenarios:'escenarios'};
const INGEST_REASON={'skipped-unsupported':'unsupported-format'};

function clip(value,max){
 const text=String(value||'').replace(/\s+/g,' ').trim();
 return bytes(text)<=max?text:text.slice(0,max-1)+'…';
}

export function composeBrief(state){
 const functional=state.functional||{};
 const populated=[],gaps=[];
 for(const [field,label] of Object.entries(SECTION_LABELS)){
  const value=functional[field];
  const filled=typeof value==='string'?Boolean(value.trim()):Array.isArray(value)&&value.length>0;
  const declared=state.sectionDeclarations?.[field]?.status==='not-applicable';
  (filled||declared?populated:gaps).push(field);
 }
 const open=(functional.questions||[]).filter(q=>!String(q.answer||'').trim());
 const blocking=open.filter(q=>q.blocking);
 const notRead={};
 for(const ingest of state.vaultIngests||[])for(const item of ingest.items||[]){
  const reason=item.outcome==='failed'?item.errorCode||'error':INGEST_REASON[item.outcome]??null;
  if(reason)notRead[reason]=(notRead[reason]||0)+1;
 }
 const coverage=contextCoverageSummary(state),readable=coverage.extractedComplete+coverage.extractedPartial;
 const nextAction=blocking.length?`Responder ${blocking.length} pregunta(s) bloqueante(s) del equipo.`
  :gaps.length?`Completar las secciones pendientes: ${gaps.slice(0,5).map(f=>SECTION_LABELS[f]).join(', ')}${gaps.length>5?'…':''}.`
  :state.workflowState==='accepted'?'Funcional aceptado: preparar el relevo a desarrollo.'
  :'Revisar el funcional con el equipo y enviarlo a aceptación.';
 const lines=[
  `Resumen del caso · ${clip(functional.title||'Sin título',160)}`,
  // Sin la revisión del caso: el brief solo cambia cuando cambia el contenido que resume.
  `Estado: ${state.workflowState||'draft'} · Versión funcional ${state.functionalVersion||0}`,
  state.contextProfile?`Contexto declarado: ${state.contextProfile.relationship} · ${state.contextProfile.engagement} · ${state.contextProfile.purpose} · ${clip(state.contextProfile.productLabel,120)}`:null,
  functional.need?`Necesidad: ${clip(functional.need,400)}`:null,
  `Secciones completas (${populated.length}): ${populated.map(f=>SECTION_LABELS[f]).join(', ')||'ninguna'}`,
  `Secciones pendientes (${gaps.length}): ${gaps.map(f=>SECTION_LABELS[f]).join(', ')||'ninguna'}`,
  `Preguntas abiertas: ${open.length} (${blocking.length} bloqueantes)`,
  ...blocking.slice(0,3).map(q=>`- Bloqueante ${q.id}: ${clip(q.text,180)}`),
  `Fuentes seleccionadas: ${coverage.selected} · Texto extraído: ${readable} (${coverage.extractedPartial} parciales) · Analizadas: ${coverage.analyzedComplete} completas, ${coverage.analyzedPartial} parciales`+(Object.keys(notRead).length?` · No leídas: ${Object.entries(notRead).map(([reason,count])=>`${reason}×${count}`).join(', ')}`:''),
  `Siguiente paso: ${nextAction}`
 ].filter(Boolean);
 let text=lines.join('\n');
 if(bytes(text)>TEXT_BUDGET)text=text.slice(0,TEXT_BUDGET-12)+'\n…(recortado)';
 const brief={schema:SCHEMA,generatedAt:now(),title:clip(functional.title||'Sin título',160),workflowState:state.workflowState||'draft',functionalVersion:state.functionalVersion||0,
  sections:{populated,gaps},questions:{open:open.length,blocking:blocking.length},
  sources:{readable,notRead,coverage},nextAction:clip(nextAction,200),text,hash:hash(text)};
 // Tope duro: si el envoltorio excede 4 KB, el texto cede espacio y lo declara.
 while(bytes(brief)>MAX_BYTES&&brief.text.length>80){
  brief.text=brief.text.slice(0,Math.max(60,brief.text.length-400))+'\n…(recortado)';
  brief.hash=hash(brief.text);
 }
 return brief;
}

/**
 * Regenera el brief con el escritor único; sin cambios de contenido no hay escritura.
 * No consume revisión: es metadato derivado del caso y un bump en segundo plano
 * invalidaría el expectedRevision que el cliente acaba de recibir.
 */
export class BriefService{
 constructor({store}={}){this.store=store;}
 async refresh(caseId){
  return this.store.serial(async()=>{
   const state=await this.store.read(caseId);if(!state)return null;
   const next=composeBrief(state);
   if(state.brief?.hash===next.hash)return state.brief;
   next.version=(state.brief?.version||0)+1;
   state.brief=next;
   state.audit||=[];
   state.audit.push({type:'brief.updated',actor:'system',at:now(),revision:state.revision,version:next.version,hash:next.hash});
   await this.store.write(state);
   return next;
  });
 }
}
