import {fail} from './model.js';

/** Authentication/origin/body limits are enforced by the existing V4 server. */
export async function handleEcosystemRoutes({req,res,url,id,tail,actor,service,send,parseBody,projectView}){
 if(!tail.startsWith('/ecosystem'))return false;
 if(url.search)fail(400,'query','El expediente del ecosistema no admite parámetros adicionales.');
 let match;
 if(tail==='/ecosystem'&&req.method==='GET'){
  await service.ready;const state=await service.state(id);const result=projectView?await projectView(state,actor):await service.project(state,actor);send(res,200,result);return true;
 }
 if(tail==='/ecosystem/enrich'&&req.method==='POST'){const result=await service.start(id,actor,await parseBody(req));send(res,result.replay?200:202,result);return true;}
 if((match=tail.match(/^\/ecosystem\/jobs\/([a-f0-9-]+)\/resume$/))&&req.method==='POST'){const result=await service.resume(id,actor,match[1],await parseBody(req));send(res,result.replay?200:202,result);return true;}
 if((match=tail.match(/^\/ecosystem\/jobs\/([a-f0-9-]+)\/apply$/))&&req.method==='POST'){send(res,200,await service.apply(id,actor,match[1],await parseBody(req)));return true;}
 if((match=tail.match(/^\/ecosystem\/jobs\/([a-f0-9-]+)\/artifact$/))&&req.method==='GET'){send(res,200,await service.getArtifact(id,actor,match[1]));return true;}
 return false;
}
