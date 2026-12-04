import http from 'node:http';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const evidence=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(evidence,'../../../..');
const publicRoot=path.join(root,'public/onboarding-v4');
const base='/dashboard/onboarding-v4';
const baselineCommit='bcc3edb4a7bb67f870d6a85c88f3074fffa02308';
const css=await readFile(path.join(publicRoot,'styles.css'),'utf8');
const baselineCss=execFileSync('git',['show',baselineCommit+':public/onboarding-v4/styles.css'],{cwd:root,encoding:'utf8'});
const app=await readFile(path.join(publicRoot,'app.js'),'utf8');
const modalFunction=app.split('\n').find(line=>line.startsWith('function modal(title,body,onSubmit)'));
if(!modalFunction)throw Error('Real modal function not found');
const index=await readFile(path.join(publicRoot,'index.html'),'utf8');
const links=[...index.matchAll(/<link rel="stylesheet" href="__V4_BASE__\/([^"]+)">/g)].map(match=>match[1]);
const dialogMarkup=index.split('\n').find(line=>line.includes('<dialog id="modal"'))?.trim();
if(!dialogMarkup)throw Error('Real modal markup not found');
const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));
if(!binary)throw Error('Chrome required');
await mkdir(evidence,{recursive:true});
const dir=await mkdtemp(path.join(tmpdir(),'v4-analysis-scroll-'));
const errors=[],failures=[],results=[];
const longProgress={status:'done',counter:{done:12,total:12},url:'/synthetic-report/',steps:[
 {id:'import',label:'Requerimiento importado',status:'completed',detail:'Caso sintético de verificación visual'},
 {id:'vault',label:'Adjuntos en la bóveda',status:'completed',detail:'20 de 20 archivos sintéticos',items:Array.from({length:20},(_,i)=>({id:'file-'+i,name:`Documento_sintetico_${i+1}_`+'x'.repeat(75)+'.pdf',format:'PDF',status:'completed'}))},
 {id:'stages',label:'Análisis de Hermes por etapas',status:'completed',detail:'8 de 8 etapas',items:Array.from({length:8},(_,i)=>({id:'stage-'+i,label:`Etapa sintética ${i+1}: revisión del contexto y la evidencia disponible`,status:'completed'}))},
 {id:'report',label:'Reporte de descubrimiento',status:'completed',detail:'Publicado',items:['Recolectar','Redactar','Renderizar','Publicar'].map((label,i)=>({id:'report-'+i,label,status:'completed'}))}
]};
const html=`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Validación sintética del popup</title>${links.map(name=>`<link ${name==='styles.css'?'id="main-styles" ':''}rel="stylesheet" href="${base}/${name}">`).join('')}</head><body><main><h1>Validación de layout</h1><p>Datos sintéticos. Navegador aislado sin sesión de usuario.</p></main>${dialogMarkup}<script type="module">
import {renderAnalysisProgress} from '${base}/analysis-panel.js';
const $=(selector,context=document)=>context.querySelector(selector);
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const run=fn=>fn();
${modalFunction}
window.renderAnalysisProgress=renderAnalysisProgress;
window.openProgress=progress=>{const dialog=$('#modal');if(dialog.open)dialog.close();modal('Progreso del análisis','<div data-analysis-host>'+renderAnalysisProgress(progress)+'</div>');};
window.openOther=()=>{const dialog=$('#modal');if(dialog.open)dialog.close();modal('Modal sintético independiente','<p>Contenido corto del otro modal.</p><label>Nombre<input value="Dato sintético"></label><div class="button-row"><button class="button primary">Guardar</button></div>');};
document.addEventListener('click',event=>{if(event.target.closest('[data-action="close-modal"]'))$('#modal').close();});
window.fixtureReady=true;
</script></body></html>`;
const server=http.createServer((req,res)=>{void(async()=>{
 const pathname=new URL(req.url,'http://fixture').pathname;
 if(pathname==='/'){res.writeHead(200,{'content-type':'text/html'});res.end(html);return;}
 if(pathname==='/baseline-styles.css'){res.writeHead(200,{'content-type':'text/css'});res.end(baselineCss);return;}
 const name=pathname.startsWith(base+'/')?pathname.slice(base.length+1):'';
 if(!/^[a-z0-9.-]+$/.test(name)){res.writeHead(404);res.end();return;}
 try{const content=name==='styles.css'?css:await readFile(path.join(publicRoot,name));res.writeHead(200,{'content-type':name.endsWith('.css')?'text/css':'text/javascript'});res.end(content);}catch{res.writeHead(404);res.end();}
})().catch(error=>{errors.push(error.stack);res.writeHead(500);res.end();});});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
let sequence=0,buffer='';const pending=new Map();
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const message=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(message.method==='Runtime.exceptionThrown')errors.push(message.params);pending.get(message.id)?.(message);pending.delete(message.id);}});
const cdp=async(method,params={},sessionId)=>{const id=++sequence;const response=new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},15000);pending.set(id,message=>{clearTimeout(timer);resolve(message);});});browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const result=await response;if(result.error)throw Error(JSON.stringify(result.error));return result.result;};
const measureExpression=`(()=>{
 const modal=document.querySelector('#modal'),host=modal.querySelector('[data-analysis-host]'),title=modal.querySelector('#modal-title'),close=modal.querySelector('.modal-close');
 const rect=element=>{const r=element.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,top:r.top,bottom:r.bottom,left:r.left,right:r.right};};
 const visible=element=>{if(!element)return false;const r=element.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=-1&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;};
 const actions=[...modal.querySelectorAll('[data-analysis-open],[data-action="analysis-copy-link"]')];
 const styles=getComputedStyle(modal),hostStyles=host&&getComputedStyle(host);
 return{viewport:{width:innerWidth,height:innerHeight},modal:rect(modal),title:rect(title),close:rect(close),titleVisible:visible(title),closeVisible:visible(close),display:styles.display,overflow:styles.overflow,modalClientWidth:modal.clientWidth,modalScrollWidth:modal.scrollWidth,documentScrollWidth:document.documentElement.scrollWidth,
 host:host?{...rect(host),clientHeight:host.clientHeight,scrollHeight:host.scrollHeight,clientWidth:host.clientWidth,scrollWidth:host.scrollWidth,scrollTop:host.scrollTop,overflowY:hostStyles.overflowY}:null,
 actions:actions.map(element=>{const r=rect(element),h=host&&rect(host);return{text:element.textContent,...r,visible:visible(element)&&!!h&&r.top>=h.top-1&&r.bottom<=h.bottom+1};})};
})()`;
const check=(condition,name,context)=>{if(!condition)failures.push({name,context});};
let sessionId;
try{
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'});({sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true}));
 const ev=async expression=>{const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result?.value;};
 const frame=()=>ev('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
 const shot=async name=>{await writeFile(path.join(evidence,name+'.png'),Buffer.from((await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},sessionId)).data,'base64'));};
 const measure=()=>ev(measureExpression);
 const loadStyles=href=>ev(`new Promise((resolve,reject)=>{const link=document.querySelector('#main-styles');link.onload=()=>resolve(true);link.onerror=()=>reject(Error('Styles failed'));link.href=${JSON.stringify(href)};})`);
 await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
 await cdp('Page.navigate',{url:`http://127.0.0.1:${server.address().port}/`},sessionId);
 for(let i=0;i<100;i++){if(await ev('window.fixtureReady===true'))break;await new Promise(resolve=>setTimeout(resolve,30));}
 check(await ev('window.fixtureReady===true'),'fixture ready',{});
 for(const [width,height]of [[1440,900],[1366,500],[390,844],[320,568],[390,300]]){
  const viewport=`${width}x${height}`;
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<=390},sessionId);
  await ev(`window.openProgress(${JSON.stringify(longProgress)})`);await frame();
  const top=await measure();
  check(top.modal.top>=-1&&top.modal.bottom<=height+1,'long modal inside viewport',{viewport,top});
  check(top.titleVisible&&top.closeVisible,'long header and close visible',{viewport,top});
  check(top.host.scrollHeight>top.host.clientHeight&&top.host.clientHeight>0,'long body has scroll range',{viewport,top});
  check(top.documentScrollWidth<=width+1&&top.modalScrollWidth<=top.modalClientWidth+1&&top.host.scrollWidth<=top.host.clientWidth+1,'no horizontal overflow',{viewport,top});
  await shot(`long-top-${viewport}`);
  await cdp('Input.dispatchMouseEvent',{type:'mouseWheel',x:top.host.x+top.host.width/2,y:top.host.y+Math.min(top.host.height/2,35),deltaX:0,deltaY:160},sessionId);await frame();
  const wheel=await measure();check(wheel.host.scrollTop>0,'wheel scrolls inner body',{viewport,wheel});
  await ev(`document.querySelector('[data-analysis-host]').scrollTop=120`);await frame();
  const beforeRepaint=await measure();
  await ev(`document.querySelector('[data-analysis-host]').innerHTML=window.renderAnalysisProgress(${JSON.stringify(longProgress)})`);await frame();
  const afterRepaint=await measure();
  check(Math.abs(beforeRepaint.host.scrollTop-afterRepaint.host.scrollTop)<=1,'polling repaint preserves scroll',{viewport,before:beforeRepaint.host.scrollTop,after:afterRepaint.host.scrollTop});
  await ev(`(()=>{const host=document.querySelector('[data-analysis-host]');host.scrollTop=host.scrollHeight;})()`);await frame();
  const end=await measure();
  check(end.host.scrollTop>=end.host.scrollHeight-end.host.clientHeight-1,'can scroll to final content',{viewport,end});
  check(end.actions.length===2&&end.actions.every(action=>action.visible),'final actions visible',{viewport,end});
  check(end.titleVisible&&end.closeVisible&&Math.abs(top.title.top-end.title.top)<1&&Math.abs(top.close.top-end.close.top)<1,'header fixed while body scrolls',{viewport,top,end});
  await shot(`long-end-${viewport}`);
  const closeWorks=await ev(`(()=>{document.querySelector('.modal-close').click();return !document.querySelector('#modal').open;})()`);check(closeWorks,'close remains functional',{viewport});
  await ev(`window.openProgress({status:'none'})`);await frame();
  const short=await measure();
  check(short.titleVisible&&short.closeVisible,'short header visible',{viewport,short});
  check(short.modal.height<height-32-5,'short modal retains natural height',{viewport,short});
  check(short.host.scrollHeight<=short.host.clientHeight+1,'short body no unnecessary vertical overflow',{viewport,short});
  check(short.documentScrollWidth<=width+1&&short.host.scrollWidth<=short.host.clientWidth+1,'short no horizontal overflow',{viewport,short});
  await shot(`short-${viewport}`);
  await ev('window.openOther()');await frame();const otherCurrent=await measure();
  await loadStyles('/baseline-styles.css');await frame();const otherBaseline=await measure();
  check(JSON.stringify(otherCurrent)===JSON.stringify(otherBaseline),'other modal unchanged from base release',{viewport,otherCurrent,otherBaseline});
  await loadStyles(base+'/styles.css');await frame();
  results.push({viewport,top,wheel,beforeRepaint,afterRepaint,end,short,otherCurrent,otherBaseline,closeWorks});
 }
 check(errors.length===0,'no browser or fixture exceptions',{errors});
}catch(error){failures.push({name:'unexpected validation exception',error:error.stack});}
finally{
 browser.kill('SIGTERM');await new Promise(resolve=>{if(browser.exitCode!==null)resolve();else browser.once('exit',resolve);});
 server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true});
 const report={date:'2026-12-04',timezone:'America/Cancun',mode:'local synthetic isolated Chrome headless',baselineCommit,cssSha256:createHash('sha256').update(css).digest('hex'),renderer:'public/onboarding-v4/analysis-panel.js',modal:'Function and dialog markup extracted verbatim from app.js and index.html',viewports:results.map(r=>r.viewport),status:failures.length?'FAIL':'PASS',failures,browserErrors:errors,results};
 await writeFile(path.join(evidence,'layout-results.json'),JSON.stringify(report,null,2)+'\n');
 const lines=[`Layout validation: ${report.status}`,`Viewports: ${report.viewports.join(', ')}`,`CSS SHA-256: ${report.cssSha256}`,`Failures: ${failures.length}`,`Browser exceptions: ${errors.length}`,...results.map(r=>`${r.viewport}: modal ${r.top.modal.height.toFixed(1)}px; body ${r.top.host.clientHeight}px / ${r.top.host.scrollHeight}px; final actions ${r.end.actions.every(a=>a.visible)}; scroll preserved ${r.beforeRepaint.host.scrollTop} -> ${r.afterRepaint.host.scrollTop}; short ${r.short.modal.height.toFixed(1)}px; other modal unchanged ${JSON.stringify(r.otherCurrent)===JSON.stringify(r.otherBaseline)}`),...failures.map(f=>JSON.stringify(f))];
 await writeFile(path.join(evidence,'layout-validation.log'),lines.join('\n')+'\n');console.log(lines.join('\n'));
 if(failures.length)process.exitCode=1;
}
