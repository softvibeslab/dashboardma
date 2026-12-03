import {spawn} from 'node:child_process';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const directory=path.dirname(fileURLToPath(import.meta.url)),profile=await mkdtemp(path.join(tmpdir(),'v4-delivery-design-'));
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
 const shot=async(file,figure=false)=>{const clip=figure?await evaluate('(()=>{const r=document.querySelector(".diagram img").getBoundingClientRect();return {x:r.x,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()'):await evaluate('({x:0,y:0,width:innerWidth,height:Math.ceil(document.querySelector(".paper").getBoundingClientRect().bottom+scrollY+50),scale:1})');const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip});await writeFile(path.join(directory,file),Buffer.from(r.data,'base64'));captures.push(file);};
 for(const width of [1280,390]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width===390});
  for(const scenario of ['accepted','draft']){
   await evaluate(`setScenario(${JSON.stringify(scenario)});scrollTo(0,0);true`);
   const check=await evaluate(`({scenario:${JSON.stringify(scenario)},width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,missingImages:[...document.images].filter(e=>!e.complete||!e.naturalWidth).length})`);checks.push(check);if(check.overflow||check.missingImages)throw Error('Layout '+scenario);
   await assert(width+' '+scenario+' three template blocks visible','document.querySelectorAll(".document-section").length===3');
   await assert(width+' '+scenario+' preserved annex content','["Dentro del alcance","Fuera del alcance","Escenarios de prueba","Preguntas y respuestas","Fuentes y evidencia"].every(t=>document.querySelector(".annex").textContent.includes(t))');
   await assert(width+' '+scenario+' no editable functional fields','!document.querySelector(".paper input,.paper textarea,.paper select,[contenteditable=true]")');
   await assert(width+' '+scenario+' permission-gated handoff',`document.getElementById('handoff').disabled===${scenario==='draft'}`);
   if(scenario==='accepted')await shot(width===1280?'wireframe-desktop.png':'wireframe-mobile.png');
   if(scenario==='draft'&&width===1280)await shot('wireframe-draft.png');
  }
  await evaluate('setScenario("accepted");document.getElementById("download").click();true');await assert(width+' existing markdown export demo','!result.hidden&&result.textContent.includes("Markdown")');
  await evaluate('document.getElementById("handoff").click();true');await assert(width+' existing technical handoff demo','!result.hidden&&result.textContent.includes("permisos")');
  await evaluate('setScenario("draft");true');await assert(width+' draft never claims acceptance','document.getElementById("acceptance-record").textContent.includes("Sin aceptación vigente")&&!document.getElementById("acceptance-record").textContent.includes("Aceptado el")');
 }
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:1000,deviceScaleFactor:1,mobile:false});await evaluate('setScenario("accepted");scrollTo(0,0);true');await shot('flow.png',true);
 await send('Emulation.setEmulatedMedia',{media:'print'});await assert('print excludes application controls','[".demo",".sidebar",".intro",".toolbar",".state",".diagram"].every(s=>getComputedStyle(document.querySelector(s)).display==="none")');await assert('print retains all template blocks and annex','[...document.querySelectorAll(".document-section,.annex")].every(e=>getComputedStyle(e).display!=="none")');
 const pdf=await send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true});await writeFile(path.join(directory,'wireframe-print.pdf'),Buffer.from(pdf.data,'base64'));captures.push('wireframe-print.pdf');
 if(requests.length)throw Error('Unexpected external requests');
 const result={generatedAt:new Date().toISOString(),scope:'Offline synthetic design only; no product API calls',checks,interactions,captures,externalRequests:requests.length};await writeFile(path.join(directory,'validation.json'),JSON.stringify(result,null,2)+'\n');process.stdout.write(JSON.stringify({layoutChecks:checks.length,interactionChecks:interactions.length,externalRequests:requests.length,captures})+'\n');
}finally{socket?.close();chrome.kill('SIGTERM');await new Promise(resolve=>{if(chrome.exitCode!==null)resolve();else{chrome.once('exit',resolve);setTimeout(resolve,3000);}});await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200});}
