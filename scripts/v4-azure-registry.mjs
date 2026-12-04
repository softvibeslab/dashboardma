// Genera el registro privado de Azure multi-organización para V4 (onboarding.v4.azure-connections.v1).
// Los tokens se leen de variables de entorno (V4_AZURE_PAT_*) y nunca se escriben ni se imprimen.
// Uso (en el servidor, dentro del contenedor con el archivo de entorno privado):
//   node scripts/v4-azure-registry.mjs --identities /run/v4/roles.json --out <archivo|-> \
//     --org MobilityAppsInc=V4_AZURE_PAT_MOBILITYAPPSINC --org MobileappsAmerica=V4_AZURE_PAT_MOBILEAPPSAMERICA \
//     --default MobileappsAmerica/agileNestCorp [--revision N]
import {writeFile,readFile,rename} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {AzureConnections,canonicalOrganization} from '../src/onboarding-v4/azure-connections.js';

const same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
const compare=(a,b)=>a.localeCompare(b,'es');

async function listProjects({organization,secretRef,token,fetcher}){
 const names=[];let continuation=null;
 for(let page=0;page<50;page++){
  const url=new URL(`${organization}/_apis/projects`);url.searchParams.set('api-version','7.1');url.searchParams.set('$top','100');
  if(continuation)url.searchParams.set('continuationToken',continuation);
  let response;
  try{response=await fetcher(url.href,{headers:{authorization:'Basic '+Buffer.from(':'+token).toString('base64'),accept:'application/json'},signal:AbortSignal.timeout(20000)});}
  catch{throw Error(`No se pudo conectar con ${organization}.`);}
  if(response.status===401||response.status===403)throw Error(`Azure rechazó el token ${secretRef} para ${organization} (HTTP ${response.status}). Revisa organización, vigencia y permiso Project and Team: Read.`);
  if(!response.ok)throw Error(`Azure respondió HTTP ${response.status} al listar proyectos de ${organization}.`);
  const body=await response.json();
  for(const p of body.value||[])if(typeof p.name==='string'&&p.name.trim())names.push(p.name);
  continuation=response.headers.get('x-ms-continuationtoken');if(!continuation)return names;
 }
 throw Error(`Demasiadas páginas de proyectos en ${organization}.`);
}

export async function buildAzureRegistry({organizations,env=process.env,identities,legacyDefault=null,revision=1,fetcher=fetch}){
 const readers=[...new Set((identities||[]).map(u=>u?.id).filter(id=>typeof id==='string'&&id))].sort(compare);
 if(!readers.length)throw Error('No hay identidades V4: el registro quedaría sin lectores.');
 if(!Array.isArray(organizations)||!organizations.length)throw Error('Indica al menos una organización.');
 const connections=[];
 for(const o of organizations){
  const organization=canonicalOrganization(o.organization);if(!organization)throw Error(`Organización inválida: ${o.organization}.`);
  if(!/^V4_AZURE_PAT_[A-Z0-9_]+$/.test(o.secretRef||''))throw Error(`Referencia de token inválida para ${o.organization}.`);
  const token=env[o.secretRef];if(!token)throw Error(`Falta la variable ${o.secretRef} en el entorno privado.`);
  const names=[...new Map((await listProjects({organization,secretRef:o.secretRef,token,fetcher})).map(n=>[n.toLowerCase(),n])).values()].sort(compare);
  if(!names.length)throw Error(`El token ${o.secretRef} no ve proyectos en ${organization}.`);
  connections.push({id:o.id||organization.split('/').pop(),label:o.label||new URL(o.organization).pathname.split('/')[1],organization,enabled:true,secretRef:o.secretRef,readerActorIds:readers,writerActorIds:[],projects:names.map(project=>({project,readerActorIds:readers,writerActorIds:[]}))});
 }
 let defaultTarget=null;
 if(legacyDefault){
  const org=canonicalOrganization(legacyDefault.organization),c=connections.find(c=>c.organization===org),p=c?.projects.find(p=>same(p.project,legacyDefault.project));
  if(!p)throw Error(`El proyecto por defecto ${legacyDefault.project} no existe en ${legacyDefault.organization}.`);
  defaultTarget={connectionId:c.id,project:p.project};
 }
 const registry={schema:'onboarding.v4.azure-connections.v1',revision,legacyDefault:defaultTarget,connections};
 new AzureConnections({registry,connectorFactory:()=>null});
 return registry;
}

async function main(argv){
 const args={org:[]};for(let i=0;i<argv.length;i+=2){const k=argv[i]?.replace(/^--/,''),v=argv[i+1];if(k==='org')args.org.push(v);else args[k]=v;}
 if(!args.identities||!args.out||!args.org.length)throw Error('Uso: --identities <roles.json> --out <archivo|-> --org <Org>=<V4_AZURE_PAT_X> [--org ...] [--default <Org>/<Proyecto>] [--revision N]');
 const organizations=args.org.map(s=>{const [name,secretRef]=s.split('=');return {id:name.toLowerCase(),label:name,organization:`https://dev.azure.com/${name}`,secretRef};});
 const legacyDefault=args.default?{organization:`https://dev.azure.com/${args.default.split('/')[0]}`,project:args.default.split('/').slice(1).join('/')}:null;
 const identities=JSON.parse(await readFile(args.identities,'utf8'));
 const registry=await buildAzureRegistry({organizations,identities,legacyDefault,revision:Number(args.revision||1)});
 const text=JSON.stringify(registry,null,1)+'\n';
 if(args.out==='-')process.stdout.write(text);else{const temporary=args.out+'.pending';await writeFile(temporary,text,{mode:0o600});await rename(temporary,args.out);}
 for(const c of registry.connections)console.error(`${c.label}: ${c.projects.length} proyectos (${c.projects.map(p=>p.project).join(', ')}) · ${c.readerActorIds.length} lectores V4`);
 console.error('Por defecto: '+(registry.legacyDefault?`${registry.legacyDefault.connectionId}/${registry.legacyDefault.project}`:'ninguno'));
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exit(1);});
