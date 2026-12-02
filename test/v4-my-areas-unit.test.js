import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldShowOnboarding,validateSelection,selfPayload,deferPayload,applyConfiguration} from '../public/onboarding-v4/my-areas.js';

// Historia: work/stories/2026-12-01-onboarding-v4-mis-areas.md (AC-01, AC-02, AC-04)
// v4: cada persona configura sus áreas; sin áreas al iniciar sesión se abre directamente la selección.
test('onboarding decision (v4): select when no areas, confirm once when has areas, unlinked/disabled informative',()=>{
 const assigned={areas:['product','qa'],primaryAreaId:'product'};
 assert.equal(shouldShowOnboarding(null),'none');
 assert.equal(shouldShowOnboarding({linked:false,membership:null,onboarding:null}),'unlinked');
 assert.equal(shouldShowOnboarding({linked:true,enabled:false,membership:assigned,onboarding:null}),'none');
 assert.equal(shouldShowOnboarding({linked:true,membership:null,onboarding:null}),'select');
 assert.equal(shouldShowOnboarding({linked:true,membership:null,onboarding:null},{deferredThisSession:true}),'none');
 assert.equal(shouldShowOnboarding({linked:true,membership:null,onboarding:{status:'completado',at:'2026-12-01T00:00:00Z'}}),'select');
 assert.equal(shouldShowOnboarding({linked:true,membership:assigned,onboarding:null}),'wizard');
 assert.equal(shouldShowOnboarding({linked:true,membership:assigned,onboarding:{status:'pospuesto',at:'2026-12-01T00:00:00Z'}}),'wizard');
 assert.equal(shouldShowOnboarding({linked:true,membership:assigned,onboarding:{status:'pospuesto',at:'2026-12-01T00:00:00Z'}},{deferredThisSession:true}),'none');
 assert.equal(shouldShowOnboarding({linked:true,membership:assigned,onboarding:{status:'completado',at:'2026-12-01T00:00:00Z'}}),'none');
});

test('applyConfiguration keeps catalog order, preserves a still-selected primary, auto-primary with one',()=>{
 const catalog=[{id:'backend'},{id:'product'},{id:'qa'}];
 assert.deepEqual(applyConfiguration(catalog,['qa','product'],'qa'),{areas:['product','qa'],primary:'qa'});
 assert.deepEqual(applyConfiguration(catalog,['qa','backend'],'product'),{areas:['backend','qa'],primary:null});
 assert.deepEqual(applyConfiguration(catalog,['qa'],'product'),{areas:['qa'],primary:'qa'});
 assert.deepEqual(applyConfiguration(catalog,[],'qa'),{areas:[],primary:null});
 assert.deepEqual(applyConfiguration(catalog,['ghost','qa'],null),{areas:['qa'],primary:'qa'});
});

test('selection rules: at least one area, primary required among several, auto with one',()=>{
 assert.match(validateSelection([],null)||'',/al menos un área/i);
 assert.equal(validateSelection(['product'],null),null);
 assert.match(validateSelection(['product','qa'],null)||'',/principal/i);
 assert.match(validateSelection(['product','qa'],'backend')||'',/principal/i);
 assert.equal(validateSelection(['product','qa'],'qa'),null);
});

test('payloads match the People self contract',()=>{
 assert.deepEqual(selfPayload(3,['product'],null),{type:'person.areas.self',revision:3,confirm:true,data:{areas:['product'],primaryAreaId:'product'}});
 assert.deepEqual(selfPayload(3,['product','qa'],'qa'),{type:'person.areas.self',revision:3,confirm:true,data:{areas:['product','qa'],primaryAreaId:'qa'}});
 assert.deepEqual(deferPayload(5),{type:'person.areas.self',revision:5,confirm:true,data:{defer:true}});
});
