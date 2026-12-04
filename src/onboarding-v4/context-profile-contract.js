import {createHash} from 'node:crypto';

export const CONTEXT_PROFILE_FIELDS=Object.freeze(['relationship','engagement','purpose','organizationLabel','productLabel','productVersion','businessObjective','currentOperation','productBaselineSourceIds','requirementSourceIds']);
const enums={relationship:['unspecified','prospect','customer'],engagement:['unspecified','presales','project'],purpose:['unspecified','acquisition','configuration','adaptation','new-development']};
const texts={organizationLabel:200,productLabel:200,productVersion:120,businessObjective:2000,currentOperation:2000};
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const bad=(code,message)=>{throw Object.assign(Error(message),{status:400,code});};
export function contextProfileValues(profile){return Object.fromEntries(CONTEXT_PROFILE_FIELDS.map(k=>[k,structuredClone(profile[k])]));}
export function contextProfileBinding(state){return state.contextProfile?{version:state.contextProfile.version,...contextProfileValues(state.contextProfile)}:null;}
export function contextProfileHash(state){const value=contextProfileBinding(state);return value?createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex'):null;}
export function validateContextProfile(input,{sources=[],selectedSourceIds=[]}={}){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).sort().join(',')!==[...CONTEXT_PROFILE_FIELDS].sort().join(','))bad('context-profile-input','Completa los campos del contexto sin campos adicionales.');
 const value={};
 for(const [k,allowed] of Object.entries(enums)){if(!allowed.includes(input[k]))bad('context-profile-input','Clasificación de contexto inválida.');value[k]=input[k];}
 for(const [k,max] of Object.entries(texts)){if(typeof input[k]!=='string'||input[k].length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input[k]))bad('context-profile-input','Texto de contexto inválido.');value[k]=input[k].trim();}
 const available=new Set(sources.filter(s=>s.active!==false&&!s.retired&&selectedSourceIds.includes(s.id)).map(s=>s.id));
 for(const k of ['productBaselineSourceIds','requirementSourceIds']){
  if(!Array.isArray(input[k])||input[k].length>40||new Set(input[k]).size!==input[k].length)bad('context-profile-input','Selecciona hasta 40 fuentes sin repetir.');
  if(input[k].some(id=>typeof id!=='string'||!available.has(id)))bad('context-profile-source','Selecciona versiones activas incluidas en el contexto del caso.');
  value[k]=[...input[k]].sort();
 }
 return value;
}
export function contextProfileWarnings(state,sources=[],selectedSourceIds=[]){
 const p=state.contextProfile;if(!p)return [];
 const warnings=[],selected=new Set(selectedSourceIds),ids=[...new Set([...p.productBaselineSourceIds,...p.requirementSourceIds])];
 const missing=ids.filter(id=>!selected.has(id)||!sources.some(s=>s.id===id&&s.active!==false&&!s.retired));
 const unread=ids.filter(id=>sources.some(s=>s.id===id&&!['ready','partial'].includes(s.status)));
 if(['configuration','adaptation'].includes(p.purpose)&&!p.productBaselineSourceIds.some(id=>selected.has(id)&&sources.some(s=>s.id===id&&s.active!==false&&!s.retired&&s.status==='ready')))warnings.push({code:'product-baseline-missing',message:'Falta evidencia completa del comportamiento actual del producto.',sourceIds:[...p.productBaselineSourceIds]});
 if(missing.length)warnings.push({code:'source-no-longer-selected',message:'Hay referencias de contexto que ya no están activas o seleccionadas.',sourceIds:missing});
 if(unread.length)warnings.push({code:'source-not-readable',message:'Hay fuentes del contexto que todavía no tienen lectura utilizable.',sourceIds:unread});
 return warnings;
}
