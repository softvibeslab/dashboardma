#!/usr/bin/env python3
"""Fork de work/features/2026-12-01-sfa-rutas-2026/dashboard/template.html hacia la
plantilla del reporte de descubrimiento de Onboarding V4. Ediciones quirúrgicas con
aserciones: cualquier desfase con la plantilla origen truena aquí, no en producción."""
import re, sys

SRC = '/Users/rogergv/Documents/SoftvibesLab/dashboardma/work/features/2026-12-01-sfa-rutas-2026/dashboard/template.html'
OUT = '/Users/rogergv/Documents/SoftvibesLab/dashboardma/.runtime/v4-discovery-release/src/onboarding-v4/discovery-report-template.html'
LOGO = open('/tmp/sfa-template/logo-datauri.txt').read().strip()

tpl = open(SRC).read()

def sub(old, new, count=1):
    global tpl
    assert tpl.count(old) == count, 'NO MATCH (%d): %s' % (tpl.count(old), old[:90])
    tpl = tpl.replace(old, new, count)

# --- cabecera / hero ---
m = re.search(r'<title>(.*?)</title>', tpl)
sub(m.group(0), '<title>__TITLE__</title>')
sub('__BRAND_LOGO__', LOGO)
sub('      <a class="btn btn-primary" href="sfa-rutas-2026-reporte.pdf" download>⤓ Descargar PDF</a>\n', '')
sub("const S = DATA.story;", "const S = DATA.story;\nconst TX = DATA.texts || {};")
sub("document.getElementById('hdrId').textContent = S.id + ' · Carril Contrato CP0–CP5';",
    "document.getElementById('hdrId').textContent = S.id + (S.lane ? ' · ' + S.lane : '');")

# --- tabs ---
sub("['tareas', 'Tareas (Fase 6)', leaves.length],", "['tareas', TX.tabTareas || 'Tareas (Fase 6)', leaves.length],")

# --- resumen: fase6 card, CP futuros, route, todo, verify, nextCard ---
sub("el('div', { class: 'k', text: 'Fase 6 · ' + f6.status }),",
    "el('div', { class: 'k', text: (TX.fase6Name || 'Fase 6') + ' · ' + f6.status }),")
sub("el('div', { class: 'n', text: 'Tareas, asignación y horas' }),",
    "el('div', { class: 'n', text: TX.fase6Sub || 'Tareas, asignación y horas' }),")
sub("  for (const [k, n] of [['CP4', 'Implementación y validación'], ['CP5', 'Cierre']]) {",
    "  for (const [k, n] of (DATA.showFutureCps === false ? [] : [['CP4', 'Implementación y validación'], ['CP5', 'Cierre']])) {")
sub("el('h2', { text: 'Ruta del ciclo CP0 → CP5' }),", "el('h2', { text: TX.routeTitle || 'Ruta del ciclo CP0 → CP5' }),")
sub("text: 'Los documentos están hasta CP3 en borrador; los gates se detienen en las aprobaciones humanas.' }), steps));",
    "text: TX.routeNote || 'Los gates se detienen en las aprobaciones humanas.' }), steps));")

# todo: lista dirigida por datos (DATA.todo = [{strong, text}])
old_todo = """  const todo = el('ol', { class: 'todo' });
  if (blockOpen.length) todo.append(el('li', null, el('strong', { text: 'Responder las preguntas bloqueantes: ' }),
    blockOpen.map(q => q.ID + ' (' + q['Categoria'] + ')').join(', ') + '.'));
  todo.append(el('li', null, el('strong', { text: 'Nombrar al PO accountable ' }), 'y registrarlo en CP0–CP3.'));
  todo.append(el('li', null, el('strong', { text: 'Revisión con el PO: ' }),
    'aceptar o descartar ' + (S.ac.length - acAccepted) + ' criterios y ' + (S.esc.length - escAccepted) + ' escenarios propuestos por IA, y validar ' + S.ds.length + ' juegos de datos simulados.'));
  if (!/aprob|no aplica/i.test(S.design)) todo.append(el('li', null, el('strong', { text: 'Diseño UI: ' }), 'estado "' + S.design + '"; aprobar la ruta de diseño por fases (Q-15).'));
  todo.append(el('li', null, el('strong', { text: 'Historia LISTA ' }), '(aprobación citable + verify-story en verde) y aprobación humana de CP1 y CP2.'));
  todo.append(el('li', null, el('strong', { text: 'Perfil del producto SFA ' }), 'con capas android, backend, frontend, data e infra.'));
  todo.append(el('li', null, el('strong', { text: 'Fase 6: ' }), 'nombrar personas por área, validar las ' + leaves.filter(w => w.phase === 'F0').length + ' subtareas de F0 y registrar horas.'));"""
new_todo = """  const todo = el('ol', { class: 'todo' });
  if (blockOpen.length) todo.append(el('li', null, el('strong', { text: 'Responder las preguntas bloqueantes: ' }),
    blockOpen.map(q => q.ID + ' (' + q['Categoria'] + ')').join(', ') + '.'));
  for (const t of DATA.todo || []) todo.append(el('li', null, t.strong ? el('strong', { text: t.strong + ' ' }) : null, t.text || ''));"""
sub(old_todo, new_todo)

sub("text: 'Todos los pendientes son decisiones del PO; el expediente no tiene huecos estructurales.' }));",
    "text: TX.verifyNote || 'Todos los pendientes son decisiones del PO.' }));")

old_next = """  const nextCard = !DATA.links ? null : (el('div', { class: 'card' }, el('h2', { text: 'Cuando el análisis esté aprobado: pasar a Azure y a V4' }),
    el('ol', { class: 'todo' },
      el('li', null, el('a', { href: DATA.links.azureCreate, target: '_blank', rel: 'noopener', text: 'Crear en Azure DevOps' }),
        ' (' + DATA.links.azureType + ' en ' + DATA.links.azureProject + ', con título y descripción precargados; no se crea nada hasta pulsar Guardar).'),
      el('li', null, 'Anotar el ID que asigna Azure.'),
      el('li', null, 'En ', el('a', { href: DATA.links.v4, target: '_blank', rel: 'noopener', text: 'Onboarding V4' }), ' → «Mi siguiente paso» → «Traer de Azure», pegar el ID y enriquecer.'))));"""
new_next = """  const nextCard = !DATA.next ? null : (el('div', { class: 'card' }, el('h2', { text: DATA.next.title }),
    el('ol', { class: 'todo' }, DATA.next.items.map(it => el('li', null,
      it.href ? el('a', { href: it.href, target: '_blank', rel: 'noopener', text: it.text }) : el('strong', { text: it.text || '' }),
      it.tail ? ' ' + it.tail : '')))));"""
sub(old_next, new_next)

# --- bloqueantes ---
sub("'Mientras sigan abiertas, los contratos de CP3 no se pueden cerrar y la cotización lleva más contingencia.'));",
    "TX.blockNote || 'Mientras sigan abiertas, el alcance y la cotización llevan más contingencia.'));")

# --- tareas ---
sub("text: 'El peso del trabajo está en Android y Backend durante F1 (preventa). Haz clic en una celda para ver sus subtareas.' }),",
    "text: TX.heatNote || 'Haz clic en una celda para ver sus subtareas.' }),")

# --- calidad ---
sub("tile('Escenarios aceptados', escAccepted, S.esc.length, 'Incluye UAT de día completo (ESC-17)'),",
    "tile('Escenarios aceptados', escAccepted, S.esc.length, TX.escNote || 'Propuestos por IA; los acepta el PO'),")
sub("tile('Pares TDD definidos', DATA.tdd.filter(t => /-test$/.test(t.ID)).length, null, 'F0/F1; F2–F4 se generan en su fase')));",
    "tile('Pares TDD definidos', DATA.tdd.filter(t => /-test$/.test(t.ID)).length, null, TX.tddNote || 'RED → GREEN por comportamiento')));")

# --- fases ---
sub("    'Entrega por fases con piloto por ruta. Cada fase refina sus historias y su CP3 antes de implementar; F0 y F1 ya tienen pares TDD.'));",
    "    TX.phasesNote || 'Fases propuestas; cada fase refina sus historias antes de implementar.'));")

# --- documento ---
sub("el('div', { class: 'doc-head', 'data-doc-header': '', text: 'El Distribuidor - ' + S.title }),",
    "el('div', { class: 'doc-head', 'data-doc-header': '', text: (D.header || S.title) }),")
old_pdfa = """    el('a', { class: 'btn btn-ghost', href: D.pdf, download: '', 'data-doc-pdf': '', text: '⤓ Descargar PDF del documento' }),
    el('span', { class: 'sub small', text: 'Formato: plantilla marca blanca de documento de requerimientos v1.1. Se regenera desde el expediente con build.py.' })));"""
new_pdfa = """    D.pdf ? el('a', { class: 'btn btn-ghost', href: D.pdf, download: '', 'data-doc-pdf': '', text: '⤓ Descargar PDF del documento' }) : null,
    el('span', { class: 'sub small', text: TX.docNote || 'Formato: plantilla marca blanca de documento de requerimientos v1.1.' })));"""
sub(old_pdfa, new_pdfa)
sub("text: 'Flujo horizontal del proceso principal (preventa → entrega → liquidación), según la sección 7 del expediente.' }),",
    "text: TX.flowNote || 'Flujo horizontal del proceso principal.' }),")
sub("el('p', null, 'Estado del diseño: ' + S.design + '. Todavía no hay URLs de maquetas; la ruta de diseño por fases está pendiente de aprobación del PO (Q-15).'),",
    "el('p', null, S.designNote || ('Estado del diseño: ' + S.design + '.')),")

# --- footer ---
old_foot = """document.getElementById('foot').append(
  el('div', { class: 'by', text: 'MobilityApps · Reporte de descubrimiento · iamobilityappsinc.com' }),
  el('div', { text: 'Generado ' + DATA.generated + ' desde los artefactos del Ecosistema 360. El cliente aparece anonimizado como "el Distribuidor".' }),
  el('div', null, 'Fuentes: ', el('code', { text: 'work/stories/2026-12-01-sfa-rutas-2026.md' }), ', ',
    el('code', { text: 'work/features/2026-12-01-sfa-rutas-2026/cp0…cp3*.md' }), '. Regenerar: ',
    el('code', { text: 'python3 -I work/features/2026-12-01-sfa-rutas-2026/dashboard/build.py' })));"""
new_foot = """document.getElementById('foot').append(
  el('div', { class: 'by', text: 'MobilityApps · Reporte de descubrimiento · iamobilityappsinc.com' }),
  el('div', { text: 'Generado ' + DATA.generated + (TX.genNote ? ' · ' + TX.genNote : '') }),
  el('div', null, 'Fuentes: ', (DATA.sources || []).flatMap((s, i) => [i ? ', ' : '', el('code', { text: s })]),
    TX.regenNote ? '. ' + TX.regenNote : ''));"""
sub(old_foot, new_foot)

open(OUT, 'w').write(tpl)
print('OK', OUT, len(tpl), 'bytes')
