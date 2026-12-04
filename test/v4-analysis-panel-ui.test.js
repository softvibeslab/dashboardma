import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderAnalysisProgress,analysisChip,renderClientShare,ANALYSIS_POLL_MS} from '../public/onboarding-v4/analysis-panel.js';

// Feature 2026-12-04-v4-reporte-cliente-y-progreso · REQ-02 (AC-01..AC-06) y REQ-03 (AC-10..AC-13).
// Popup de progreso del análisis y panel «Compartir con el cliente». Datos simulados (DS-01, DS-03).
const step=(id,label,status,detail,items=[])=>({id,label,status,detail,items});
const running={status:'running',reason:null,azureId:3675,current:'Hermes analiza ficha.pdf (PDF)',url:null,canRetryReport:false,counter:{done:2,total:12},steps:[
 step('import','Requerimiento importado','completed','#3675'),
 step('vault','Adjuntos en la bóveda','running','1 de 2 en bóveda',[{name:'ficha<script>.pdf',format:'PDF',status:'running'}]),
 step('stages','Análisis de Hermes por etapas','running','2 de 8 etapas',[{id:'s0',label:'Contexto',status:'completed'},{id:'s2',label:'Etapa 3',status:'running'}]),
 step('report','Reporte de descubrimiento','pending','Se publica al terminar el análisis')]};

test('analysis_popup_shows_live_steps_and_current_document',()=>{
 assert.equal(ANALYSIS_POLL_MS,3000,'sondeo cada 3 s (Q-08)');
 const html=renderAnalysisProgress(running);
 assert.match(html,/data-analysis-progress/);
 assert.match(html,/role="status"/);
 assert.match(html,/Hermes analiza ficha\.pdf/);
 for(const label of ['Requerimiento importado','Adjuntos en la bóveda','Análisis de Hermes por etapas','Reporte de descubrimiento'])assert.ok(html.includes(label),label);
 assert.match(html,/1 de 2 en bóveda/);assert.match(html,/2 de 8 etapas/);
 assert.match(html,/2 de 12/);
 assert.doesNotMatch(html,/<script>/,'escapa nombres de archivo');
 assert.match(html,/ficha&lt;script&gt;\.pdf/);
 assert.doesNotMatch(html,/data-action="analysis-open-report"/,'sin link hasta publicar');
});

test('analysis_popup_ends_with_link_retry_or_case_actions',()=>{
 const done=renderAnalysisProgress({...running,status:'done',current:null,url:'/dashboard/enrich/3675/',counter:{done:12,total:12}});
 assert.match(done,/href="\/dashboard\/enrich\/3675\/"/);
 assert.match(done,/Abrir reporte/);assert.match(done,/data-action="analysis-copy-link"/);
 const failed=renderAnalysisProgress({...running,status:'failed',reason:'internal',canRetryReport:true});
 assert.match(failed,/role="alert"/);assert.match(failed,/data-action="analysis-retry-report"/);
 const enrichFailed=renderAnalysisProgress({...running,status:'failed',reason:'enrichment-failed',canRetryReport:false});
 assert.doesNotMatch(enrichFailed,/analysis-retry-report/);assert.match(enrichFailed,/data-action="analysis-go-case"/);
 const paused=renderAnalysisProgress({...running,status:'paused',reason:'daily-cap'});
 assert.match(paused,/tope diario/i);assert.match(paused,/analysis-go-case/);
 assert.match(renderAnalysisProgress({...running,status:'disabled',reason:'auto-enrich-disabled'}),/apagad/i);
 assert.match(renderAnalysisProgress({...running,status:'enriched'}),/Generar/);
});

test('analysis_chip_reopens_popup_from_case_header',()=>{
 assert.equal(analysisChip({status:'none'}),'');
 const chip=analysisChip(running);
 assert.match(chip,/data-action="analysis-progress"/);assert.match(chip,/Análisis: 2 de 12/);
 assert.match(analysisChip({...running,status:'done',counter:{done:12,total:12}}),/Análisis listo/);
 assert.match(analysisChip({...running,status:'failed'}),/Análisis con error/);
});

test('client_share_panel_creates_lists_and_revokes_without_internal_fields',()=>{
 const share=(id,status,extra={})=>({id,azureId:3675,reportId:'d1',createdAt:'2026-12-04T10:00:00.000Z',expiresAt:'2026-12-18T10:00:00.000Z',days:14,revokedAt:null,accessCount:3,lastAccessAt:'2026-12-05T10:00:00.000Z',createdByName:'Persona <b>Sintética</b>',status,...extra});
 assert.equal(renderClientShare({canShare:false,shares:[]},{published:true}),'','sin permiso no se muestra');
 const none=renderClientShare({canShare:true,shares:[]},{published:false});
 assert.match(none,/Primero genera y publica/);assert.doesNotMatch(none,/data-form="discovery-share"/);
 const html=renderClientShare({canShare:true,shares:[share('11111111-1111-4111-8111-111111111111','active'),share('22222222-2222-4222-8222-222222222222','revoked',{revokedAt:'2026-12-06T10:00:00.000Z'})]},{published:true,origin:'https://example.test',created:{url:'/dashboard/onboarding-v4/compartido/'+'a'.repeat(43)}});
 assert.match(html,/Compartir con el cliente/);
 assert.match(html,/data-form="discovery-share"/);
 assert.match(html,/name="days"[^>]*min="1"[^>]*max="90"[^>]*value="14"/);
 assert.match(html,/https:\/\/example\.test\/dashboard\/onboarding-v4\/compartido\/a{43}/,'link completo visible una sola vez');
 assert.match(html,/data-action="discovery-share-copy"/);
 assert.match(html,/Solo se muestra ahora/);
 assert.match(html,/Activo/);assert.match(html,/Revocado/);
 assert.match(html,/3 accesos/);
 assert.match(html,/data-action="discovery-share-revoke" data-id="11111111-1111-4111-8111-111111111111"/);
 assert.doesNotMatch(html,/data-action="discovery-share-revoke" data-id="22222222/,'no revoca lo ya revocado');
 assert.doesNotMatch(html,/<b>/,'escapa nombres');
 // Sin link recién creado, la lista no muestra tokens.
 assert.doesNotMatch(renderClientShare({canShare:true,shares:[share('11111111-1111-4111-8111-111111111111','active')]},{published:true}),/compartido\//);
});

test('app_wires_popup_on_import_and_share_panel',async()=>{
 const app=await readFile(new URL('../public/onboarding-v4/app.js',import.meta.url),'utf8');
 assert.match(app,/from '\.\/analysis-panel\.js'/);
 assert.match(app,/analysis-progress`/,'consulta /analysis-progress');
 assert.match(app,/import-ticket[\s\S]{0,600}openAnalysisProgress/,'abre el popup al importar');
 assert.match(app,/discovery-shares/);
 const server=await readFile(new URL('../src/onboarding-v4/server.js',import.meta.url),'utf8');
 assert.match(server,/'\/analysis-panel\.js':'analysis-panel\.js'/,'el servidor sirve el módulo');
});
