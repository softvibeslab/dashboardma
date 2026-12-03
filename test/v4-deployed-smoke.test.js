import test from 'node:test';
import assert from 'node:assert/strict';

const smoke=await import('../scripts/v4-deployed-smoke.mjs').catch(error=>{
  if(error.code==='ERR_MODULE_NOT_FOUND')return {};
  throw error;
});
const origin='https://deployment.example.test',basePath='/dashboard/onboarding-v4';
const verify=options=>{
  assert.equal(typeof smoke.verifyV4Deployment,'function','Public verification must distinguish an actual V4 deployment from generic login routing');
  return smoke.verifyV4Deployment({origin,...options});
};
const html='<html><head><title>Equipo · MobilityApps V4</title></head><body>Espacio del equipo</body></html>';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8'}});
function fixture(overrides={},customBase=basePath){
  const calls=[];
  const routes={
    '/api/config':()=>json({authMode:'sso',basePath:customBase,loginUrl:'/dashboard/auth/login?returnTo=private-value'}),
    '/':()=>new Response(html,{headers:{'content-type':'text/html; charset=utf-8'}}),
    '/app.js':()=>new Response('import {render} from "./context.js"; const view=`<form></form>`;',{headers:{'content-type':'text/javascript; charset=utf-8'}}),
    '/context.js':()=>new Response('export const render=()=>"Contexto";',{headers:{'content-type':'application/javascript'}}),
    '/styles.css':()=>new Response('body { color: black; }',{headers:{'content-type':'text/css'}}),
    '/api/access':()=>json({error:{code:'authentication',message:'Sesión requerida.'}},401),
    '/api/cases':()=>json({error:{code:'authentication',message:'Sesión requerida.'}},401),
    ...overrides
  };
  return {calls,fetchImpl:async(url,options)=>{
    calls.push({url,options});
    assert.equal(options.method,'GET');assert.equal(options.redirect,'manual');assert.equal(options.credentials,'omit');
    assert.ok(options.signal instanceof AbortSignal);assert.equal(options.signal.aborted,false);
    assert.equal(new URL(url).origin,origin);assert.equal(options.body,undefined);
    assert.equal(new Headers(options.headers).get('cookie'),null);assert.equal(new Headers(options.headers).get('authorization'),null);
    const route=new URL(url).pathname.slice(customBase.length);
    assert.ok(routes[route],`Unexpected public verification route: ${route}`);
    return routes[route]();
  }};
}
const check=(report,name)=>{const item=report.checks.find(item=>item.name===name);assert.ok(item,`Missing diagnostic ${name}`);return item;};

test('Public V4 verification accepts compatible SSO config HTML assets and anonymous JSON 401 responses',async()=>{
  const f=fixture(),report=await verify(f);
  assert.equal(report.ok,true);assert.equal(report.checks.length,7);assert.ok(report.checks.every(item=>item.ok));
  assert.equal(f.calls.length,7);assert.equal(check(report,'config.sso').status,200);
  assert.equal(check(report,'private-auth.access').status,401);assert.equal(check(report,'private-auth.cases').status,401);
  assert.ok(report.checks.every(item=>typeof item.detail==='string'));
});

test('Generic Microsoft redirects never count as a deployed V4 and never expose redirect details',async()=>{
  const secret='fixture-oauth-secret-never-display';
  const f=fixture(Object.fromEntries(['/api/config','/','/app.js','/context.js','/styles.css','/api/access','/api/cases'].map(route=>[
    route,()=>new Response(secret,{status:302,headers:{location:`https://login.microsoftonline.com/tenant/oauth2/authorize?state=${secret}`,'set-cookie':`state=${secret}`}})
  ])));
  const report=await verify(f);
  assert.equal(report.ok,false);assert.ok(report.checks.every(item=>!item.ok&&item.status===302));
  assert.equal(f.calls.length,7);assert.ok(!JSON.stringify(report).includes(secret));
  assert.ok(!JSON.stringify(report).includes('login.microsoftonline.com'));
});

test('Foreign JSON 401 errors do not satisfy the V4 authentication contract',async()=>{
  const f=fixture({
    '/api/access':()=>json({error:{code:'proxy-unauthorized',message:'Generic proxy rejection'}},401),
    '/api/cases':()=>json({message:'Authentication required by another application'},401)
  });
  const report=await verify(f);
  assert.equal(report.ok,false,'A generic JSON 401 must not certify the V4 private endpoints');
  assert.equal(check(report,'private-auth.access').ok,false);assert.equal(check(report,'private-auth.cases').ok,false);
  assert.equal(check(report,'private-auth.access').status,401);assert.equal(check(report,'private-auth.cases').status,401);
});

test('V4 diagnostics distinguish invalid config, missing V4 HTML, invalid assets and private auth failures',async()=>{
  const f=fixture({
    '/api/config':()=>json({authMode:'local-review',basePath:'/dashboard/onboarding-v3'}),
    '/':()=>new Response('<html><title>Sign in</title></html>',{headers:{'content-type':'text/html'}}),
    '/app.js':()=>new Response('<html><body>Login</body></html>',{headers:{'content-type':'text/javascript'}}),
    '/context.js':()=>new Response('export const render=()=>1;',{headers:{'content-type':'text/plain'}}),
    '/styles.css':()=>new Response('missing',{status:404,headers:{'content-type':'text/plain'}}),
    '/api/access':()=>json({identities:['private-content-must-not-be-reported']},200),
    '/api/cases':()=>new Response('<html>Login</html>',{status:401,headers:{'content-type':'text/html'}})
  });
  const report=await verify(f);assert.equal(report.ok,false);
  for(const name of ['config.sso','routing.index','assets.app.js','assets.context.js','assets.styles.css','private-auth.access','private-auth.cases'])assert.equal(check(report,name).ok,false);
  assert.ok(!JSON.stringify(report).includes('private-content-must-not-be-reported'));
});

test('Malformed JSON, HTML disguised as CSS and network errors fail without exposing server content',async()=>{
  const secret='fixture-error-body-and-network-secret';
  const f=fixture({
    '/api/config':()=>new Response(secret,{headers:{'content-type':'application/json'}}),
    '/styles.css':()=>new Response(`<!-- greeting --><!doctype html><body>${secret}</body>`,{headers:{'content-type':'text/css'}}),
    '/api/access':()=>new Response(secret,{status:401,headers:{'content-type':'application/json'}}),
    '/context.js':()=>{throw Error(secret);}
  });
  const report=await verify(f);assert.equal(report.ok,false);
  for(const name of ['config.sso','assets.styles.css','private-auth.access','assets.context.js'])assert.equal(check(report,name).ok,false);
  assert.equal(check(report,'assets.context.js').status,null);assert.ok(!JSON.stringify(report).includes(secret));
});

test('V4 verification bounds response bodies and reports an aborted request without leaking errors',async()=>{
  const f=fixture({
    '/app.js':()=>new Response('x'.repeat(600*1024),{headers:{'content-type':'text/javascript'}}),
    '/context.js':()=>{throw new DOMException('fixture-private-timeout-detail','TimeoutError');}
  });
  const report=await verify(f);assert.equal(report.ok,false);
  assert.equal(check(report,'assets.app.js').ok,false);assert.equal(check(report,'assets.context.js').ok,false);
  assert.ok(!JSON.stringify(report).includes('fixture-private-timeout-detail'));
});

test('Custom V4 base paths are checked exactly and unsafe origins never trigger a request',async()=>{
  const custom='/team/onboarding',f=fixture({},custom);
  assert.equal((await verify({...f,basePath:custom})).ok,true);
  const wrong=fixture({'/api/config':()=>json({authMode:'sso',basePath:'/wrong'})});
  assert.equal(check(await verify(wrong),'config.sso').ok,false);
  let calls=0;
  for(const invalid of ['https://user:secret@deployment.example.test','https://deployment.example.test?token=secret','file:///private/file']){
    const report=await verify({origin:invalid,fetchImpl:async()=>{calls++;assert.fail('Unsafe origin requested');}});
    assert.equal(report.ok,false);assert.ok(!JSON.stringify(report).includes('secret'));
  }
  assert.equal(calls,0);
});
