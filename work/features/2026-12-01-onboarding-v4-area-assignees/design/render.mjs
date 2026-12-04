import {spawn} from 'node:child_process';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const directory=path.dirname(fileURLToPath(import.meta.url)),profile=await mkdtemp(path.join(tmpdir(),'v4-area-design-'));
const chrome=spawn(process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));let socket;
const checks=[],interactions=[],captures=[],requests=[];
try{
 let port;for(let n=0;n<300;n++){try{port=(await readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await pause(100);}}
 if(!port)throw Error('Chrome did not start');
 const tabs=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();socket=new WebSocket(tabs[0].webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
 let id=0;const pending=new Map();socket.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url))requests.push(m.params.request.url);const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const current=++id,timer=setTimeout(()=>reject(Error(method+' timed out')),20000);pending.set(current,{resolve,reject,timer});socket.send(JSON.stringify({id:current,method,params}));});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const assert=async(name,expression)=>{const passed=Boolean(await evaluate(expression));interactions.push({name,passed});if(!passed)throw Error(name);};
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Network.setBlockedURLs',{urls:['http://*','https://*']});await send('Emulation.setDeviceMetricsOverride',{width:1280,height:1000,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:pathToFileURL(path.join(directory,'wireframe.html')).href});
 for(let n=0;n<100;n++){if(await evaluate('document.readyState==="complete"'))break;await pause(50);}
 const shot=async(file,figure=false)=>{const clip=figure?await evaluate('(()=>{const r=document.querySelector(".diagram img").getBoundingClientRect();return {x:r.x,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()'):await evaluate('({x:0,y:0,width:innerWidth,height:Math.ceil(document.querySelector("#preview").getBoundingClientRect().bottom+scrollY+28),scale:1})');const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip});await writeFile(path.join(directory,file),Buffer.from(r.data,'base64'));captures.push(file);};
 for(const width of [1280,390]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width===390});
  for(const scenario of ['qa','backend','multi','empty','none','stale']){
   await evaluate(`chooseScenario(${JSON.stringify(scenario)});scrollTo(0,0);true`);
   const check=await evaluate(`({scenario:${JSON.stringify(scenario)},width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,missingImages:[...document.images].filter(e=>!e.complete||!e.naturalWidth).length})`);checks.push(check);if(check.overflow||check.missingImages)throw Error('Layout '+scenario);
   await assert(width+' '+scenario+' options are eligible for selected area','[...person.options].filter(o=>o.value).every(o=>!area.value||people.find(p=>p.id===o.value).areaIds.includes(area.value))');
   if(scenario==='backend')await shot(width===1280?'wireframe-desktop.png':'wireframe-mobile.png');
   if(scenario==='empty'&&width===1280)await shot('wireframe-empty.png');
   if(scenario==='stale'&&width===1280)await shot('wireframe-stale.png');
  }
  await evaluate('chooseScenario("qa");area.value="backend";area.dispatchEvent(new Event("change"));true');await assert(width+' changing area clears incompatible person','person.value===""&&saved.ownerId==="elena"');
  await evaluate('chooseScenario("qa");person.value="alex";area.value="backend";area.dispatchEvent(new Event("change"));true');await assert(width+' multi-area person is retained','person.value==="alex"&&saved.ownerId==="elena"');
  await evaluate('document.querySelector("#assignment").requestSubmit();true');await assert(width+' save is explicit','saved.areaId==="backend"&&saved.ownerId==="alex"&&!result.hidden');
  await evaluate('chooseScenario("empty");true');await assert(width+' empty area allows its inbox','person.options.length===1&&!save.disabled&&document.getElementById("people-hint").textContent.includes("No hay personas disponibles")');
  await evaluate('chooseScenario("none");true');await assert(width+' no-area individual assignment preserved','person.value==="sam"&&person.options.length===people.length+1');
  await evaluate('chooseScenario("stale");true');await assert(width+' historical mismatch stays informational','!warning.hidden&&!person.querySelector("option[value=elena]")&&saved.ownerId==="elena"&&save.disabled');
  await evaluate('inbox.click();true');await assert(width+' empty historical area supports explicit inbox choice','person.options.length===1&&person.value===""&&!save.disabled&&saved.ownerId==="elena"');
 }
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:1000,deviceScaleFactor:1,mobile:false});await evaluate('chooseScenario("qa");scrollTo(0,0);true');await shot('flow.png',true);
 if(requests.length)throw Error('Unexpected external requests');
 const result={generatedAt:new Date().toISOString(),scope:'Offline synthetic design only',checks,interactions,captures,externalRequests:requests.length};await writeFile(path.join(directory,'validation.json'),JSON.stringify(result,null,2)+'\n');process.stdout.write(JSON.stringify({layoutChecks:checks.length,interactionChecks:interactions.length,externalRequests:requests.length,captures})+'\n');
}finally{socket?.close();chrome.kill('SIGTERM');await new Promise(resolve=>{if(chrome.exitCode!==null)resolve();else{chrome.once('exit',resolve);setTimeout(resolve,3000);}});await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200});}
