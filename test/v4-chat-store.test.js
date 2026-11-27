import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,symlink,rm,stat} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
let mod={};try{mod=await import('../src/onboarding-v4/chat-store.js');}catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;}
const store=dir=>{assert.equal(typeof mod.ChatStore,'function','Durable private chat store must be implemented');return new mod.ChatStore({dataDir:dir});};

test('durable chat records are atomic, private and recoverable after reopening',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'v4-chat-store-'));try{const s=store(dir),item={id:randomUUID(),actorId:'actor-a',caseId:randomUUID(),messages:[]};await s.write('sessions',item);assert.deepEqual(await store(dir).read('sessions',item.id),item);assert.deepEqual(await s.list('sessions'),[item]);const mode=(await stat(path.join(dir,'chat/sessions',item.id+'.json'))).mode&0o777;assert.equal(mode,0o600);}finally{await rm(dir,{recursive:true,force:true});}
});

test('single writer serializes concurrent updates and queue survives a failed operation',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'v4-chat-store-'));try{const s=store(dir),item={id:randomUUID(),count:0};await s.write('runs',item);await Promise.all(Array.from({length:12},()=>s.serial(async()=>{const r=await s.read('runs',item.id);r.count++;await s.write('runs',r);})));assert.equal((await s.read('runs',item.id)).count,12);await assert.rejects(s.serial(()=>{throw Error('synthetic failure');}));assert.equal(await s.serial(()=>42),42);}finally{await rm(dir,{recursive:true,force:true});}
});

test('path traversal, symlinks and corrupt records never escape the private store',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'v4-chat-store-'));try{const s=store(dir),id=randomUUID();await assert.rejects(s.read('sessions','../secret'),e=>e.code==='invalid-id');await assert.rejects(s.read('../secret',id),e=>e.code==='invalid-kind');await s.write('runs',{id,status:'running'});await writeFile(path.join(dir,'chat/runs',id+'.json'),'{}');await assert.rejects(s.read('runs',id),e=>e.code==='store-integrity');await rm(path.join(dir,'chat/runs',id+'.json'));await symlink('/etc/passwd',path.join(dir,'chat/runs',id+'.json'));await assert.rejects(s.read('runs',id),e=>e.code==='store-integrity');}finally{await rm(dir,{recursive:true,force:true});}
});
