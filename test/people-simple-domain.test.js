import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {PeopleStore} from '../src/people/store.js';

const actor={id:'synthetic-coordinator',name:'Coordinación ejemplo',email:'coordinator@example.invalid',roles:['coordinator']};
const directory={users:[{id:'azure-a'},{id:'azure-b'}]};
const area=(id,active=true)=>({id,name:id,active});
async function fixture(t,people=[]){
 const dir=await mkdtemp(path.join(os.tmpdir(),'people-simple-domain-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const file=path.join(dir,'people.json');await writeFile(file,JSON.stringify({revision:3,areas:[area('product'),area('qa'),area('mobile',false)],people,history:[]}));
 return {store:new PeopleStore(file),file};
}
const saved=()=>({id:'azure-a',areas:['product','qa'],primaryAreaId:'product',responsibilities:['product'],enabled:false,notes:'Nota humana que debe conservarse',extension:{retained:true}});
const action=(data,revision=3,id='azure-a')=>({type:'person.areas',revision,confirm:true,id,data});

test('area-only save preserves organizational fields and audits the exact primary area',async t=>{
 const {store}=await fixture(t,[saved()]);const next=await store.act(action({areas:['qa','product'],primaryAreaId:'qa'}),actor,directory);
 assert.equal(next.revision,4);assert.deepEqual(next.people[0],{...saved(),areas:['qa','product'],primaryAreaId:'qa'});
 assert.equal(next.history.length,1);assert.equal(next.history[0].before.primaryAreaId,'product');assert.equal(next.history[0].after.primaryAreaId,'qa');assert.equal(next.history[0].actor.id,actor.id);
});
test('one area becomes primary, no area clears primary, and several require a valid choice',async t=>{
 const {store}=await fixture(t);let s=await store.act(action({areas:['qa'],primaryAreaId:null}),actor,directory);
 assert.deepEqual(s.people[0],{id:'azure-a',areas:['qa'],primaryAreaId:'qa',responsibilities:[],enabled:true,notes:''});
 await assert.rejects(store.act(action({areas:['qa','product'],primaryAreaId:null},4),actor,directory),e=>e.status===400);
 await assert.rejects(store.act(action({areas:['qa','product'],primaryAreaId:'mobile'},4),actor,directory),e=>e.status===400);
 s=await store.act(action({areas:[],primaryAreaId:null},4),actor,directory);assert.equal(s.people[0].primaryAreaId,null);assert.deepEqual(s.people[0].areas,[]);
});
test('legacy save retains primary and unknown fields; replacing its primary among several requires a choice',async t=>{
 const {store}=await fixture(t,[saved()]);const data={areas:['qa','product'],responsibilities:['qa'],enabled:true,notes:'Nota nueva'};
 let s=await store.act({type:'person.save',revision:3,confirm:true,id:'azure-a',data},actor,directory);
 assert.equal(s.people[0].primaryAreaId,'product');assert.deepEqual(s.people[0].extension,{retained:true});
 s=await store.act({type:'area.save',revision:4,confirm:true,id:'mobile',data:{name:'Mobile',active:true}},actor,directory);
 await assert.rejects(store.act({type:'person.save',revision:5,confirm:true,id:'azure-a',data:{...data,areas:['qa','mobile']}},actor,directory),e=>e.status===400&&/principal/i.test(e.message));
 s=await store.act({type:'person.save',revision:5,confirm:true,id:'azure-a',data:{...data,areas:['qa','mobile'],primaryAreaId:'qa'}},actor,directory);assert.equal(s.people[0].primaryAreaId,'qa');
});
test('archived areas may be retained or removed but cannot become new memberships',async t=>{
 const {store}=await fixture(t,[{...saved(),areas:['mobile','qa'],primaryAreaId:'mobile'}]);
 let s=await store.act(action({areas:['mobile','qa'],primaryAreaId:'qa'}),actor,directory);assert.deepEqual(s.people[0].areas,['mobile','qa']);
 await assert.rejects(store.act(action({areas:['mobile'],primaryAreaId:'mobile'},4,'azure-b'),actor,directory),e=>e.status===400);
 s=await store.act(action({areas:['qa'],primaryAreaId:'qa'},4),actor,directory);assert.deepEqual(s.people[0].areas,['qa']);
});
test('area-only input cannot grant roles, invent identities or bypass confirmation and revisions',async t=>{
 const {store,file}=await fixture(t);const base=action({areas:['qa'],primaryAreaId:'qa'});const original=await readFile(file,'utf8');
 for(const input of [{...base,id:'invented'},{...base,data:{...base.data,roles:['coordinator']}},{...base,confirm:false},{...base,data:{areas:['qa','qa'],primaryAreaId:'qa'}},{...base,actor:'forged'}])await assert.rejects(store.act(input,actor,directory),e=>e.status===400);
 await assert.rejects(store.act(base,{...actor,roles:['reader']},directory),e=>e.status===403);
 await assert.rejects(store.act({...base,revision:2},actor,directory),e=>e.status===409);assert.equal(await readFile(file,'utf8'),original);
});
test('concurrent area-only saves admit one revision and preserve the other caller from lost updates',async t=>{
 const {store}=await fixture(t,[saved()]);const results=await Promise.allSettled(['product','qa'].map(primaryAreaId=>store.act(action({areas:['product','qa'],primaryAreaId}),actor,directory)));
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.find(r=>r.status==='rejected').reason.status,409);
 const s=await store.read();assert.equal(s.revision,4);assert.equal(s.history.length,1);assert.equal(s.people[0].notes,saved().notes);
});
test('publication remains inside the canonical queue and happens after durable state changes',async t=>{
 const {store,file}=await fixture(t,[saved()]);let entered,release;const started=new Promise(r=>entered=r),gate=new Promise(r=>release=r),published=[];
 store.projection={publish:async state=>{assert.equal(JSON.parse(await readFile(file,'utf8')).revision,state.revision);published.push(state.revision);if(state.revision===4){entered();await gate;}return {status:'published',revision:state.revision};}};
 const first=store.act(action({areas:['product','qa'],primaryAreaId:'qa'}),actor,directory);await started;
 const second=store.act(action({areas:['product','qa'],primaryAreaId:'product'},4),actor,directory),read=store.view(directory);
 assert.equal(JSON.parse(await readFile(file,'utf8')).revision,4);release();await first;await second;const latest=await read;
 assert.deepEqual(published,[4,5,5]);assert.equal(latest.state.people[0].primaryAreaId,'product');
});
