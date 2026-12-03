import test from 'node:test';
import assert from 'node:assert/strict';
import {validateContextUrl,isPublicAddress,ContextUrlCapture} from '../src/onboarding-v4/context-url.js';

test('public URL parser preserves document query and rejects credentials, private hosts, IP forms and schemes',()=>{
 assert.equal(validateContextUrl('https://example.org/doc?q=guide#part').href,'https://example.org/doc?q=guide#part');
 for(const u of ['file:///etc/passwd','https://u:p@example.org/','http://127.1/','http://2130706433/','http://[::1]/','http://metadata.google.internal/','http://localhost/','https://example.org/?token=secret','https://example.org:444/'])assert.throws(()=>validateContextUrl(u),{status:400});
});
test('address policy rejects local, metadata, reserved and IPv4-in-IPv6 forms',()=>{
 for(const a of ['127.0.0.1','10.0.0.1','192.168.1.2','169.254.169.254','100.64.0.1','0.0.0.0','224.0.0.1','192.0.2.1','::1','fc00::1','fe80::1','::ffff:127.0.0.1','2001:db8::1'])assert.equal(isPublicAddress(a),false,a);
 assert.equal(isPublicAddress('93.184.216.34'),true);assert.equal(isPublicAddress('2606:4700:4700::1111'),true);
});
test('IPv6 policy applies CIDRs independent of zero-padding and compressed spelling',()=>{
 for(const address of ['2001:0000:1234::1','2001:0002::1','2001:0db8::1','2001:0010::1','2001:0020::1','3fff::1'])assert.equal(isPublicAddress(address),false,address);
 assert.equal(isPublicAddress('2606:4700:4700:0000:0000:0000:0000:1111'),true);
});
const resolver={resolveCname:async()=>[],resolve4:async()=>['93.184.216.34'],resolve6:async()=>[]};
const reply=(status,body='hello',headers={})=>({status,headers:{'content-type':'text/plain',...headers},body:(async function*(){yield Buffer.from(body);})()});
test('mixed public/private DNS is blocked before transport',async()=>{
 let calls=0;const c=new ContextUrlCapture({resolver:{...resolver,resolve6:async()=>['::1']},transport:async()=>{calls++;return reply(200);}});
 await assert.rejects(c.capture('https://example.org/a.txt'),{code:'url-target-blocked'});assert.equal(calls,0);
});
test('CNAME to internal host is blocked before transport',async()=>{
 let calls=0;const c=new ContextUrlCapture({resolver:{...resolver,resolveCname:async()=>['metadata.google.internal']},transport:async()=>{calls++;return reply(200);}});
 await assert.rejects(c.capture('https://example.org/a.txt'),{code:'url-target-blocked'});assert.equal(calls,0);
});
test('capture pins approved IP and does not send credentials; redirects revalidate before request',async()=>{
 const calls=[],c=new ContextUrlCapture({resolver,transport:async(u,o)=>{calls.push({u,o});return calls.length===1?reply(302,'',{'location':'http://169.254.169.254/latest/meta-data'}):reply(200);}});
 await assert.rejects(c.capture('https://example.org/a.txt'),e=>e.code==='url-target-blocked'||e.code==='url-invalid');
 assert.equal(calls.length,1);assert.equal(calls[0].o.address,'93.184.216.34');assert.equal(calls[0].o.headers.authorization,undefined);assert.equal(calls[0].o.headers.cookie,undefined);
});
test('requires-access on HTTP403 or login HTML, no invented captured content',async()=>{
 for(const response of [reply(403),reply(200,'<html><form><input type="password"></form></html>',{'content-type':'text/html'})]){
  const c=new ContextUrlCapture({resolver,transport:async()=>response});const r=await c.capture('https://example.org/doc');assert.equal(r.status,'requires-access');assert.equal(r.bytes,undefined);
 }
});
test('real bytes captured once with original/final URL and deadline enforced',async()=>{
 const c=new ContextUrlCapture({resolver,transport:async()=>reply(200,'hello')});const r=await c.capture('https://example.org/a.txt#part');assert.equal(r.bytes.toString(),'hello');assert.equal(r.originalUrl,'https://example.org/a.txt#part');assert(r.capturedAt);
 const slow=new ContextUrlCapture({resolver,timeoutMs:20,transport:async()=>new Promise(()=>{})});await assert.rejects(slow.capture('https://example.org/a.txt'),{code:'url-timeout'});
});
