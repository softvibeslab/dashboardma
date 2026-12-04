import test from 'node:test';
import assert from 'node:assert/strict';
import {azureIntakeFromEnv} from '../src/onboarding-v2/azure-intake.js';
import {brokerTransport} from '../src/onboarding-v2/hermes-broker.js';

const runtime=await import('../src/onboarding-v4/runtime-config.js').catch(error=>{
  if(error.code==='ERR_MODULE_NOT_FOUND')return {};
  throw error;
});
const resolve=env=>{
  assert.equal(typeof runtime.resolveV4Runtime,'function','V4 must resolve explicitly authorized runtime inheritance');
  return runtime.resolveV4Runtime(env);
};
const inherited=()=>({
  V3_IDENTITY_ROLES_FILE:'/synthetic/v3/roles.json',V3_PUBLIC_ORIGIN:'https://synthetic.example.test',
  V3_AZURE_PAT:'synthetic-read-only-fixture',V3_AZURE_IMPORT_POLICY:'project',
  V3_AZURE_ALLOWED_IDS:'901,902',V3_AZURE_ALLOWED_PROJECT:'agileNestCorp',
  V3_HERMES_MODEL:'fixture-model',V3_HERMES_BROKER_SOCKET:'/synthetic/broker.sock',
  V3_HERMES_BROKER_KEY:'synthetic-hmac-fixture-not-a-real-key',V3_HERMES_AUTHORIZED:'true'
});

test('V4 runtime stays isolated unless inheritance is explicitly enabled',()=>{
  for(const flag of [undefined,'false','TRUE','1','']){
    const env={...inherited(),...(flag===undefined?{}:{V4_INHERIT_V3:flag})};
    const config=resolve(env);
    assert.equal(config.usersFile,'');assert.equal(config.publicOrigin,'');
    assert.equal(config.sessionSecret,'');assert.equal(config.authMode,'sso');
    assert.equal(config.dataDir,undefined);assert.equal(config.basePath,'/dashboard/onboarding-v4');
    assert.equal(config.host,'127.0.0.1');assert.equal(config.port,4194);
    assert.deepEqual(config.azureEnv,{V2_AZURE_PAT:'',V2_AZURE_IMPORT_POLICY:'ids',V2_AZURE_ALLOWED_IDS:'',V2_AZURE_ALLOWED_PROJECT:''});
    assert.deepEqual(config.documentary,{model:'',socketPath:'',key:'',approved:false});
    assert.deepEqual(config.inheritance,{enabled:false,sources:[]});
  }
});

test('V4 opt-in inherits only the named integration settings in existing adapter shapes',()=>{
  const env=Object.freeze({...inherited(),V4_INHERIT_V3:'true',SESSION_SECRET:'synthetic-shared-session'});
  const config=resolve(env);
  assert.equal(config.usersFile,env.V3_IDENTITY_ROLES_FILE);assert.equal(config.publicOrigin,env.V3_PUBLIC_ORIGIN);
  assert.equal(config.sessionSecret,env.SESSION_SECRET);
  assert.deepEqual(config.azureEnv,{V2_AZURE_PAT:env.V3_AZURE_PAT,V2_AZURE_IMPORT_POLICY:'project',V2_AZURE_ALLOWED_IDS:'901,902',V2_AZURE_ALLOWED_PROJECT:'agileNestCorp'});
  assert.equal(azureIntakeFromEnv(config.azureEnv).configured(),true);
  assert.deepEqual(config.documentary,{model:env.V3_HERMES_MODEL,socketPath:env.V3_HERMES_BROKER_SOCKET,key:env.V3_HERMES_BROKER_KEY,approved:true});
  assert.equal(typeof brokerTransport(config.documentary),'function','The inherited transport must be configurable without calling the broker');
  assert.equal(config.inheritance.enabled,true);
  assert.deepEqual([...config.inheritance.sources].sort(),Object.keys(inherited()).sort());
  for(const value of Object.values(env))assert.ok(!config.inheritance.sources.includes(value),'Provenance contains variable names only');
});

test('V4 explicit empty values override every inherited key and disable integrations',()=>{
  const base=inherited(),own=Object.fromEntries(Object.keys(base).map(name=>[name.replace('V3_','V4_'),'']));
  const config=resolve({...base,...own,V4_INHERIT_V3:'true'});
  assert.equal(config.usersFile,'');assert.equal(config.publicOrigin,'');
  assert.deepEqual(config.azureEnv,{V2_AZURE_PAT:'',V2_AZURE_IMPORT_POLICY:'',V2_AZURE_ALLOWED_IDS:'',V2_AZURE_ALLOWED_PROJECT:''});
  assert.deepEqual(config.documentary,{model:'',socketPath:'',key:'',approved:false});
  assert.equal(azureIntakeFromEnv(config.azureEnv).configured(),false);
  assert.equal(brokerTransport(config.documentary),undefined);
  assert.deepEqual(config.inheritance.sources,[]);
});

test('V4 own values win individually and report only settings actually inherited',()=>{
  const env={...inherited(),V4_INHERIT_V3:'true',V4_IDENTITY_ROLES_FILE:'/synthetic/v4/roles.json',
    V4_PUBLIC_ORIGIN:'https://v4.example.test',V4_AZURE_IMPORT_POLICY:'ids',V4_AZURE_ALLOWED_IDS:'903',
    V4_HERMES_MODEL:'v4-fixture-model',V4_HERMES_AUTHORIZED:'false'};
  const config=resolve(env);
  assert.equal(config.usersFile,env.V4_IDENTITY_ROLES_FILE);assert.equal(config.publicOrigin,env.V4_PUBLIC_ORIGIN);
  assert.equal(config.azureEnv.V2_AZURE_IMPORT_POLICY,'ids');assert.equal(config.azureEnv.V2_AZURE_ALLOWED_IDS,'903');
  assert.equal(azureIntakeFromEnv(config.azureEnv).canImport(903),true);
  assert.equal(azureIntakeFromEnv(config.azureEnv).canImport(901),false);
  assert.equal(config.documentary.model,'v4-fixture-model');assert.equal(config.documentary.approved,false);
  assert.deepEqual([...config.inheritance.sources].sort(),['V3_AZURE_PAT','V3_AZURE_ALLOWED_PROJECT','V3_HERMES_BROKER_SOCKET','V3_HERMES_BROKER_KEY'].sort());
});

test('V4 never inherits V3 storage routes ports local mode or synthetic review identities',()=>{
  const env={V4_INHERIT_V3:'true',V3_REVIEW_USERS_FILE:'/synthetic/v3/review.json',
    V3_AUTH_MODE:'local-review',V3_DATA_FILE:'/synthetic/v3/state.json',V3_DATA_DIR:'/synthetic/v3',
    V3_BASE_PATH:'/dashboard/onboarding-v3',V3_LISTEN_HOST:'0.0.0.0',V3_PORT:'4193',
    V3_SESSION_SECRET:'ignored-fixture',V3_CATALOG_SOURCE_FILE:'/synthetic/catalog.json',
    V3_AZURE_DIRECTORY_FILE:'/synthetic/directory.json',V3_AZURE_ARBITRARY:'ignored'};
  const config=resolve(env);
  assert.equal(config.usersFile,'');assert.equal(config.authMode,'sso');assert.equal(config.sessionSecret,'');
  assert.equal(config.dataDir,undefined);assert.equal(config.basePath,'/dashboard/onboarding-v4');
  assert.equal(config.host,'127.0.0.1');assert.equal(config.port,4194);assert.deepEqual(config.inheritance.sources,[]);
  const own=resolve({...env,V4_AUTH_MODE:'local-review',V4_DATA_DIR:'/synthetic/v4',V4_BASE_PATH:'/team-v4',V4_LISTEN_HOST:'127.0.0.2',V4_PORT:'4314'});
  assert.equal(own.authMode,'local-review');assert.equal(own.dataDir,'/synthetic/v4');assert.equal(own.basePath,'/team-v4');
  assert.equal(own.host,'127.0.0.2');assert.equal(own.port,4314);
});

test('V4 synthetic startup remains disconnected even when V3 inheritance is requested',()=>{
  const config=resolve({...inherited(),V4_INHERIT_V3:'true',V4_AUTH_MODE:'local-review',
    V4_IDENTITY_ROLES_FILE:'/synthetic/v4/users.json',V4_AZURE_PAT:'',V4_HERMES_AUTHORIZED:'false'});
  assert.equal(config.authMode,'local-review');assert.equal(config.usersFile,'/synthetic/v4/users.json');
  assert.equal(azureIntakeFromEnv(config.azureEnv).configured(),false);
  assert.equal(brokerTransport(config.documentary),undefined);
});

test('V4 reads an explicit allowlist without enumerating env or consulting inherited properties',()=>{
  const allowed=new Set(['V4_INHERIT_V3','SESSION_SECRET','V4_AUTH_MODE','V4_DATA_DIR','V4_BASE_PATH','V4_LISTEN_HOST','V4_PORT',
    ...Object.keys(inherited()),...Object.keys(inherited()).map(name=>name.replace('V3_','V4_'))]);
  const target=Object.assign(Object.create(inherited()),{V4_INHERIT_V3:'true'});
  const env=new Proxy(target,{
    ownKeys(){assert.fail('Runtime resolution must not enumerate environment variables');},
    get(object,key){assert.ok(allowed.has(key),`Unexpected environment read: ${String(key)}`);return Reflect.get(object,key);}
  });
  const config=resolve(env);
  assert.equal(config.usersFile,'');assert.equal(config.documentary.approved,false);assert.deepEqual(config.inheritance.sources,[]);
});
