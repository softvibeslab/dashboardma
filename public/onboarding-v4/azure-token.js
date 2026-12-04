// Feature 2026-12-04-v4-formulario-tokens-azure: formulario público de un solo uso. El token nunca se guarda en el navegador.
const root=document.getElementById('token-root'),base=root.dataset.base,code=location.pathname.split('/').filter(Boolean).at(-1);
const endpoint=`${base}/azure-token/${encodeURIComponent(code)}`;
const fields=document.getElementById('token-fields'),form=document.getElementById('token-form'),message=document.getElementById('token-message'),results=document.getElementById('token-results'),submit=document.getElementById('token-submit');
const el=(tag,props={},...children)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='dataset')Object.assign(n.dataset,v);else if(k in n)n[k]=v;else n.setAttribute(k,v);}n.append(...children);return n;};
const say=(text,error=false)=>{message.textContent=text;message.classList.toggle('error',error);};
const unavailable=()=>{document.body.replaceChildren(el('main',{className:'token-page'},el('h1',{},'Este link ya no está disponible'),el('p',{},'Pide un link nuevo a la persona que administra Onboarding V4.')));};
let organizations=[];
async function load(){
 const r=await fetch(`${endpoint}/info`,{headers:{accept:'application/json'},cache:'no-store'});
 if(!r.ok)return unavailable();
 const info=await r.json();organizations=info.organizations;
 const expires=document.querySelector('[data-expires]');expires.textContent=('Este link vence el '+new Date(info.expiresAt).toLocaleString('es-MX',{dateStyle:'long',timeStyle:'short'})+'.').replace(/\.\.$/,'.');expires.hidden=false;
 document.querySelector('[data-org-links]').replaceChildren(...organizations.flatMap((o,i)=>[...(i?[' o ']:[]),el('a',{href:o.url,target:'_blank',rel:'noopener noreferrer'},o.url.replace('https://',''))]));
 fields.replaceChildren(...organizations.map(o=>{
  const input=el('input',{type:'password',id:'token-'+o.id,name:o.id,autocomplete:'off',spellcheck:false,autocapitalize:'off',dataset:{token:o.id},'aria-describedby':'hint-'+o.id});
  const toggle=el('button',{type:'button',className:'secondary',textContent:'Mostrar'});
  toggle.addEventListener('click',()=>{const show=input.type==='password';input.type=show?'text':'password';toggle.textContent=show?'Ocultar':'Mostrar';});
  return el('div',{className:'field',dataset:{field:o.id}},el('label',{htmlFor:'token-'+o.id},o.label),el('small',{id:'hint-'+o.id},o.url),el('div',{className:'row'},input,toggle));
 }));
}
form.addEventListener('submit',async event=>{
 event.preventDefault();
 const inputs=[...fields.querySelectorAll('input[data-token]')],tokens=Object.fromEntries(inputs.filter(i=>i.value.trim()).map(i=>[i.dataset.token,i.value.trim()]));
 if(!Object.keys(tokens).length)return say('Pega al menos un token.',true);
 submit.disabled=true;say('Validando con Azure DevOps…');
 let r;try{r=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify({tokens}),cache:'no-store'});}
 catch{submit.disabled=false;return say('No hubo conexión. Intenta de nuevo.',true);}
 finally{for(const i of inputs){i.value='';i.type='password';}for(const b of fields.querySelectorAll('button'))b.textContent='Mostrar';}
 submit.disabled=false;
 if(r.status===404)return unavailable();
 const body=await r.json().catch(()=>({}));
 if(!r.ok)return say(body.error?.message||'No se pudo validar. Intenta de nuevo.',true);
 say('');
 results.replaceChildren(...body.results.map(x=>el('li',{className:x.status==='connected'?'ok':'error',dataset:{result:x.id,status:x.status}},el('strong',{},x.label+': '),x.status==='connected'?`Conectada: ${x.projects.length} ${x.projects.length===1?'proyecto':'proyectos'} (${x.projects.join(', ')})`:x.message)));
 if(body.completed){form.hidden=true;document.getElementById('token-done').hidden=false;}
});
load().catch(()=>unavailable());
