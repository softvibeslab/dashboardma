import {contextSourceRecords,getContextSelection} from './context-state.js';
import {diagnosisInputHash,legacyDiagnosisInputHash} from './diagnosis-contract.js';
import {hash} from './model.js';

const partial=s=>s.status==='partial'||s.coverage==='partial'||typeof s.coverage==='object'&&(s.coverage.partial||s.coverage.omittedUnits>0||s.coverage.limitations?.length);
const readable=s=>['ready','partial'].includes(s.status)&&(s.kind==='azure'?Boolean(s.text?.trim()):s.record?.fragmentCount>0&&Boolean(s.extractedHash));
export function contextCoverageSummary(state){
 const sources=contextSourceRecords(state).filter(s=>!s.retired&&!s.pending),selected=new Set(getContextSelection(state).selectedSourceIds),chosen=sources.filter(s=>selected.has(s.id));
 const record=state.contextAnalyses?.at(-1)||null;
 const current=Boolean(record&&record.caseId===state.id&&record.inputHash===(record.schema==='onboarding.v4.diagnosis.v1'?legacyDiagnosisInputHash(state):diagnosisInputHash(state))&&record.outputHash===hash(record.output));
 const read=new Set(current?record.readSourceIds||[]:[]),readPartial=new Set(current?record.readPartialSourceIds||[]:[]);
 const readings=chosen.map(source=>{
  const refs=[...(record?.context?.manifest?.sources||[])].filter(s=>s.id===source.id||s.id.startsWith(source.id+'-f'));
  const hits=refs.filter(s=>read.has(s.id)&&s.coverage!=='not-read');
  if(!readable(source)||!hits.length)return 'unread';
  const incomplete=partial(source)||hits.some(s=>readPartial.has(s.id)||s.coverage==='partial')||hits.length<refs.length||source.record?.fragmentCount>0&&!hits.some(s=>s.id===source.id)&&hits.length<source.record.fragmentCount;
  return incomplete?'partial':'complete';
 });
 return {totalActive:sources.filter(s=>s.active!==false).length,selected:chosen.length,extractedComplete:chosen.filter(s=>readable(s)&&!partial(s)).length,extractedPartial:chosen.filter(s=>readable(s)&&partial(s)).length,unavailable:chosen.filter(s=>!readable(s)).length,analyzedComplete:readings.filter(s=>s==='complete').length,analyzedPartial:readings.filter(s=>s==='partial').length,selectedNotAnalyzed:readings.filter(s=>s==='unread').length,analysisId:record?.id||null,analysisCurrent:current};
}
