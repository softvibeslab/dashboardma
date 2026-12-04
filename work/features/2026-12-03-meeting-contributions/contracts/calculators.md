# Contrato de calculadoras: evidencia DEV PERT y cronograma pendiente

**Feature:** `2026-12-03-meeting-contributions`
**Fecha:** 2026-12-03
**Estado:** extracción verificada; contrato propuesto para CP2. No hay código productivo ni fórmulas de cronograma aprobadas en este documento.

## 1. Fuentes exactas y método

| ID | Fuente local recibida | Páginas | SHA-256 |
|---|---|---:|---|
| CAL-SRC-01 | `/Users/rogergv/Documents/SoftvibesLab/dashboardma/docs/estrella/ID_Estimación DEV_PERT_ Plantilla.pdf` | 1 | `02893a52685486fc0bf8c5337a524d680ae85caa0cf31bcdf07f4f450da4a357` |
| CAL-SRC-02 | `/Users/rogergv/Documents/SoftvibesLab/dashboardma/docs/estrella/ID_Estimación DEV_PERT_ Plantilla (1).pdf` | 2 | `0ab6c0ab51f91ebfee92e7ae470587a262c85c461701d020b78c1b754fe0f8a9` |

Se aplicó el skill PDF: `pdfinfo`, extracción completa con `pdftotext -layout`, render de las tres páginas con `pdftoppm` a 180 dpi y acercamiento de encabezados/valores DEV a 300 dpi. Se verificaron las 49 filas numéricas de CAL-SRC-01 con `Decimal` de Python, sin exportar las filas del documento a los artefactos. `pdfplumber` no estaba instalado; Poppler permitió extracción y revisión visual sin instalar dependencias.

Los PDF son impresiones estáticas, sin formularios ni JavaScript. **No exponen fórmulas de celdas, referencias del libro, validaciones, filas ocultas ni lógica de activación de factores.** Las fórmulas siguientes son inferencias aritméticas comprobadas contra los valores impresos, no una auditoría del Excel original.

La revisión no encontró dos calculadoras completas: CAL-SRC-01 es la matriz de estimación DEV; CAL-SRC-02 es una ficha de contexto y requerimientos. Su segunda página contiene únicamente el desborde gráfico de un recuadro de la primera, sin texto, fechas, calendario ni cálculo adicional. La reunión del 3 de diciembre, 58:53, sí distingue una calculadora de desarrolladores de otra de cronograma general: esta última sigue sin identificarse en los archivos recibidos.

No se copiaron títulos de funcionalidades, nombres de personas, datos de clientes ni valores de las filas fuente en los ejemplos de este contrato. Los ejemplos de la sección 5 son **Simulado IA** y se calcularon desde entradas nuevas.

## 2. Campos comprobados

### 2.1 Matriz DEV (CAL-SRC-01)

Metadatos: persona que elabora la estimación y fecha. Columnas por fila:

| Grupo | Campos visibles |
|---|---|
| Identificación y preparación | Requerimiento aprobado (Sí/No), épica, módulo/feature, identificador, funcionalidad/requerimiento/HU, prioridad, criterios de aceptación, supuestos y tareas |
| Estimación total desarrollo | Front Total, Back Total; encabezado «PERT + FACTORES» |
| Escenarios | Optimista, más probable y pesimista, cada uno con Front y Back |
| Resultado PERT | PERT Front, PERT Back |
| Ajustes DEV | Pruebas unitarias **10%**, dos valores por fila; dependencias técnicas **5%**, dos valores por fila |

El emparejamiento Front/Back en los ajustes se deduce de su alineación con las demás columnas y los valores, pues no hay subencabezado textual Front/Back en esas cuatro columnas. Toda la columna Back está a cero en esta impresión: no ofrece un ejemplo no-cero para comprobar la fórmula Backend de forma independiente.

La unidad «horas» viene de la reunión del 1 de diciembre, 48:00–48:06; no está escrita en el encabezado numérico del PDF. No convertir las celdas en días o semanas por cuenta propia.

El campo Sí/No de aprobación no elimina el cálculo de la fila: también hay cifras en filas marcadas No. No se observa fila de total general, regla de filtrado de aprobados ni fórmula de suma del proyecto. La estimación propuesta debe poder existir como borrador antes de su aprobación, sin convertir el esfuerzo calculado en autorización de desarrollo.

### 2.2 Ficha de contexto (CAL-SRC-02)

| Sección | Campos/criterios visibles | Reutilización en V4 |
|---|---|---|
| Información general | Prospecto, iniciativa, objetivos estratégicos | Perfil de contexto y necesidad/iniciativa; evitar duplicar organización como permiso |
| Requerimientos de alto nivel | Criterios de éxito y capacidades globales deseadas | Objetivo y criterios funcionales; separar objetivo de una solución inventada |
| No funcionales | Tipo y descripción; mantenibilidad, confiabilidad, desempeño, operabilidad, seguridad, compatibilidad y transferibilidad | Detalle no funcional del Ecosistema y criterios verificables |
| Perfiles de usuarios | Tipo de usuario y convivencia con el sistema | Actores/proceso y permisos funcionales |
| Consideraciones | Tipo y descripción: dependencias, supuestos y restricciones | Dependencias y reglas/contexto; sin transformar automáticamente dependencia textual en duración |

La ficha menciona ruta crítica como finalidad de identificar dependencias, pero **no contiene** algoritmo, relaciones de precedencia, horas por rol, disponibilidad, semanas, sprints, feriados ni fechas. No constituye evidencia de una fórmula de cronograma.

## 3. Fórmulas y redondeo comprobados

Para una fila Front, sean `O` horas optimistas, `M` horas más probables y `P` horas pesimistas:

```text
E = (O + 4*M + P) / 6
U = E * 0.10
T_observado = E + U = E * 1.10
```

Pesos comprobados: optimista 1/6, más probable 4/6, pesimista 1/6. Los resultados se muestran con dos decimales y coma decimal. No redondear `E` antes de calcular `U` o el total.

| Comprobación ejecutada sobre CAL-SRC-01 | Resultado |
|---|---:|
| `round2((O+4*M+P)/6)` coincide con PERT impreso | 49/49 |
| `round2(E*0.10)` coincide con unitarias impresas | 49/49 |
| `round2(E*1.10)` coincide con Front Total | 49/49 |
| Todas las celdas de dependencias Front y Back son cero | 98/98 |
| Todas las entradas/resultados Backend son cero | Sí |
| Total impreso difiere de sumar PERT y unitarias ya redondeados | 20/49, diferencia absoluta 0.01 |
| Aplicar indiscriminadamente `E*1.15` coincide con total impreso | 0/49 |

La cuantización `ROUND_HALF_UP` a dos decimales reproduce todos los resultados, incluidos empates que redondean hacia arriba. El PDF demuestra ese comportamiento visible, pero no permite identificar la función interna exacta del libro. Se propone `ROUND_HALF_UP` como política explícita de la implementación, con precisión interna conservada.

**El 5% es un encabezado, no una regla aritmética demostrada.** Las celdas dependencias a cero pueden responder a una opción desactivada, entrada manual, referencias incompletas o fórmula distinta. El PDF no permite escoger entre esas posibilidades. La regla «sumar siempre 10%+5%» contradice la evidencia y queda excluida.

No se encontró desviación estándar, varianza, nivel de confianza, contingencia de proyecto, margen comercial ni precio. Aunque puedan asociarse a PERT en otros métodos, no se añaden como si vinieran de esta plantilla.

## 4. Modelo y cálculo propuestos

El esfuerzo se calcula en el servidor. El navegador y Hermes no envían resultados autoritativos. La unidad persistida es `hours`; el display localizado no se usa para recalcular.

```json
{
  "schema": "onboarding.v4.development-estimate.v1",
  "method": "pert-1-4-1",
  "methodVersion": 1,
  "unit": "hours",
  "rounding": {"displayDecimals": 2, "mode": "half-up", "intermediate": "none"},
  "functionalVersion": 3,
  "functionalHash": "<hash de la versión estimada>",
  "preparedBy": "synthetic-editor",
  "preparedAt": "2026-12-03T18:00:00.000Z",
  "rows": [
    {
      "id": "EST-SIM-01",
      "taskId": "TASK-SIM-01",
      "areaId": "frontend",
      "requirementApproval": "pending",
      "optimisticHours": "1.00",
      "mostLikelyHours": "2.00",
      "pessimisticHours": "4.00",
      "unitTestingRate": "0.10",
      "dependencyAdjustment": {"status": "unconfirmed", "hours": null, "reason": ""},
      "basis": "human-estimate",
      "sourceRefs": [],
      "assumptions": ["Ejemplo sintético, sin compromiso de entrega."]
    }
  ]
}
```

Modelo sintético. El contrato principal de planificación fija el contenedor, permisos y rutas; este documento fija el núcleo numérico y la trazabilidad de la metodología.

Reglas de entrada propuestas:

1. Decimales como cadenas canónicas con punto, hasta dos decimales; no aceptar NaN, infinito, exponentes, comas ambiguas ni valores negativos. Límites operativos de horas/filas definidos en CP2, sin atribuirlos al PDF.
2. Exigir `0 <= O <= M <= P`. Si el usuario dispone de otro orden, mostrar error de validación y pedir revisar la estimación; no reordenar valores silenciosamente. Es una regla propuesta, consistente con todos los ejemplos observados.
3. `null` significa no estimado. Cero explícito significa esfuerzo cero confirmado para esa área. No copiar el cero Backend del ejemplo como default para tareas reales.
4. `unitTestingRate = 0.10` para la paridad inicial DEV. Cambiarlo requiere nueva versión de política y justificación; no inferir 10% para QA independiente, gestión, análisis, despliegue o capacitación.
5. `dependencyAdjustment.status`: `unconfirmed`, `not-applicable` o `confirmed-hours`. `unconfirmed` permite mostrar subtotal PERT+unitarias y marca total final pendiente. `not-applicable` usa cero con motivo humano. `confirmed-hours` suma las horas explícitas registradas con motivo. No fabricar una aplicación porcentual hasta confirmar CAL-Q01.
6. Los resultados de Backend usan el mismo algoritmo **como propuesta de simetría del formato**; validar con un caso no-cero. No hay prueba numérica fuente para Back distinto de cero.
7. Conservar `O,M,P`, factor, ajuste, versión de política y binding funcional. Calcular componentes precisos y solo formatear a dos decimales al presentar. Al cambiar alcance/hashes, estimación histórica queda `stale`; no se actualiza sin revisión.
8. El factor de dependencias como esfuerzo adicional y una relación de precedencia entre tareas son conceptos diferentes. Una dependencia de calendario no activa automáticamente un recargo de 5%.

Para evitar error binario o redondeo temprano sin agregar una librería se puede implementar una representación racional con enteros escalados de hora (`BigInt`) y redondear al formato final. Esta es una propuesta técnica, no una propiedad del PDF. Con dos decimales de entrada y factor fijo 10%, todas las operaciones admiten racional exacto; no persistir una fracción periódica truncada como fuente de verdad.

Agregación propuesta: sumar los resultados precisos de las filas incluidas y redondear el agregado al mostrar. Informar por separado **todas las filas estimadas**, **alcance aprobado** y **pendientes de ajuste**. El PDF no demuestra esta política de agregación: debe aprobarse en CAL-Q03 antes de considerarla paridad del total del libro.

## 5. Ejemplos sintéticos calculados

Todos son nuevos; no reproducen ninguna funcionalidad ni fila del PDF.

| Caso simulado | O | M | P | E exacto | E visible | U visible (10%) | Subtotal visible E+U |
|---|---:|---:|---:|---|---:|---:|---:|
| SIM-A | 1.00 | 2.00 | 4.00 | 13/6 | 2.17 | 0.22 | **2.38** |
| SIM-B | 2.00 | 5.00 | 9.00 | 31/6 | 5.17 | 0.52 | **5.68** |
| SIM-C | 0.25 | 0.75 | 1.75 | 5/6 | 0.83 | 0.08 | **0.92** |

SIM-A: `(1 + 4*2 + 4)/6 = 13/6`; unitarias `13/60`; subtotal `143/60 = 2.383333…`, presentado como **2.38 h**. Sumar `2.17 + 0.22` daría **2.39 h**, que es incorrecto para la política comprobada de calcular con precisión antes de formatear.

SIM-B: subtotal exacto `341/60 = 5.683333…`, visible **5.68 h**. SIM-C: subtotal exacto `11/12 = 0.916666…`, visible **0.92 h**; sumar celdas visibles daría 0.91 h.

Ejemplo de ajuste manual **propuesto**, no extraído del PDF: para SIM-A, si el responsable confirma 0.50 h de dependencias, total `143/60 + 1/2 = 173/60`, visible **2.88 h**. Si el ajuste sigue `unconfirmed`, mostrar **«2.38 h + dependencias por confirmar»**, sin total final aprobado.

No se presentan semanas/sprints de estos ejemplos porque no se recibió la política del cronograma general. No dividir por una jornada supuesta de ocho horas ni por un equipo supuesto.

## 6. Cronograma general: entradas faltantes y frontera

CAL-SRC-02 describe dependencias/supuestos/restricciones, pero no contiene una calculadora de calendario. Las entradas necesarias para representar el segundo paso son propuestas y deberán verificarse contra la fuente faltante:

- Actividades de análisis/BA, diseño, desarrollo por área, QA, gestión, despliegue, capacitación y otras que el PO confirme; no limitar el cronograma a Front/Back.
- Horas estimadas por actividad y área, distinguiendo trabajo y duración; responsables o capacidad compartida, disponibilidad efectiva por semana y asignación parcial.
- Dependencias explícitas, posibilidad de trabajo simultáneo, fecha de inicio y calendario de trabajo.
- Duración/política de sprint y tratamiento de actividades que atraviesan semanas/sprints.
- Reglas para vacaciones/feriados, esperas de cliente y aprobaciones, retrabajo/contingencia y cambios de alcance, únicamente si la plantilla las incluye o el PO las pide.

Hasta disponer de esas reglas, el plan puede mostrar WBS, personas, esfuerzo y dependencias, pero debe etiquetar fechas/duración de calendario como pendientes. Ningún dato calculado aquí autoriza asignaciones reales, escritura Azure, publicación de cronograma ni compromiso comercial.

## 7. Decisiones concretas pendientes

| ID | Pregunta que debe resolver la fuente/PO | Recomendación propuesta |
|---|---|---|
| CAL-Q01 | ¿Cuándo aplica el 5% de dependencias, sobre qué base y por qué todas sus celdas están en cero? | Solicitar fórmula original o ejemplo no-cero; mientras, ajuste pendiente/manual explícito. No aplicar 15% universal. |
| CAL-Q02 | ¿Dónde está la calculadora de cronograma general mencionada a 58:53? El PDF (1) es ficha de contexto. | Vincular la hoja/archivo correcto; aprovechar la ficha recibida para contexto. |
| CAL-Q03 | ¿Cómo agrega totales el libro y cómo trata filas «No aprobadas»? | Mostrar borrador y aprobado por separado; sumar precisión completa, sin asumir fórmula fuente. |
| CAL-Q04 | ¿Se confirma horas como unidad, política HALF_UP visible y paridad Front/Back con datos no-cero? | Horas como en la reunión; paridad determinista y prueba aprobada no-cero de Backend. |
| CAL-Q05 | ¿El 10% de unitarias se solapa con horas unitarias ya desglosadas en subtareas? | Una sola ubicación del esfuerzo para evitar doble conteo; factor o tareas explícitas según política aprobada. |

Estas preguntas no bloquean escribir la prueba matemática PERT y el contrato del subtotal observado. Sí bloquean afirmar que se reprodujeron las **dos** calculadoras, aplicar el 5% como hecho o generar un calendario definitivo.

## 8. TDD y evidencia requerida para implementar

| Par test/impl | Aserción RED esperada y GREEN objetivo |
|---|---|
| CAL-01 | SIM-A/B/C no coinciden con fracciones esperadas; implementación PERT 1:4:1 produce resultados exactos y presentación especificada |
| CAL-02 | La suma de redondeados produce 2.39 en SIM-A; cálculo preciso produce 2.38 |
| CAL-03 | Empate sintético con O=M=P=0.05: E=0.05, unitarias exactas=0.005 visibles=0.01, subtotal exacto=0.055 visible=0.06; no usar redondeo bancario |
| CAL-04 | Falta Backend se convierte en cero; `null` permanece no estimado y el cero requiere entrada explícita |
| CAL-05 | Encabezado 5% provoca multiplicador 1.15; estado `unconfirmed` conserva subtotal y total pendiente |
| CAL-06 | Unidad de prueba aparece también como subtarea y se duplica; política seleccionada lo detecta sin eliminar trabajo silenciosamente |
| CAL-07 | Cambio de alcance conserva estimación vigente; hash/versionado la convierte en histórica hasta revisar |
| CAL-08 | Entrada negativa/NaN/orden imposible cruza el cálculo; validación devuelve error determinista y conserva borrador |
| CAL-09 | Esfuerzo dividido por jornada fija inventa semanas; sin capacidad/calendario no se genera fecha ni sprint |
| CAL-10 | Aprobación de fila cambia cálculo base PERT; la aritmética permanece y solo cambian agregados/estado conforme a CAL-Q03 |

La extracción y cotejo del PDF ya ejecutados son evidencia de análisis de la fuente. No son RED/GREEN del producto. Las pruebas del producto deben escribirse y correrse después del gate de implementación, registrando salidas reales en CP4.

## 9. Integración con contratos relacionados

- [Contexto y fuentes](context-sources.md): CAL-SRC-02 aporta campos de prospecto/objetivo/NFR/actores/consideraciones. El perfil no concede acceso a datos de otros clientes.
- [Reportes y planificación](reports-planning.md): consume el método/factores/versiones y resultados de esta especificación; debe conservar esfuerzo separado de calendario y declarar CAL-Q01/Q02.
- La referencia anterior «no se localizaron calculadoras» queda superada parcialmente por la entrega del usuario en `docs/estrella`: se localizó DEV y una ficha contextual; no el cronograma general.
