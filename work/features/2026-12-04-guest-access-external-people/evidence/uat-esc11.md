# UAT ESC-11 — Recorrido coordinador → invitada → confirmación interna

**Feature:** `guest-access-external-people`
**Escenario:** ESC-11 del expediente de historia (recorrido completo de extremo a extremo)
**Ejecutado por:** agente (Claude), a petición del PO ("haz tú la UAT y toma screenshots y documenta toda la prueba y los resultados", chat 2026-12-04)
**Fecha:** 2026-12-04
**Resultado global:** **16/16 pasos PASA** · 15 capturas en `screenshots/` · 0 excepciones JS en todo el recorrido

> Este UAT ejecutado por el agente deja evidencia observable del recorrido, pero **no sustituye
> la aprobación citable del PO** (regla de historia lista §4). Queda pendiente su visto bueno
> sobre estos resultados y sobre la decisión D-07 (link con el token en el fragmento
> `…/onboarding-v4/guest#<token>`), visible en la captura 07.

## Entorno y reproducibilidad

- Navegador real: Google Chrome headless (`--headless=new`) controlado por CDP; viewport
  1366×960 (y 390×844 para la vista móvil).
- Entorno 100 % sintético y desechable (tmpdir): servidor People + servidor V4 multiplexados
  por path como en despliegue; datos ficticios (persona Azure "Ana Torres", áreas QA/Backend,
  caso "Buscador de la demo" con una pregunta del área QA y una de Backend). Sin datos reales.
- El workspace interno de preguntas requiere un perfil Hermes; el runner inyecta un **stub de
  perfil** (`available()` verdadero, `generate()` no disponible) solo para habilitar la vista
  interna. En producción ese papel lo cumple Hermes real; el stub no altera el flujo del
  borrador de invitado.
- Reproducir: `node work/features/2026-12-04-guest-access-external-people/evidence/uat-run.mjs`
  (el runner imprime PASS/FAIL por paso y regenera las capturas).

## Pasos, esperado y observado

| # | Paso (rol) | Esperado | Observado | Captura | Resultado |
|---|---|---|---|---|---|
| 01 | Coordinador abre Equipo → Personas | Sección "Personas externas" visible con alta habilitada; directorio Azure listado | "Ana Torres" (Azure) listada; botón "+ Persona externa" activo | `01-equipo-personas.png` | PASA |
| 02 | Alta de persona externa | Diálogo pide nombre, correo y organización | Diálogo con "Elena Externa / elena@cliente.invalid / Cliente SA" | `02-alta-externa-dialogo.png` | PASA |
| 03 | Guardar la externa (AC-01) | Aparece en la lista con estado "Sin link"; el People store de Azure no se toca | Externa listada; `people` de Azure byte a byte intacto en el archivo | `03-externa-creada.png` | PASA |
| 04 | Correo duplicado (AC-02) | Rechazo con mensaje visible, sin cerrar el diálogo | Error "Ya existe una persona con ese correo…" dentro del diálogo | `04-duplicado-rechazado.png` | PASA |
| 05 | Asignar áreas | Diálogo de áreas con QA seleccionable | QA marcada en el diálogo | `05-areas-dialogo.png` | PASA |
| 06 | Guardar áreas → proyección (AC-03/AC-09) | `team-directory.json` pasa a schema v2 con membership `guest:{id}` y las memberships Azure intactas | Verificado en el archivo publicado: schema `onboarding.v4.team-directory.v2`, membership guest presente, membership del actor Azure intacta | `06-areas-guardadas.png` | PASA |
| 07 | Generar link (AC-04, D-07) | El link se muestra UNA sola vez con vigencia; el token en claro no persiste en ningún archivo | Diálogo "se muestra una sola vez"; URL `…/onboarding-v4/guest#<token>`; vigencia "7 días · vence 11-dic-2026"; token ausente de `people.json` y `guest-access.json` (solo hash) | `07-link-generado.png` | PASA |
| 08 | Cerrar diálogo | La fila muestra "Link vigente · vence …" con Renovar/Revocar | Estado y botones visibles | `08-link-vigente.png` | PASA |
| 09 | La invitada abre el link sin sesión Azure (AC-05) | Ve su identidad y SOLO su pregunta; el token desaparece de la URL tras el canje | "Invitado · Elena Externa · acceso vence 11 dic 2026"; solo "¿Qué filtros requiere el buscador?" (la pregunta de Backend nunca se renderiza); `location.hash` vacío | `09-invitada-vista.png` | PASA |
| 10 | La invitada guarda su respuesta (AC-10) | Borrador persistido atribuido a `guest:{id}` con su nombre; aviso "el equipo interno la confirma" | `guestDraft` en el expediente con `actorId: guest:…` y nombre "Elena Externa"; estado de la pregunta pasa a "Borrador enviado" | `10-invitada-borrador-guardado.png` | PASA |
| 11 | Vista móvil de invitada (NFR-006) | La página es usable en 390×844 | Layout responsive correcto: identidad, pregunta, formulario y leyendas legibles sin desbordes | `11-invitada-movil.png` | PASA |
| 12 | El equipo interno ve el borrador (D-10) | En Preguntas del expediente aparece "Respuesta del invitado · borrador" con nombre y "Pendiente de confirmación del equipo interno" | Bloque visible con badge "Invitado · Elena Externa", respuesta, fundamento y leyenda con fecha; convive con la sugerencia de Hermes y el flujo interno de asignación/confirmación | `12-interno-borrador.png` | PASA |
| 13 | El coordinador revoca el link | Confirmación nativa explícita; la fila vuelve a "Sin link" | Diálogo "Revocar el link corta el acceso… ¿Continuar?" aceptado; estado "Sin link" | `13-link-revocado.png` | PASA |
| 14 | La invitada pierde el acceso al instante (AC-08) | Reintentar el link revocado muestra la página de acceso no disponible | Página única "Este link de acceso no está disponible", workspace oculto | `14-invitada-revocada.png` | PASA |
| 15 | Link inventado (AC-06) | La MISMA página única, sin distinguir causa (inválido/vencido/revocado) | Idéntica a la del paso 14 (mismo contenido, sin causa) | `15-link-invalido.png` | PASA |
| 16 | Higiene del recorrido | Cero excepciones JS en consola durante todo el UAT | 0 eventos `Runtime.exceptionThrown` | — | PASA |

## Revisión visual y accesibilidad (NFR-006, alcance del UAT)

- Desktop (1366×960) y móvil (390×844) revisados en las capturas: jerarquía clara, estados
  visibles (badges QA / Pendiente / Borrador enviado / Bloqueante), botón de guardado
  deshabilitado mientras hay una operación en curso, mensajes de estado en texto (no solo color).
- La página de invitada reutiliza `styles.css` del producto (sin CSS nuevo, excepción declarada
  en CP4 §1); el pie "Acceso temporal de invitado · Solo ves lo asignado…" fija expectativas.
- La página de link inválido no revela causa ni detalles técnicos y ofrece el siguiente paso
  ("pide un link vigente a tu contacto del equipo").

## Observaciones (sin defectos funcionales)

1. **Diagnóstico técnico del runner, no del producto:** `Page.navigate` de CDP no responde al ir
   de `about:blank` a la URL del link con fragmento; navegando directo desde otra página (lo que
   hace un usuario real al pegar el link) funciona siempre. Se ajustó el runner al patrón del
   e2e T12; no afecta al producto.
2. En la primera visita del coordinador al expediente V4 aparece el modal de bienvenida de áreas
   ("Bienvenido, Coordinación") propio del onboarding del espacio interno; es comportamiento
   preexistente, se cierra con "Ahora no" y no interfiere con el borrador del invitado.
3. El paso 14 valida el reintento de canje del link revocado. El corte inmediato de una sesión
   ya emitida (cookie viva) está verificado por tests (T05c y T09: la cookie se re-verifica
   contra `guest-access.json` en cada request).

## Cierre del escenario

- [x] Visto bueno citable del PO sobre estos resultados y sobre D-07 (formato del link):
  "Apruebo el UAT ESC-11 y D-07 — Rogelio García, PO" (chat, 2026-12-04).
