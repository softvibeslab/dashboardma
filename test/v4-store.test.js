import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,readdir,writeFile,symlink,access} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {caseId} from '../test-support/v4-fixture.js';
const storage=await import('../src/onboarding-v4/store.js').catch(error=>{if(error.code==='ERR_MODULE_NOT_FOUND')return {};throw error;});
const make=dataDir=>{assert.equal(typeof storage.CaseStore,'function','V4 must implement isolated CaseStore');return new storage.CaseStore({dataDir});};
const state=(n,title)=>({schema:'mobilityapps.onboarding.v4.case',id:caseId(n),revision:0,functionalVersion:0,functional:{title},history:[]});

test('v4 stores independent case files atomically and preserves them across new store instances',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'v4-store-'));try{
  const directory=path.join(root,'private'),store=make(directory);assert.deepEqual(await store.list(),[]);assert.equal(await store.read(caseId(1)),null);await assert.rejects(access(directory));
  await store.serial(async()=>{await store.write(state(1,'First'));await store.write(state(2,'Second'));});
  const again=make(directory);assert.equal((await again.read(caseId(1))).functional.title,'First');assert.equal((await again.read(caseId(2))).functional.title,'Second');assert.equal((await again.list()).length,2);
  assert.deepEqual((await readdir(path.join(directory,'cases'))).sort(),[caseId(1)+'.json',caseId(2)+'.json']);
  assert.equal(JSON.parse(await readFile(path.join(directory,'cases',caseId(1)+'.json'),'utf8')).schema,'mobilityapps.onboarding.v4.case');
 }finally{await rm(root,{recursive:true,force:true});}
});

test('v4 serial writer survives rejection and prevents lost updates',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'v4-serial-'));try{
  const store=make(root);await store.write(state(1,'Counter'));
  await assert.rejects(store.serial(()=>{throw Error('expected');}),/expected/);
  await Promise.all(Array.from({length:12},()=>store.serial(async()=>{const s=await store.read(caseId(1));await new Promise(resolve=>setTimeout(resolve,1));s.revision++;await store.write(s);} )));
  assert.equal((await store.read(caseId(1))).revision,12);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('v4 store rejects paths, symlinks, corrupted identity and capacity overflow without touching other data',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'v4-boundary-'));try{
  const store=make(path.join(root,'v4'));await store.write(state(1,'Inside'));
  const sentinel=path.join(root,'v3.json');await writeFile(sentinel,JSON.stringify({legacy:'unchanged'}));
  await assert.rejects(store.read('../v3'),e=>e.status===400);await assert.rejects(store.write({...state(1,'Escape'),id:'../v3'}),e=>e.status===400);
  await symlink(sentinel,path.join(root,'v4','cases',caseId(2)+'.json'));await assert.rejects(store.read(caseId(2)),e=>e.status===500);await assert.rejects(store.write(state(2,'Overwrite')),e=>e.status===500);
  assert.equal(JSON.parse(await readFile(sentinel,'utf8')).legacy,'unchanged');await rm(path.join(root,'v4','cases',caseId(2)+'.json'));
  await writeFile(path.join(root,'v4','cases',caseId(3)+'.json'),JSON.stringify(state(4,'Wrong identity')));await assert.rejects(store.read(caseId(3)),e=>e.status===500);await rm(path.join(root,'v4','cases',caseId(3)+'.json'));
  for(let i=2;i<=200;i++)await store.write(state(i,'Synthetic capacity'));
  await assert.rejects(store.write(state(201,'Overflow')),e=>e.status===409);assert.equal((await store.list()).length,200);
 }finally{await rm(root,{recursive:true,force:true});}
});
