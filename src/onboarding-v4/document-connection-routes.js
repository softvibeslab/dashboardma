import {fail} from './model.js';
/** Invoke only after V4 session authentication and the existing POST Origin gate. */
export async function handleDocumentConnectionRoutes({req,res,url,route,actor,service,send,parseBody}){
 const base='/api/document-connections/microsoft',imports=route.match(/^\/api\/cases\/([a-f0-9-]{36})\/context\/microsoft-imports$/i);
 if(!service||!route.startsWith(base)&&!imports)return false;
 if(route===base+'/callback'&&req.method==='GET'){
  const query={};for(const key of url.searchParams.keys()){if(url.searchParams.getAll(key).length!==1)fail(400,'document-input','Retorno Microsoft inválido.');query[key]=url.searchParams.get(key);}
  const result=await service.callback(actor,query);res.writeHead(303,{location:result.redirectUrl,'cache-control':'no-store','referrer-policy':'no-referrer'});res.end();return true;
 }
 if(url.search)fail(400,'document-input','No se admiten parámetros adicionales.');
 if(route===base&&req.method==='GET'){send(res,200,await service.project(actor));return true;}
 if(req.method!=='POST')return false;
 if(route===base+'/start'){send(res,200,await service.start(actor,await parseBody(req)));return true;}
 if(route===base+'/disconnect'){send(res,200,await service.disconnect(actor,await parseBody(req)));return true;}
 if(imports){send(res,202,await service.importDocument(imports[1],actor,await parseBody(req)));return true;}return false;
}
