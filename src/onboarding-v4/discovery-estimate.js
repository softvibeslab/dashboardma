/** Propuesta de estimación front/back para el informe. No modifica calculator.js. */
const gcd=(a,b)=>b?gcd(b,a%b):a;
const rational=(n,d=1n)=>{const g=gcd(n<0n?-n:n,d<0n?-d:d);return {n:n/g,d:d/g};};
const add=(a,b)=>rational(a.n*b.d+b.n*a.d,a.d*b.d);
const mul=(a,n)=>rational(a.n*n,a.d);
const div=(a,n)=>rational(a.n,a.d*n);
const cmp=(a,b)=>a.n*b.d-b.n*a.d;
const zero=()=>rational(0n);
const display=a=>{const scaled=a.n*100n,q=scaled/a.d,r=scaled%a.d,cents=q+(r*2n>=a.d?1n:0n);return `${cents/100n}.${String(cents%100n).padStart(2,'0')}`;};
const list=v=>Array.isArray(v)?v:[];
const blank=()=>({status:'pendiente',pertHours:null,unitTestingHours:null,dependencyHours:null,totalHours:null});

function parseHours(value){
 if(value==null||value==='')return null;
 const s=typeof value==='number'&&Number.isFinite(value)?(Number.isInteger(value)?String(value):value.toFixed(2)):String(value).trim();
 if(!/^(0|[1-9]\d{0,6})(\.\d{1,2})?$/.test(s))return undefined;
 const [a,b='']=s.split('.'),n=BigInt(a)*100n+BigInt(b.padEnd(2,'0'));
 if(n>100000000n)return undefined;
 return rational(n,100n);
}

function readSide(value){
 if(!value||typeof value!=='object')return blank();
 const raw=[value.o,value.m,value.p];
 if(raw.every(v=>v==null||v===''))return blank();
 const parsed=raw.map(parseHours);
 if(parsed.some(v=>v==null))return {...blank(),status:'invalida'};
 const [o,m,p]=parsed;
 if(cmp(o,m)>0n||cmp(m,p)>0n)return {...blank(),status:'invalida'};
 const pert=div(add(add(o,mul(m,4n)),p),6n),unit=div(pert,10n),deps=div(pert,20n),total=add(add(pert,unit),deps);
 return {status:'estimada',pertHours:display(pert),unitTestingHours:display(unit),dependencyHours:display(deps),totalHours:display(total),exact:total};
}

const approved=value=>typeof value==='string'&&value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()==='si';
const nivel=value=>{
 const n=String(value||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 return n==='critico'||n==='alto'||n==='medio'?n:null;
};

function criticalPath(steps){
 const notePending='Sin dependencias con horas. No se inventa la ruta. Cita: Ruta crítica.';
 if(!steps.length)return {status:'pendiente',steps:[],note:notePending};
 const by=new Map();
 for(const step of steps){
  if(!step||typeof step.id!=='string'||!step.id)return {status:'pendiente',steps:[],note:notePending};
  const hours=parseHours(step.hours);
  const dependsOn=list(step.dependsOn).map(String);
  if(!hours||dependsOn.some(id=>id===step.id))return {status:'pendiente',steps:steps.map(s=>s&&s.id).filter(Boolean),note:notePending};
  by.set(step.id,{id:step.id,hours,dependsOn});
 }
 if([...by.values()].some(s=>s.dependsOn.some(id=>!by.has(id))))return {status:'pendiente',steps:[...by.keys()],note:notePending};
 const memo=new Map();
 const visit=(id,stack)=>{
  if(stack.has(id))return null;
  if(memo.has(id))return memo.get(id);
  stack.add(id);
  const step=by.get(id);
  let best=null;
  for(const dep of step.dependsOn){
   const prev=visit(dep,stack);
   if(!prev){stack.delete(id);return null;}
   if(!best||cmp(prev.total,best.total)>0n)best=prev;
  }
  stack.delete(id);
  const total=best?add(best.total,step.hours):step.hours;
  const path=best?[...best.path,id]:[id];
  const found={total,path};
  memo.set(id,found);
  return found;
 };
 let winner=null;
 for(const id of by.keys()){
  const found=visit(id,new Set());
  if(!found)return {status:'pendiente',steps:[...by.keys()],note:notePending};
  if(!winner||cmp(found.total,winner.total)>0n)winner=found;
 }
 return {status:'propuesta',steps:winner.path,note:`Ruta propuesta: ${winner.path.join(', ')}. El back arranca primero cuando la dependencia lo dice. Propuesto IA. Cita: Ruta crítica.`};
}

function matrixOf(items){
 const counts={critico:0,alto:0,medio:0};
 const pending={status:'pendiente',counts,unclassified:items.map(i=>String(i.id||'')).filter(Boolean),note:'Sin criticidad declarada. No se clasifica por cuenta propia. Cita: Matriz de pruebas.'};
 if(!items.length||!items.some(i=>nivel(i.nivel)))return pending;
 const unclassified=[];
 for(const item of items){const key=nivel(item.nivel);if(key)counts[key]++;else if(item.id)unclassified.push(String(item.id));}
 return {status:'propuesta',counts,unclassified,note:`Critico ${counts.critico}, alto ${counts.alto}, medio ${counts.medio}. Propuesto IA. Cita: Matriz de pruebas.`};
}

export function buildDiscoveryEstimate({storyId='HU —',stories=[],criticality=[],steps=[],phases=[]}={}){
 const rows=list(stories).filter(s=>s&&typeof s==='object').slice(0,40).map(s=>{
  const front=readSide(s.front),back=readSide(s.back);
  return {id:String(s.id||''),titulo:String(s.titulo||s.id||''),aprobado:approved(s.aprobado)?'Sí':'No',front,back};
 }).filter(s=>s.id);
 let total=zero(),any=false;
 for(const row of rows){
  if(row.aprobado!=='Sí')continue;
  for(const side of [row.front,row.back])if(side.exact){total=add(total,side.exact);any=true;}
 }
 const approvedHours=any?display(total):null;
 const path=criticalPath(list(steps).slice(0,40));
 const matrix=matrixOf(list(criticality).slice(0,40));
 const phaseNames=list(phases).map(p=>typeof p==='string'?p:p&&(p.Fase||p.nombre)).map(v=>String(v||'').trim()).filter(Boolean).slice(0,8);
 const delivery={note:phaseNames.length?`Entrega al cliente por fase: ${phaseNames.join(', ')}. Las subtareas no son la vista del cliente. Cita: Entrega al cliente.`:'La entrega al cliente es por fase, no por subtarea. Aún no hay fases. Cita: Entrega al cliente.'};
 const capacity={status:'pendiente',frontDevs:null,backDevs:null,hoursPerPersonWeek:null,sprintWeeks:null,weeks:[],note:'Calendario pendiente del segundo archivo. No hay semanas calculadas. Cita: Capacidad y semanas.'};
 const factors={unitTesting:'0.10',technicalDependencies:'0.05',perSide:true,copiedFromSpreadsheet:false,note:'10% de unitarias y 5% de dependencias, cada uno sobre su lado. No se copia el error de la plantilla Excel. Propuesto IA. Cita: Factores.'};
 const validation={vistoBueno:null,ajuste:null,estado:'Propuesto IA',note:'Sin visto bueno de desarrollo. Sigue en Propuesto IA. Cita: Validación de desarrollo.'};
 const hours=approvedHours?`Horas aprobadas propuestas: ${approvedHours} h. Front y back van separados. Cita: Estimación PERT. Propuesto IA.`:'No hay horas O/M/P aprobadas en este informe. Cita: Estimación PERT. Propuesto IA.';
 const sideText=(label,side)=>side.status==='estimada'?`${label} ${side.totalHours} h`:`${label} pendiente`;
 const lines=Object.fromEntries(rows.map(row=>[row.id,`${row.id}: ${sideText('front',row.front)}, ${sideText('back',row.back)}. ${row.aprobado==='Sí'?'Entra al total.':'No entra al total.'} Propuesto IA. Cita: Estimación PERT.`]));
 const talk={scopeId:String(storyId),deleted:false,hours,lines,factors:factors.note,path:path.note,matrix:matrix.note,delivery:delivery.note,capacity:capacity.note,validation:validation.note,missing:'Ese dato no está en este informe.',otherCase:`Este chat solo habla de ${storyId}.`};
 return {label:'Propuesto IA',stories:rows.map(({front,back,...rest})=>({...rest,front:{status:front.status,pertHours:front.pertHours,unitTestingHours:front.unitTestingHours,dependencyHours:front.dependencyHours,totalHours:front.totalHours},back:{status:back.status,pertHours:back.pertHours,unitTestingHours:back.unitTestingHours,dependencyHours:back.dependencyHours,totalHours:back.totalHours}})),approvedHours,factors,criticalPath:path,capacity,matrix,delivery,validation,talk};
}

export function routeEnrichQuestion(talk, question){
 if(talk?.deleted)return {text:'El requerimiento fue eliminado. No reconstruyo el informe.',cites:[]};
 const n=String(question||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
 const scope=String(talk?.scopeId||'');
 const mentioned=n.match(/\bhu\s*(\d+)/);
 const scopeFold=scope.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
 if(mentioned&&!scopeFold.includes(mentioned[1]))return {text:talk?.otherCase||`Este chat solo habla de ${scope}.`,cites:[]};
 const tokens=new Set(n.split(/[^a-z0-9-]+/).filter(Boolean));
 for(const [id,line] of Object.entries(talk?.lines||{})){
  if(tokens.has(String(id).toLowerCase()))return {text:line,cites:['Estimación PERT']};
 }
 if(/semana|calendario|fecha/.test(n))return {text:talk?.capacity||'',cites:['Capacidad y semanas']};
 if(/critic|matriz|prueba/.test(n))return {text:talk?.matrix||'',cites:['Matriz de pruebas']};
 if(/ruta|camino/.test(n))return {text:talk?.path||'',cites:['Ruta crítica']};
 if(/entrega|cliente|fase/.test(n))return {text:talk?.delivery||'',cites:['Entrega al cliente']};
 if(/visto|validacion|ajuste/.test(n))return {text:talk?.validation||'',cites:['Validación de desarrollo']};
 if(/factor|unitaria|dependenc/.test(n))return {text:talk?.factors||'',cites:['Factores']};
 if(/hora|pert|front|back/.test(n))return {text:talk?.hours||'',cites:['Estimación PERT']};
 return {text:talk?.missing||'Ese dato no está en este informe.',cites:[]};
}
