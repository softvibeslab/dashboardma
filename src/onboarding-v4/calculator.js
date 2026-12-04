/** DEV PERT verified against the received PDF. Rational arithmetic; no calendar inference. */
import {fail} from './model.js';
const bad=()=>fail(400,'invalid-estimate','Revisa las horas PERT, su orden, el ajuste y la política de unitarias.');
const gcd=(a,b)=>b?gcd(b,a%b):a;
const rational=(n,d=1n)=>{const g=gcd(n,d);return {n:n/g,d:d/g};};
const add=(a,b)=>rational(a.n*b.d+b.n*a.d,a.d*b.d);
const times=(a,n,d=1n)=>rational(a.n*n,a.d*d);
const zero=()=>rational(0n);
const exact=a=>({numerator:String(a.n),denominator:String(a.d)});
const display=a=>{const scaled=a.n*100n,q=scaled/a.d,r=scaled%a.d,cents=q+(r*2n>=a.d?1n:0n);return `${cents/100n}.${String(cents%100n).padStart(2,'0')}`;};
const hours=value=>{if(typeof value!=='string'||! /^(0|[1-9]\d{0,6})(\.\d{1,2})?$/.test(value))bad();const[a,b='']=value.split('.'),n=BigInt(a)*100n+BigInt(b.padEnd(2,'0'));if(n>100000000n)bad();return rational(n,100n);};
const short=(value,max=4000)=>typeof value==='string'&&value.length<=max;
const id=value=>typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/.test(value);
const keys=(value,allowed)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(k=>allowed.includes(k));

export function calculateDevelopmentEstimate(rows,{functionalVersion,functionalHash,preparedBy,now=new Date().toISOString(),explicitUnitTestingTaskIds=[]}={}){
 if(!Array.isArray(rows)||rows.length>1000||new Set(rows.map(r=>r?.id)).size!==rows.length||new Set(rows.map(r=>r?.taskId)).size!==rows.length)bad();
 if(!Array.isArray(explicitUnitTestingTaskIds))bad();
 if(explicitUnitTestingTaskIds.length)fail(409,'unit-testing-overlap','El factor del 10% no se puede sumar a tareas de unitarias ya desglosadas. Revisa la política antes de calcular.');
 let subtotal=zero(),approved=zero(),knownTotal=zero(),missing=0,pending=0;
 const results=rows.map(row=>{
  if(!keys(row,['id','taskId','areaId','requirementApproval','optimisticHours','mostLikelyHours','pessimisticHours','unitTestingRate','dependencyAdjustment','basis','sourceRefs','assumptions'])||!id(row.id)||!id(row.taskId)||!id(row.areaId)||!['pending','approved'].includes(row.requirementApproval)||row.unitTestingRate!=='0.10'||row.basis!=='human-estimate'||![row.sourceRefs,row.assumptions].every(a=>Array.isArray(a)&&a.length<=100&&a.every(v=>short(v))))bad();
  const a=row.dependencyAdjustment;
  if(!keys(a,['status','hours','reason'])||!['unconfirmed','not-applicable','confirmed-hours'].includes(a.status)||!short(a.reason)||a.status!=='unconfirmed'&&!a.reason.trim())bad();
  if(a.status!=='confirmed-hours'&&a.hours!==null)bad();
  const adjustment=a.status==='confirmed-hours'?hours(a.hours):zero();
  const input=[row.optimisticHours,row.mostLikelyHours,row.pessimisticHours];
  if(input.some(v=>v===null)){if(!input.every(v=>v===null))bad();missing++;return {id:row.id,taskId:row.taskId,pertHours:null,unitTestingHours:null,subtotalHours:null,dependencyHours:null,totalHours:null,exact:null,status:'not-estimated'};}
  const[o,m,p]=input.map(hours);if(o.n*m.d>m.n*o.d||m.n*p.d>p.n*m.d)bad();
  const e=times(add(add(o,times(m,4n)),p),1n,6n),unit=times(e,1n,10n),sub=add(e,unit);
  subtotal=add(subtotal,sub);if(row.requirementApproval==='approved')approved=add(approved,sub);
  let total=null;if(a.status==='unconfirmed')pending++;else{total=add(sub,adjustment);knownTotal=add(knownTotal,total);}
  return {id:row.id,taskId:row.taskId,pertHours:display(e),unitTestingHours:display(unit),subtotalHours:display(sub),dependencyHours:a.status==='unconfirmed'?null:display(adjustment),totalHours:total?display(total):null,exact:{pert:exact(e),unitTesting:exact(unit),subtotal:exact(sub),total:total?exact(total):null},status:total?'estimated':'adjustment-pending'};
 });
 return {schema:'onboarding.v4.development-estimate.v1',method:'pert-1-4-1',methodVersion:1,unit:'hours',rounding:{displayDecimals:2,mode:'half-up',intermediate:'none'},functionalVersion,functionalHash,preparedBy,preparedAt:now,rows:structuredClone(rows),results,totals:{subtotalHours:display(subtotal),approvedSubtotalHours:display(approved),knownTotalHours:display(knownTotal),totalHours:!missing&&!pending?display(knownTotal):null,estimatedCount:rows.length-missing,missingCount:missing,pendingAdjustmentCount:pending,complete:rows.length>0&&!missing&&!pending}};
}
