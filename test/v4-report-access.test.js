import test from 'node:test';
import assert from 'node:assert/strict';
import {ReportAccess} from '../src/onboarding-v4/report-access.js';
import {reportAccessServer} from '../test-support/v4-report-access-fixture.js';

// Feature 2026-12-04-v4-accesos-reportes · T01 (ESC-01..03; AC-01..05, AC-10). Ruta real, sesiones firmadas.
const TITLE_ONE=/Exhibición de productos/,TITLE_TWO=/Rutas de reparto/;

test('organization-wide default: org accounts read, guests and other tenants do not, no session goes to login',async t=>{
 const f=await reportAccessServer(t);
 const url=f.origin+'/dashboard/enrich/3675/';
 const anonymous=await f.as(null,url);assert.equal(anonymous.status,302);assert.match(anonymous.headers.get('location'),/\/dashboard\/auth\/login/);
 const org=await f.as('org-sin-v4',url);assert.equal(org.status,200);assert.match(await org.text(),TITLE_ONE);
 for(const who of ['invitado','otro-tenant']){const r=await f.as(who,url);assert.equal(r.status,403,who);const body=await r.text();assert.doesNotMatch(body,TITLE_ONE);assert.match(body,/No tienes acceso a este reporte/);}
 const v4=await f.as('editor-v4',url);assert.equal(v4.status,200,'any V4 identity reads org reports');
});

test('restricted report: listed person, admins and coordinators read; everyone else gets 403 on alias and version URLs',async t=>{
 const f=await reportAccessServer(t);
 await new ReportAccess({dataDir:f.dataDir,users:[{id:'autorizada',name:'x',roles:['editor']}]}).update(f.r2.id,{mode:'restricted',actorIds:['autorizada'],expectedRevision:0},{id:'admin',name:'Administración sintética',admin:true,roles:['editor']});
 const urls=[f.origin+'/dashboard/enrich/3676/',f.origin+`/dashboard/enrich/cases/${f.r2.id}/`,f.origin+`/dashboard/enrich/cases/${f.r2.id}/versions/${f.reports.two.id}/`];
 for(const url of urls){
  for(const who of ['autorizada','coord','admin']){const r=await f.as(who,url);assert.equal(r.status,200,who+' '+url);assert.match(await r.text(),TITLE_TWO);}
  for(const who of ['org-sin-v4','editor-v4','ba']){const r=await f.as(who,url);assert.equal(r.status,403,who+' '+url);assert.doesNotMatch(await r.text(),TITLE_TWO);}
 }
 // El otro reporte sigue abierto a la organización.
 assert.equal((await f.as('org-sin-v4',f.origin+'/dashboard/enrich/3675/')).status,200);
});

test('without tenant or domains configured nobody qualifies as organization (safe default)',async t=>{
 const f=await reportAccessServer(t,{orgTenantId:'',orgDomains:[]});
 assert.equal((await f.as('org-sin-v4',f.origin+'/dashboard/enrich/3675/')).status,403);
 assert.equal((await f.as('editor-v4',f.origin+'/dashboard/enrich/3675/')).status,200);
});

// TRUST 5 hallazgo 3 (T06): un modo desconocido en el archivo nunca abre el reporte.
test('unknown policy modes deny instead of opening to the organization',async t=>{
 const f=await reportAccessServer(t);
 const {mkdir,writeFile}=await import('node:fs/promises');const path=await import('node:path');
 await mkdir(path.join(f.dataDir,'report-access'),{recursive:true});
 await writeFile(path.join(f.dataDir,'report-access','policies.json'),JSON.stringify({schema:'onboarding.v4.report-access.v1',policies:{[f.r1.id]:{mode:'RESTRICTED',actorIds:[],revision:1,updatedAt:null,updatedBy:null}},history:[]}));
 assert.equal((await f.as('org-sin-v4',f.origin+'/dashboard/enrich/3675/')).status,403);
 assert.equal((await f.as('editor-v4',f.origin+'/dashboard/enrich/3675/')).status,403);
 assert.equal((await f.as('coord',f.origin+'/dashboard/enrich/3675/')).status,200,'gestores siguen viendo para poder corregir');
});
