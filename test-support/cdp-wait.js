// Espera de pruebas de navegador tolerante a recargas (FTD 2026-12-02-onboarding-v4-prueba-entrega-estable).
// Durante Page.reload/Page.navigate, Runtime.evaluate puede responder que el destino navegó o que el
// contexto se destruyó; eso no es un fallo de la página: se reintenta. Cualquier otro error se propaga.
const NAVIGATION=/Inspected target navigated or closed|Execution context was destroyed|Cannot find context with specified id/;

export const isNavigationError=error=>NAVIGATION.test(String(error?.message??error));

export async function waitFor(ev,expression,{attempts=200,interval=40}={}){
 for(let i=0;i<attempts;i++){
  try{if(await ev(expression))return;}catch(error){if(!isNavigationError(error))throw error;}
  await new Promise(r=>setTimeout(r,interval));
 }
 let page='';try{page=await ev('document.body.innerText');}catch(error){if(!isNavigationError(error))throw error;}
 throw Error('Browser wait: '+expression+'\n'+page);
}
