import {mkdir,readFile,writeFile,stat} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Explicit synthetic review setup. No operational credentials or cases are loaded.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.join(root,'.runtime/onboarding-v4-review');
const usersFile=path.join(directory,'users.json');
await mkdir(directory,{recursive:true,mode:0o700});
try{await stat(usersFile);}catch(e){
 if(e.code!=='ENOENT')throw e;
 const users=[
  {id:'ba',name:'Analista · prueba local',roles:['editor','coordinator']},
  {id:'qa',name:'QA · prueba local',roles:['qa']},
  {id:'reviewer',name:'Aprobador · prueba local',roles:['reviewer']},
  {id:'dev',name:'Desarrollo · prueba local',roles:['editor']}
 ].map(u=>({...u,email:u.id+'@example.test',token:randomBytes(32).toString('hex')}));
 await writeFile(usersFile,JSON.stringify(users,null,2)+'\n',{mode:0o600,flag:'wx'});
}
JSON.parse(await readFile(usersFile,'utf8'));
console.log('Revisión local V4: identidades sintéticas; no equivale a aceptación corporativa.');
console.log('Claves de revisión disponibles únicamente en: '+usersFile);
console.log('Abrir: http://127.0.0.1:4194/dashboard/onboarding-v4/');
if(process.argv.includes('--serve')){
 const child=spawn(process.execPath,[path.join(root,'src/onboarding-v4/server.js')],{
  cwd:root,stdio:'inherit',env:{...process.env,V4_INHERIT_V3:'false',V4_AUTH_MODE:'local-review',V4_LISTEN_HOST:'127.0.0.1',V4_PORT:'4194',V4_BASE_PATH:'/dashboard/onboarding-v4',V4_PUBLIC_ORIGIN:'http://127.0.0.1:4194',V4_IDENTITY_ROLES_FILE:usersFile,V4_DATA_DIR:path.join(root,'data/onboarding-v4-local-review'),V4_AZURE_PAT:'',V4_HERMES_AUTHORIZED:'false'}
 });
 process.on('SIGINT',()=>child.kill('SIGINT'));process.on('SIGTERM',()=>child.kill('SIGTERM'));
 child.on('exit',code=>process.exit(code??0));child.on('error',error=>{console.error(error.message);process.exitCode=1;});
}else console.log('Iniciar con: npm run review:v4');
