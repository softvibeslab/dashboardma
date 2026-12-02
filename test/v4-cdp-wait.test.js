import test from 'node:test';
import assert from 'node:assert/strict';
// FTD work/features/2026-12-02-onboarding-v4-prueba-entrega-estable/ftd.md
const {waitFor}=await import('../test-support/cdp-wait.js').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});

test('waitFor retries CDP navigation errors during reloads and still fails on real errors',async()=>{
 assert.equal(typeof waitFor,'function','test-support/cdp-wait.js must export waitFor');
 // Simula la recarga: dos respuestas de navegación y luego la condición se cumple.
 const answers=[Error('{"code":-32000,"message":"Inspected target navigated or closed"}'),Error('Execution context was destroyed.'),false,true];
 let calls=0;
 const ev=async()=>{const a=answers[calls++];if(a instanceof Error)throw a;return a;};
 await waitFor(ev,'ready',{interval:1});
 assert.equal(calls,4,'retried through the navigation');
 // Un error real (de la página) no se oculta.
 await assert.rejects(waitFor(async()=>{throw Error('ReferenceError: x is not defined');},'x',{interval:1}),/ReferenceError/);
 // Sin cumplirse, falla con el texto de la página para diagnosticar.
 await assert.rejects(waitFor(async e=>e==='document.body.innerText'?'Página sintética':false,'never',{interval:1,attempts:3}),/Browser wait: never\nPágina sintética/);
});
