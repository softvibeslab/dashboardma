# Historia lista para desarrollo: guía y banco de preguntas

> **Revisión:** 2026-10-14

Ningún desarrollo inicia sin saber **qué** se va a construir. Antes del primer cambio de
código, cada historia o requerimiento pasa por un expediente único
(`templates/story-enrichment-template.md`, skill `/enrich`). Ese expediente responde:

- qué se va a hacer y por qué (resumen, historia, alcance);
- si existe diseño y si está aprobado;
- qué criterios de aceptación lo definen;
- qué escenarios de prueba lo validan (funcionales y de usuario/UAT);
- con qué datos se prueba cada escenario;
- qué preguntas siguen abiertas y cuáles bloquean.

Si el solicitante no trae criterios, escenarios o datos, el agente los **construye** en el
mismo documento (`Propuesto IA` / `Simulado IA`) para que el Product Owner (PO) los acepte,
los ajuste o los rechace. Los datos simulados llevan la columna `Validado PO` para que el PO
confirme que aplican a las pruebas.

## Contexto: workspace y Hermes

Antes de enriquecer, `/enrich` decide de dónde toma contexto: los repos del workspace y,
si el proyecto lo habilitó, Hermes (`docs/hermes-integration.md`). Lo que Hermes propone
entra como `Propuesto Hermes` y el PO igual lo acepta fila por fila; en "Fuentes de
contexto" solo figura lo que se consultó de verdad.

## Estados de la historia

| Readiness | Significa | Quién lo pone |
|---|---|---|
| `BORRADOR` | En enriquecimiento | Agente |
| `EN REVISION` | Paquete enviado al PO para aceptar AC, escenarios y datos | Agente |
| `LISTA` | PO aprobó y el verificador pasa: puede iniciar desarrollo | Agente, solo tras la aprobación citada |
| `BLOQUEADA` | Falta una decisión o un insumo externo (p. ej. diseño) | Agente o PO |

## Gate verificable

```bash
./install/verify-story.sh work/stories/<fecha>-<slug>.md          # macOS/Linux/Git Bash
pwsh -File install/verify-story.ps1 -StoryFile <ruta>              # Windows
```

LISTA exige: `Readiness: LISTA`, cero placeholders, diseño `Aprobado` o `No aplica`, todos
los AC y escenarios `Aceptado` o `Descartado`, cada AC aceptado cubierto por un escenario
aceptado, cada escenario con sus datos `DS-xx` validados por el PO (`Si`), ningún punto
abierto que bloquea en `Abierta` y la aprobación del PO con nombre, fecha y cita textual.

El verificador declara lo que **no** puede comprobar: que los criterios sean correctos, que
los datos simulados sean realistas y que la cita sea auténtica. Eso lo revisan personas.

`verify-governance --feature <carpeta> --strict` (y el CI del producto) aplica la exigencia
según el carril:

| Carril | Qué se exige antes del código |
|---|---|
| FTD (solicitud rápida) | Sección `## Claridad` del `ftd.md`: solicitud, entendimiento, "Hecho cuando" y preguntas respondidas (o "Ninguna: la solicitud es clara"). No exige historia; si cita una, debe estar LISTA. |
| Contrato (CP0-CP5) | `cp0-intake.md` cita la historia en `**Historia:**` y la historia está LISTA, o `Excepcion Ready: <razón>` aprobada por el PO. |

## Tipos de punto abierto

| Tipo | Uso | Al cerrar |
|---|---|---|
| `Pregunta` | Algo que cambia el resultado y nadie respondió | `Respondida` (la respuesta se refleja en AC, reglas o alcance) |
| `Supuesto` | Algo inferido; lleva base y riesgo | `Validado` o, si se rompe, se vuelve pregunta |
| `Diferida` | Decisión que no afecta el desarrollo de esta historia | `Diferida`, con responsable |

Solo se pregunta lo que cambia el resultado: si A o B no cambia alcance, criterios, datos o
esfuerzo, no es pregunta. Cada pregunta lleva la recomendación del agente para que el PO
decida rápido; no se hace una pregunta que depende de otra pendiente.

## Banco de preguntas por categoría

Úsalo como checklist al enriquecer. No copies todas: registra solo las que la fuente no
responde y que cambian el resultado.

| Categoría | Preguntas guía |
|---|---|
| Comportamiento | ¿Qué pasa en el otro caso (no, cancelar, volver)? ¿Qué dispara la acción? ¿Qué ve el usuario al terminar? |
| Supuestos implícitos | ¿Autenticación, multiempresa, moneda, zona horaria, idioma? ¿Qué se da por hecho sin decirlo? |
| Bordes | ¿Vacío, uno, muchos, máximo, duplicado, concurrente, primera vez, expirado, sin red? |
| Términos ambiguos | ¿"Usuario" quién? ¿"Eliminar" lógico o físico? ¿"Rápido" cuánto? ¿"Reporte" con qué columnas? |
| Criterios de aceptación | ¿Cómo sabremos que está terminado? ¿Qué número o resultado observable lo prueba? |
| Alcance | ¿Qué queda fuera? ¿"Por ahora" significa otra historia? ¿Qué plataformas (web, móvil, escritorio)? |
| Datos y estado | ¿De dónde salen los datos, quién es dueño, cuánto se retienen, hay migración o históricos? |
| Fallas y recuperación | ¿Qué pasa si falla un servicio externo, se corta la red o se repite la operación? |
| No funcionales | ¿Tiempos de respuesta, volumen, accesibilidad, seguridad, auditoría, offline, i18n? |
| Actores y permisos | ¿Quién puede hacer cada acción? ¿Qué pasa si alguien sin permiso lo intenta? |
| Diseño y UX | ¿Existe diseño aprobado? ¿Qué pantallas y estados (carga, vacío, error) faltan? ¿Hay design system? |
| Pruebas de usuario (UAT) | ¿Quién valida, en qué ambiente, con qué escenarios y en qué fecha? |
| Datos de prueba | ¿Hay datos de prueba? ¿Los simulados representan los casos reales? ¿Qué valores límite usar? |
| Integraciones | ¿Qué sistemas, APIs o archivos intervienen? ¿Existe contrato o ambiente de pruebas? |
| Documentación | ¿Qué debe documentarse: manual, notas de versión, API, runbook? ¿Para quién? |
| Estimación | ¿Fecha objetivo o presupuesto? ¿Equipo disponible? ¿Qué supuestos acepta la cotización? |

## Flujo con el PO

1. `/enrich` crea el expediente en `BORRADOR` y propone AC, escenarios y datos.
2. El agente arma el **paquete de revisión**: preguntas numeradas con recomendación,
   AC/escenarios/datos propuestos y lo que se asumió. Readiness pasa a `EN REVISION`.
3. El PO acepta, ajusta o rechaza cada fila (`Estado PO`, `Validado PO`). Los rechazos se
   anotan en `Revisiones`; el documento no se reinicia.
4. Con todo resuelto, el PO aprueba en un intercambio aparte. El agente registra la cita
   textual y el canal, pone `Readiness: LISTA` y corre el verificador.
5. Solo entonces: `/test-plan` y el carril de desarrollo (`/ftd` o `/feature`).

## Carril Descubrimiento (preventa y cotización)

Para enriquecer y estimar sin construir: `/enrich` + `/estimate`. Entrega el expediente con
la sección de estimación (PERT por actividad, contingencia por incertidumbre, supuestos,
exclusiones y condiciones de re-estimación). No escribe código ni crea features. Si la
cotización se aprueba, la misma historia continúa al carril de desarrollo.
