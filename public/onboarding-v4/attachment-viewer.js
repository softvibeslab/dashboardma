// Human file reading is independent of the saved extraction and AI coverage.
const list=value=>Array.isArray(value)?value:[];
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const formats={txt:'Texto',md:'Markdown',sql:'SQL',csv:'CSV',json:'JSON',pdf:'PDF',png:'PNG',jpg:'JPEG',jpeg:'JPEG',webp:'WebP',xlsx:'Excel',xls:'Excel',docx:'Word',doc:'Word',pptx:'PowerPoint',ppt:'PowerPoint',zip:'ZIP'};
const previewTypes=new Set(['txt','md','sql','csv','json','pdf','png','jpg','jpeg','webp']);
const mimeTypes=new Set(['text/plain','application/pdf','image/png','image/jpeg','image/webp']);
const stamp=value=>value&&!Number.isNaN(Date.parse(value))?new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'Fecha no informada';

export function boundWorkItemUrl(snapshot,item=snapshot?.root){
 const root=snapshot?.root,id=Number(item?.id);
 if(snapshot?.organization!=='https://dev.azure.com/MobileappsAmerica'||snapshot.project!=='agileNestCorp'||root?.fields?.['System.TeamProject']!=='agileNestCorp'||item?.fields?.['System.TeamProject']!=='agileNestCorp'||!Number.isSafeInteger(id)||id<=0)return '';
 if(item!==root&&!list(snapshot.children).includes(item))return '';
 const expected=`https://dev.azure.com/MobileappsAmerica/agileNestCorp/_workitems/edit/${id}`;
 return item.webUrl===expected?expected:'';
}
function attachmentPath(value){
 try{const url=new URL(value);if(url.origin!=='https://dev.azure.com'||url.username||url.password||url.hash||url.port)return '';
  return /^\/MobileappsAmerica\/(?:agileNestCorp\/|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/)?_apis\/wit\/attachments\/[a-zA-Z0-9-]+$/i.test(url.pathname)?url.pathname:'';
 }catch{return '';}
}
export function attachmentPresentation(snapshot,item,attachment){
 const name=String(attachment?.name||attachment?.fileName||'Adjunto sin nombre'),extension=name.split('.').at(-1).toLowerCase(),path=attachmentPath(attachment?.url);
 const available=Boolean(snapshot?.organization==='https://dev.azure.com/MobileappsAmerica'&&snapshot.project==='agileNestCorp'&&item?.fields?.['System.TeamProject']==='agileNestCorp'&&path&&list(item.relations).some(r=>r.rel==='AttachedFile'&&attachmentPath(r.url)===path));
 return {name,format:formats[extension]||'Archivo',preview:previewTypes.has(extension),available,origin:boundWorkItemUrl(snapshot,item)};
}

export function downloadFileName(disposition,fallback='adjunto'){
 let name=fallback;const encoded=String(disposition||'').match(/filename\*=UTF-8''([^;]+)/i),plain=String(disposition||'').match(/filename="([^"\\]*)"/i);
 try{if(encoded)name=decodeURIComponent(encoded[1]);else if(plain)name=plain[1];}catch{/* Use the saved name when the response header is malformed. */}
 const raw=new TextDecoder().decode(new TextEncoder().encode(String(name))),clean=raw.replaceAll('\\','/').split('/').at(-1).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069"<>:|?*]/g,'_').trim();
 const chars=[...clean],extension=clean.includes('.')?'.'+clean.split('.').at(-1):'',suffix=[...extension].length<=15?extension:'';
 const value=chars.length>180?chars.slice(0,180-[...suffix].length).join('')+suffix:clean;
 return value&&value!=='.'&&value!=='..'?value:'adjunto';
}

export function createAttachmentViewer({basePath,getCase,fetcher=(...args)=>fetch(...args)}={}){
 const dialog=document.createElement('dialog');dialog.className='attachment-viewer';dialog.setAttribute('aria-labelledby','attachment-viewer-title');document.body.append(dialog);
 let current=null,generation=0,controller=null,opener=null,scroll={x:0,y:0},objectUrls=[];
 const revoke=()=>{objectUrls.forEach(url=>URL.revokeObjectURL(url));objectUrls=[];};
 const blobUrl=blob=>{const url=URL.createObjectURL(blob);objectUrls.push(url);return url;};
 const cancel=()=>{generation++;controller?.abort();controller=null;};
 const content=()=>dialog.querySelector('[data-attachment-content]');
 const status=(message,error=false)=>{const node=dialog.querySelector('[data-attachment-status]');node.textContent=message;node.setAttribute('role',error?'alert':'status');node.classList.toggle('error',error);};
 const controls=busy=>{dialog.querySelectorAll('[data-viewer-action]').forEach(button=>{button.disabled=busy&&['original','download','retry'].includes(button.dataset.viewerAction);});};
 const endpoint=mode=>`${basePath}/api/cases/${encodeURIComponent(current.caseId)}/sources/${encodeURIComponent(current.source.id)}/items/${encodeURIComponent(current.item.id)}/attachments/${current.index}?mode=${mode}`;
 const findTarget=button=>{
  const state=getCase?.(),source=list(state?.sourceSnapshots).find(s=>s.id===button.dataset.sourceId),snapshot=source?.snapshot;
  const item=[snapshot?.root,...list(snapshot?.children).filter(x=>x.fields)].find(x=>String(x?.id)===button.dataset.itemId),index=Number(button.dataset.attachmentIndex);
  if(!state?.id||!source||!item||!/^\d+$/.test(button.dataset.attachmentIndex||'')||!Number.isSafeInteger(index)||!item.attachments?.[index])return null;
  const attachment=item.attachments[index];return {caseId:state.id,source,snapshot,item,index,attachment,...attachmentPresentation(snapshot,item,attachment)};
 };
 const showText=(text,source)=>{content().replaceChildren();const label=document.createElement('p');label.className='hint';label.textContent=source;const pre=document.createElement('pre');pre.className='attachment-viewer-text';pre.tabIndex=0;pre.textContent=text;content().append(label,pre);};
 const setSelected=mode=>{dialog.querySelectorAll('[data-viewer-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.viewerMode===mode)));};
 function showExtracted(){
  if(!current||current.attachment.status!=='extracted'||typeof current.attachment.text!=='string')return;
  cancel();revoke();controls(false);setSelected('extracted');showText(current.attachment.text,'Texto extraído conservado en el snapshot. Puede diferir del archivo original disponible ahora.');status(current.attachment.text?'Texto del snapshot disponible.':'El texto extraído está vacío.');
 }
 function nativePdf(selection,signal){
  const note=document.createElement('p');note.className='hint';note.textContent='Visor PDF del navegador. Si no muestra el documento, ábrelo en otra pestaña o descarga el original.';
  const open=document.createElement('a');open.className='button small';open.href=endpoint('preview');open.target='_blank';open.rel='noopener noreferrer';open.textContent='Abrir PDF en otra pestaña';content().append(note,open);
  if(navigator.pdfViewerEnabled===false){status('Este navegador no ofrece vista previa PDF. Puedes abrirlo o descargarlo.');return Promise.resolve();}
  // The native PDF viewer isolates the document. An HTML sandbox disables PDF plugins.
  // Its authenticated response has its own restrictive CSP; no blob inherits the app CSP.
  const frame=document.createElement('iframe');frame.className='attachment-viewer-pdf';frame.title=`PDF: ${selection.name}`;frame.referrerPolicy='same-origin';
  return new Promise((resolve,reject)=>{
   const finish=error=>{frame.onload=null;frame.onerror=null;signal.removeEventListener('abort',aborted);error?reject(error):resolve();};
   const aborted=()=>{frame.remove();finish(new DOMException('Canceled','AbortError'));};
   frame.onerror=()=>{frame.remove();finish(Error('No se pudo abrir el PDF. Puedes reintentar o revisar el origen en Azure.'));};
   frame.onload=()=>{
    let doc;try{doc=frame.contentDocument;}catch{/* Some native viewers isolate their document from the parent. */}
    if(doc?.location?.href==='about:blank')return;
    if(doc?.contentType?.includes('application/json')){
     let error;try{error=JSON.parse(doc.body?.textContent||'').error;}catch{/* Invalid response remains a generic failure. */}
     frame.remove();finish(Error(error?.code==='authentication'?'Tu sesión terminó. Conserva tus cambios e inicia sesión para consultar el archivo.':error?.message||'No se pudo recuperar el PDF. Puedes revisar su origen en Azure.'));return;
    }
    status('PDF abierto en el visor del navegador. La lectura IA permanece sin cambios.');finish();
   };
   signal.addEventListener('abort',aborted,{once:true});frame.src=endpoint('preview');content().append(frame);
  });
 }
 async function request(mode){
  if(!current?.available)return;
  cancel();revoke();const own=++generation,selection=current;const requestController=new AbortController();controller=requestController;const timeout=setTimeout(()=>requestController.abort(),35000);
  controls(true);setSelected('original');content().replaceChildren();status(mode==='download'?'Preparando descarga del original…':'Cargando archivo original…');
  try{
   if(mode==='preview'&&selection.format==='PDF'){await nativePdf(selection,requestController.signal);return;}
   const response=await fetcher(endpoint(mode),{credentials:'same-origin',cache:'no-store',signal:requestController.signal});
   if(!response.ok){let body;try{body=await response.json();}catch{/* Do not expose a proxy response. */}throw Object.assign(Error(response.status===401?'Tu sesión terminó. Conserva tus cambios e inicia sesión para consultar el archivo.':body?.error?.message||'No se pudo recuperar el archivo. Puedes revisar su origen en Azure.'),{status:response.status});}
   const type=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
   if(mode==='preview'&&!mimeTypes.has(type))throw Error('Este formato no tiene una vista previa disponible en V4. Descarga el original.');
   const blob=await response.blob();if(own!==generation||current!==selection||!dialog.open)return;
   if(mode==='download'){
    const a=document.createElement('a');a.href=blobUrl(new Blob([blob],{type:'application/octet-stream'}));a.download=downloadFileName(response.headers.get('content-disposition'),selection.name);a.textContent='Volver a descargar el original';a.className='button';content().append(a);a.click();status('Descarga preparada. Consulta las descargas de tu navegador.');
   }else if(type==='text/plain'){
    const text=await blob.text();if(own!==generation)return;showText(text,'Archivo original consultado ahora. Mostrarlo no modifica el texto extraído ni la lectura IA.');status(text?'Archivo original disponible.':'El archivo original está vacío.');
   }else if(type.startsWith('image/')){
    const img=document.createElement('img');img.className='attachment-viewer-image';img.alt=selection.name;img.src=blobUrl(new Blob([blob],{type}));img.addEventListener('error',()=>{if(own===generation)status('No se pudo mostrar la imagen. Puedes descargar el original.',true);});content().append(img);status('Imagen original. La lectura IA permanece sin cambios.');
   }else{throw Error('El tipo de archivo recibido no corresponde a su vista previa. Descarga el original.');
   }
  }catch(error){
   if(own!==generation||!dialog.open)return;
   status(error.name==='AbortError'?'La consulta tardó demasiado. Puedes reintentar o revisar el origen en Azure.':error.message,true);
   const button=document.createElement('button');button.type='button';button.className='button small';button.dataset.viewerAction='retry';button.dataset.retryMode=mode;button.textContent='Reintentar';content().append(button);
  }finally{clearTimeout(timeout);if(own===generation){controller=null;controls(false);}}
 }
 function open(button){
  const selection=findTarget(button);if(!selection)return;
  cancel();revoke();current=selection;opener=button;scroll={x:window.scrollX,y:window.scrollY};
  const hasExtracted=selection.attachment.status==='extracted'&&typeof selection.attachment.text==='string';
  dialog.innerHTML=`<header class="attachment-viewer-heading"><div><p class="eyebrow">ARCHIVO DEL REQUERIMIENTO</p><h2 id="attachment-viewer-title">${escape(selection.name)}</h2><p class="hint">${escape(selection.format)} · Origen #${escape(selection.item.id)} · revisión ${escape(selection.item.rev||selection.attachment.sourceRevision||'—')} del snapshot · ${escape(stamp(selection.source.retrievedAt||selection.snapshot.fetchedAt))}</p></div><button type="button" class="button small" data-viewer-action="close" autofocus>Cerrar</button></header><div class="attachment-viewer-toolbar">${selection.available&&selection.preview?'<button type="button" class="button small" data-viewer-action="original" data-viewer-mode="original">Archivo original</button>':''}${hasExtracted?'<button type="button" class="button small" data-viewer-action="extracted" data-viewer-mode="extracted">Texto extraído del snapshot</button>':''}${selection.available?'<button type="button" class="button small" data-viewer-action="download">Descargar original</button>':''}${selection.origin?`<a class="button small" href="${escape(selection.origin)}" target="_blank" rel="noopener noreferrer">Abrir origen en Azure ↗</a>`:''}</div><p class="attachment-viewer-status" data-attachment-status role="status" aria-live="polite"></p><div class="attachment-viewer-content" data-attachment-content></div><footer class="hint attachment-viewer-footer">Ver un archivo no cambia su estado de lectura por Hermes. Texto: hasta 1 MiB y 500.000 caracteres. PDF, imágenes y descarga: hasta 20 MiB.</footer>`;
  if(!dialog.open)dialog.showModal();dialog.querySelector('[data-viewer-action="close"]').focus({preventScroll:true});
  if(button.dataset.attachmentAction==='extracted')showExtracted();else void request(button.dataset.attachmentAction==='download'?'download':'preview');
 }
 const onDocumentClick=event=>{const button=event.target.closest('[data-attachment-action]');if(!button||button.disabled)return;event.preventDefault();open(button);};
 document.addEventListener('click',onDocumentClick);
 dialog.addEventListener('click',event=>{const button=event.target.closest('[data-viewer-action]');if(!button||button.disabled)return;const action=button.dataset.viewerAction;if(action==='close')closeViewer();else if(action==='extracted')showExtracted();else void request(action==='download'?'download':action==='retry'?button.dataset.retryMode:'preview');});
 function finishClose(){if(dialog.open||!current)return;cancel();revoke();const target=opener?.isConnected?opener:current&&[...document.querySelectorAll('[data-attachment-action]')].find(button=>button.dataset.sourceId===current.source.id&&button.dataset.itemId===String(current.item.id)&&button.dataset.attachmentIndex===String(current.index));current=null;dialog.replaceChildren();target?.focus({preventScroll:true});window.scrollTo(scroll.x,scroll.y);}
 function closeViewer(){dialog.close();finishClose();}
 dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const targets=[...dialog.querySelectorAll('button:not(:disabled),a[href],iframe,[tabindex="0"]')].filter(node=>node.getClientRects().length),first=targets[0],last=targets.at(-1);
  if(event.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){event.preventDefault();last?.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
 });
 dialog.addEventListener('cancel',event=>{event.preventDefault();closeViewer();});
 dialog.addEventListener('close',finishClose);
 return {close:closeViewer,destroy(){cancel();revoke();document.removeEventListener('click',onDocumentClick);dialog.remove();}};
}
