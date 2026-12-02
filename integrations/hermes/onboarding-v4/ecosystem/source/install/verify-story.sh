#!/usr/bin/env bash
set -uo pipefail

# Gate "Listo para desarrollo" de una historia enriquecida (templates/story-enrichment-template.md).
# Sin dependencias (bash + awk). Equivalente Windows: install/verify-story.ps1
#
# Uso: ./install/verify-story.sh <historia.md>
#
# La historia esta LISTA solo si:
#   - Readiness: LISTA y sin placeholders <...> sin llenar;
#   - Estado del diseno: Aprobado o No aplica;
#   - al menos un criterio de aceptacion y todos Aceptado o Descartado por el PO;
#   - al menos un escenario y todos Aceptado o Descartado; cada escenario aceptado cubre
#     criterios existentes y usa sets de datos existentes;
#   - cada criterio aceptado esta cubierto por un escenario aceptado;
#   - cada set de datos usado por un escenario aceptado fue validado por el PO (Si);
#   - ningun punto abierto que bloquea sigue Abierta;
#   - Decision del PO: Aprobada, con aprobador, fecha (yyyy-mm-dd) y evidencia citada.
# Salida: 0 = LISTA; 1 = NO LISTA (cada hueco en una linea FALTA:); 2 = uso invalido.

FILE="${1:-}"
if [ -z "$FILE" ] || [ ! -f "$FILE" ]; then
  echo "Uso: verify-story.sh <historia.md>" >&2
  exit 2
fi

tr -d '\r' < "$FILE" | awk -v file="$FILE" '
function trim(s) { gsub(/^[ \t]+|[ \t]+$/, "", s); return s }
function low(s) { return tolower(trim(s)) }
function field(s) { sub(/^\*\*[^*]*\*\*/, "", s); s = trim(s); gsub(/`/, "", s); return trim(s) }
function yes(s) { s = low(s); return s == "si" || s == "sí" }
function falta(m) { print "FALTA: " m; nf++ }
function refs(s, prefix, out,   n, t) {
  n = 0
  while (match(s, prefix "-[0-9]+")) {
    out[++n] = substr(s, RSTART, RLENGTH)
    s = substr(s, RSTART + RLENGTH)
  }
  return n
}
BEGIN { nf = 0; ph = 0; sec = ""; infence = 0 }
/^```/ { infence = !infence; next }
infence { next }
/^## / {
  h = tolower($0)
  sec = ""
  if (h ~ /criterios de aceptacion/) sec = "ac"
  else if (h ~ /escenarios de prueba/) sec = "esc"
  else if (h ~ /datos de prueba/) sec = "ds"
  else if (h ~ /puntos abiertos/) sec = "q"
  next
}
/^### / { if (sec == "ds") sec = "ds-detail"; next }
{
  line = $0
  if (line ~ /^\*\*Readiness:\*\*/) readiness = low(field(line))
  if (line ~ /^\*\*Estado del diseno:\*\*/) design = low(field(line))
  if (line ~ /^\*\*Decision del PO:\*\*/) decision = low(field(line))
  if (line ~ /^\*\*Aprobado por/) approver = field(line)
  if (line ~ /^\*\*Fecha de aprobacion:\*\*/) approved_on = field(line)
  if (line ~ /^\*\*Evidencia de aprobacion/) evidence = field(line)

  tmp = line
  while (match(tmp, /<[A-Za-z][A-Za-z0-9 _.\/|-]*>/)) {
    ph++
    if (ph <= 5) phs = phs " " substr(tmp, RSTART, RLENGTH)
    tmp = substr(tmp, RSTART + RLENGTH)
  }

  if (line !~ /^\|[ \t]*(Q|AC|ESC|DS)-[0-9]+[ \t]*\|/) next
  n = split(line, c, "|")
  id = trim(c[2])
  if (sec == "ac" && id ~ /^AC-/) {
    ac[id] = low(c[6]); ac_order[++n_ac] = id
  } else if (sec == "esc" && id ~ /^ESC-/) {
    esc_state[id] = low(c[11]); esc_ac[id] = c[3]; esc_ds[id] = c[8]; esc_order[++n_esc] = id
  } else if (sec == "ds" && id ~ /^DS-/) {
    ds_valid[id] = c[7]; n_ds++
  } else if (sec == "q" && id ~ /^Q-/) {
    if (yes(c[8]) && low(c[n - 1]) == "abierta") falta("punto abierto bloqueante sin resolver: " id " (" trim(c[5]) ")")
  }
}
END {
  if (readiness != "lista") falta("Readiness es \"" readiness "\"; debe ser LISTA (solo tras la aprobacion del PO)")
  if (ph > 0) falta(ph " placeholder(s) sin llenar:" phs (ph > 5 ? " ..." : ""))
  if (design != "aprobado" && design != "no aplica") falta("Estado del diseno es \"" design "\"; debe ser Aprobado o No aplica")

  accepted_ac = 0
  if (n_ac == 0) falta("no hay criterios de aceptacion (AC-xx) en la seccion de criterios")
  for (i = 1; i <= n_ac; i++) {
    id = ac_order[i]
    if (ac[id] == "aceptado") accepted_ac++
    else if (ac[id] != "descartado") falta("criterio " id " con Estado PO \"" ac[id] "\" (debe ser Aceptado o Descartado)")
  }
  if (n_ac > 0 && accepted_ac == 0) falta("ningun criterio de aceptacion fue Aceptado por el PO")

  if (n_esc == 0) falta("no hay escenarios de prueba (ESC-xx)")
  for (i = 1; i <= n_esc; i++) {
    id = esc_order[i]
    st = esc_state[id]
    if (st == "descartado") continue
    if (st != "aceptado") { falta("escenario " id " con Estado PO \"" st "\" (debe ser Aceptado o Descartado)"); continue }
    k = refs(esc_ac[id], "AC", r)
    if (k == 0) falta("escenario " id " no cubre ningun criterio AC-xx")
    for (j = 1; j <= k; j++) {
      if (!(r[j] in ac)) falta("escenario " id " cita " r[j] ", que no existe")
      else covered[r[j]] = 1
    }
    k = refs(esc_ds[id], "DS", d)
    if (k == 0) falta("escenario " id " no tiene set de datos DS-xx")
    for (j = 1; j <= k; j++) {
      if (!(d[j] in ds_valid)) falta("escenario " id " usa " d[j] ", que no existe en Datos de prueba")
      else used[d[j]] = 1
    }
  }
  for (i = 1; i <= n_ac; i++) {
    id = ac_order[i]
    if (ac[id] == "aceptado" && !(id in covered)) falta("criterio " id " sin escenario de prueba aceptado (HUECO de cobertura)")
  }
  if (n_ds == 0) falta("no hay sets de datos de prueba (DS-xx)")
  for (id in used) if (!yes(ds_valid[id])) falta("datos " id " sin validar por el PO (Validado PO: \"" trim(ds_valid[id]) "\")")

  if (decision != "aprobada") falta("Decision del PO es \"" decision "\"; debe ser Aprobada")
  if (approver == "" || approver == "-") falta("falta quien aprobo (nombre y rol)")
  if (approved_on !~ /^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]$/) falta("fecha de aprobacion invalida: \"" approved_on "\" (yyyy-mm-dd)")
  if (evidence == "" || evidence == "-") falta("falta la evidencia de aprobacion (cita textual y canal)")

  print "No verificable por maquina: que los criterios sean correctos, que los datos simulados sean realistas y que la cita de aprobacion sea autentica."
  if (nf > 0) { print "RESULTADO: historia NO LISTA para desarrollo (" nf " pendiente(s)): " file; exit 1 }
  print "RESULTADO: historia LISTA para desarrollo: " file
}
'
