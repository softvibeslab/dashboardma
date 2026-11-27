import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {brokerTransport} from '../src/onboarding-v2/hermes-broker.js';

const key='synthetic-only-readiness-model-key';
const signed=payload=>({payload,mac:createHmac('sha256',key).update(JSON.stringify(payload)).digest('hex')});
function health({model='configured-fixture',runtime='stateless-llm-inference-v1',schemas=['onboarding.documentary.bounded.v2'],expectedModel}={}){
  return brokerTransport({socketPath:'/synthetic/broker.sock',key,approved:true,
    ...(expectedModel===undefined?{}:{expectedModel}),
    exchange:async(envelope,signal,route)=>{
      assert.equal(route,'/v1/onboarding/health');
      return signed({...envelope.payload,ready:true,model,runtime,schemas});
    }});
}

test('V4 readiness rejects a validly signed broker serving a different model',async()=>{
  const transport=health({expectedModel:'configured-fixture',model:'different-fixture'});
  assert.equal(await transport.health('onboarding.documentary.bounded.v2'),false,
    'Signed readiness must match the model V4 will send for inference');
});

test('V4 model-bound readiness still requires the admitted schema and runtime',async()=>{
  assert.equal(await health({expectedModel:'configured-fixture'}).health('onboarding.documentary.bounded.v2'),true);
  assert.equal(await health({expectedModel:'configured-fixture',schemas:['unknown.schema']}).health('onboarding.documentary.bounded.v2'),false);
  assert.equal(await health({expectedModel:'configured-fixture',runtime:'hermes-native-sealed-v1'}).health('onboarding.documentary.bounded.v2'),false);
});

test('V2 and V3 transports preserve legacy readiness when no expected model is supplied',async()=>{
  assert.equal(await health({model:'another-legacy-model'}).health('onboarding.documentary.bounded.v2'),true);
  assert.equal(await health({expectedModel:'',model:'another-legacy-model'}).health('onboarding.documentary.bounded.v2'),true);
});

test('Optional readiness model binding does not modify inference route payload or result binding',async()=>{
  const request={executionId:randomUUID(),inputHash:'a'.repeat(64),sourceHash:'b'.repeat(64),model:'configured-fixture'};
  const before=structuredClone(request),calls=[];
  const transport=brokerTransport({socketPath:'/synthetic/broker.sock',key,approved:true,expectedModel:'configured-fixture',
    exchange:async(envelope,signal,route='/v1/onboarding/enrich')=>{
      calls.push({envelope:structuredClone(envelope),route});
      return signed({schema:'onboarding.hermes.result.v1',runtime:'stateless-llm-inference-v1',...request,toolsExecuted:0,output:{context:'Synthetic result'}});
    }});
  assert.deepEqual(await transport(request),{context:'Synthetic result'});
  assert.deepEqual(request,before);assert.equal(calls.length,1);assert.equal(calls[0].route,'/v1/onboarding/enrich');
  assert.deepEqual(calls[0].envelope,signed(request));
});
