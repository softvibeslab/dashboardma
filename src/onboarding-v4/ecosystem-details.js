import {createHash} from 'node:crypto';
import {contextDependencyHash} from './context-state.js';
import {metadata,storySectionDefinitions} from './ecosystem-methodology.js';

const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().filter(key=>value[key]!==undefined).map(key=>[key,canonical(value[key])])):value;
const hash=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');

/** Incorporated details are shared case material; pending proposals and job captures never are. */
export function getEcosystemDetails(state,methodology){
 const details=state.ecosystem?.acceptedDetails||[],latest=new Map();for(const detail of details)latest.set(detail.id,detail);
 if(!latest.size)return [];const method=methodology||metadata(),contextHash=contextDependencyHash(state);
 return [...latest.values()].map(detail=>({...structuredClone(detail),current:detail.contextDependencyHash===contextHash&&detail.methodology?.bundleHash===method.bundleHash&&(detail.fieldDependencies||[]).every(binding=>Object.hasOwn(state.functional,binding.field)&&hash(state.functional[binding.field])===binding.hash)}));
}

export function ecosystemDetailSources(state,methodology){
 const definitions=new Map(storySectionDefinitions().filter(d=>!d.fields.length&&d.stage!=='recorded').map(d=>[d.id,d])),labels={supported:'Sustentado en fuentes',hypothesis:'Hipótesis pendiente de validar',pending:'Información pendiente'};
 return getEcosystemDetails(state,methodology).filter(d=>d.current&&definitions.has(d.id)&&labels[d.basis]&&typeof d.text==='string'&&d.text.trim()&&d.acceptedBy&&d.acceptedAt).map(detail=>{
  const title=definitions.get(detail.id).title,contents={id:detail.id,title,text:detail.text,basis:detail.basis,sourceRefs:detail.sourceRefs||[],acceptedBy:detail.acceptedBy,acceptedAt:detail.acceptedAt,methodology:detail.methodology?.bundleHash};
  return {id:`ecosystem.${state.id}.${detail.id}`,kind:'derived-proposal',scope:'case',projectId:null,parentId:`ecosystem.${state.id}`,version:detail.version||1,contentHash:hash(contents),locator:`ecosystem.acceptedDetails.${detail.id}`,coverage:'complete',name:`Incorporado · ${title} · ${labels[detail.basis]}`,basis:detail.basis,decisionState:'incorporated-not-approved',text:`Apartado incorporado por una persona: ${title}.\nBase: ${labels[detail.basis]}. Incorporar no equivale a aprobar ni convierte hipótesis en hechos.\n${detail.text}`};
 });
}

export function ecosystemDetailDependency(state,ref){
 if(typeof ref!=='string'||!ref.startsWith(`ecosystem.${state.id}.`))return null;
 const source=ecosystemDetailSources(state).find(s=>s.id===ref);return source?{kind:'ecosystem-detail',sourceId:source.id,locator:source.locator,contentHash:hash({version:source.version,contentHash:source.contentHash})}:null;
}
