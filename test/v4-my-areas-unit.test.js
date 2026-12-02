import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldShowOnboarding,validateSelection,selfPayload,deferPayload} from '../public/onboarding-v4/my-areas.js';

// Historia: work/stories/2026-12-01-onboarding-v4-mis-areas.md (AC-01, AC-02, AC-04)
// Plan a (v3): el modal confirma las áreas que coordinación asignó; sin áreas asignadas solo se avisa.
test('onboarding decision (plan a): confirm assigned areas once, notice when none assigned, unlinked/disabled informative',()=>{
 const assigned={areas:['product','qa'],primaryAreaId:'product'};
 assert.equal(shouldShowOnboarding(null),'none');
 assert.equal(shouldShowOnboarding({linked:false,membership:null,onboarding:null}),'unlinked');
 assert.equal(shouldShowOnboarding({linked:true,enabled:false,membership:assigned,onboarding:null}),'none');
 assert.equal(shouldShowOnboarding({linked:true,membership:null,onboarding:null}),'unassigned');
 assert.equal(shouldShowOnboarding({linked:true,membership:assigned,onboarding:null}),'wizard');
 // Pospuesto: reaparece en una sesión nueva, no en la misma tras posponer.
 assert.equal(shouldShowOnboarding({linked:true,membership:assigned,onboarding:{status:'pospuesto',at:'2026-12-01T00:00:00Z'}}),'wizard');
 assert.equal(shouldShowOnboarding({linked:true,membership:assigned,onboarding:{status:'pospuesto',at:'2026-12-01T00:00:00Z'}},{deferredThisSession:true}),'none');
 // Completado: nunca.
 assert.equal(shouldShowOnboarding({linked:true,membership:assigned,onboarding:{status:'completado',at:'2026-12-01T00:00:00Z'}}),'none');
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
