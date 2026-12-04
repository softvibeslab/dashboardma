// Popup de progreso del análisis y panel «Compartir con el cliente»
// (feature 2026-12-04-v4-reporte-cliente-y-progreso, REQ-02 y REQ-03, ADR-013).
// Solo arma HTML a partir de lo que devuelve el servidor; no inventa avance.
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export const ANALYSIS_POLL_MS=3000;
const ICON={completed:'✓',running:'…',pending:'·',skipped:'↷',failed:'✗',cancelled:'×'};
const STATUS_TEXT={completed:'Listo',running:'En curso',pending:'Pendiente',skipped:'Omitido',failed:'Falló',cancelled:'Cancelado'};
const REASONS={'daily-cap':'Se alcanzó el tope diario de análisis automáticos. Puedes continuarlo desde el caso.','per-import-cap':'Se alcanzó el tope de análisis para esta importación. Puedes continuarlo desde el caso.','auto-enrich-disabled':'El análisis automático está apagado en la configuración. Puedes enriquecer el caso a mano.'};

function items(step){
 if(!step.items?.length)return '';
 return `<ul class="analysis-items">${step.items.map(i=>`<li data-status="${e(i.status)}">${ICON[i.status]||'·'} ${e(i.name||i.label)}${i.format?` <small>(${e(i.format)})</small>`:''} <small>${e(STATUS_TEXT[i.status]||i.status)}</small></li>`).join('')}</ul>`;
}

/** Cuerpo del popup de progreso. */
export function renderAnalysisProgress(p){
 if(!p||p.status==='none')return '<p class="hint">Este caso no tiene un requerimiento importado de Azure.</p>';
 const {done=0,total=0}=p.counter||{};
 const head=p.status==='running'||p.status==='waiting'
  ?`<p role="status" data-analysis-current>${e(p.current||'Preparando el análisis…')}</p>`
  :p.status==='done'?'<p role="status">El análisis terminó y el reporte quedó publicado.</p>'
  :p.status==='failed'?`<p class="callout error" role="alert">El análisis se detuvo (${e(p.reason||'error')}).${p.canRetryReport?' Puedes reintentar el reporte.':' Revisa el caso para reanudarlo.'}</p>`
  :p.status==='paused'?`<p class="callout" role="status">${e(REASONS[p.reason]||'El análisis está en pausa.')}</p>`
  :p.status==='disabled'?`<p class="callout" role="status">${e(REASONS['auto-enrich-disabled'])}</p>`
  :p.status==='enriched'?'<p role="status">El análisis de Hermes terminó. Generar el reporte de descubrimiento es el siguiente paso.</p>'
  :'';
 const steps=`<ol class="analysis-steps">${(p.steps||[]).map(s=>`<li data-step="${e(s.id)}" data-status="${e(s.status)}"><strong>${ICON[s.status]||'·'} ${e(s.label)}</strong> <small>${e(s.detail||'')}</small>${items(s)}</li>`).join('')}</ol>`;
 const progress=total?`<p class="hint">Avance: ${e(done)} de ${e(total)} pasos <progress max="${e(total)}" value="${e(done)}"></progress></p>`:'';
 const actions=[];
 if(p.status==='done'&&p.url)actions.push(`<a class="button primary" href="${e(p.url)}" target="_blank" rel="noopener" data-analysis-open>Abrir reporte ↗</a>`,`<button type="button" class="button" data-action="analysis-copy-link" data-url="${e(p.url)}">Copiar link</button>`);
 if(p.status==='failed'&&p.canRetryReport)actions.push('<button type="button" class="button primary" data-action="analysis-retry-report">Reintentar el reporte</button>');
 if((p.status==='failed'&&!p.canRetryReport)||p.status==='paused'||p.status==='disabled')actions.push('<button type="button" class="button" data-action="analysis-go-case">Ir al caso</button>');
 if(p.status==='enriched')actions.push('<button type="button" class="button primary" data-action="analysis-retry-report">Generar el reporte</button>');
 return `<div data-analysis-progress data-status="${e(p.status)}">${head}${progress}${steps}${actions.length?`<div class="button-row">${actions.join('')}</div>`:''}</div>`;
}

/** Indicador en el encabezado del caso; reabre el popup. */
export function analysisChip(p){
 if(!p||p.status==='none')return '';
 const {done=0,total=0}=p.counter||{};
 const label=p.status==='done'?'Análisis listo':p.status==='failed'?'Análisis con error':p.status==='paused'?'Análisis en pausa':p.status==='disabled'?'Análisis automático apagado':`Análisis: ${done} de ${total}`;
 return `<button type="button" class="badge analysis-chip" data-status="${e(p.status)}" data-action="analysis-progress" aria-label="Ver el progreso del análisis">${e(label)}</button>`;
}

const SHARE_STATUS={active:'Activo',expired:'Vencido',revoked:'Revocado'};
const day=value=>value&&!Number.isNaN(Date.parse(value))?new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value)):'—';

/** Panel «Compartir con el cliente» (solo para la lista privada de quienes comparten). */
export function renderClientShare(data,{published=false,origin='',created=null,busy=false}={}){
 if(!data?.canShare)return '';
 const intro='<p class="hint">Crea un link externo de solo lectura con una copia congelada del reporte: sin personas, horas, preguntas internas ni tablero. Caduca solo y lo puedes revocar.</p>';
 if(!published)return `<section class="panel" data-client-share><h3>Compartir con el cliente</h3>${intro}<p class="hint">Primero genera y publica el reporte de descubrimiento.</p></section>`;
 const fresh=created?.url?`<div class="callout" role="status" data-share-created><p><strong>Link creado.</strong> Solo se muestra ahora; cópialo y envíalo por un canal seguro.</p><p><code>${e(origin+created.url)}</code></p><button type="button" class="button small" data-action="discovery-share-copy" data-url="${e(origin+created.url)}">Copiar link</button></div>`:'';
 const form=`<form data-form="discovery-share" class="button-row"><label>Vigencia (días) <input name="days" type="number" min="1" max="90" value="14" required></label><button class="button primary"${busy?' disabled':''}>Crear link para el cliente</button></form>`;
 const rows=(data.shares||[]).map(s=>`<li data-share="${e(s.id)}" data-status="${e(s.status)}"><strong>${e(SHARE_STATUS[s.status]||s.status)}</strong> · vence ${e(day(s.expiresAt))} · ${e(s.accessCount||0)} accesos · creó ${e(s.createdByName)}${s.status==='active'?` <button type="button" class="button small" data-action="discovery-share-revoke" data-id="${e(s.id)}">Revocar</button>`:''}</li>`).join('');
 return `<section class="panel" data-client-share><h3>Compartir con el cliente</h3>${intro}${fresh}${form}${rows?`<ul class="share-list">${rows}</ul>`:'<p class="hint">Aún no hay links para este reporte.</p>'}</section>`;
}
