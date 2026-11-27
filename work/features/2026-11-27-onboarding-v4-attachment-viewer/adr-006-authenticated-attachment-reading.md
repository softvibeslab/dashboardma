# ADR-006 — Lectura autenticada de adjuntos a demanda
**Estado:** accepted, como formalización de la alternativa presentada y aprobada mediante «hazlo y publicalo» el 2026-11-27.
## Contexto
V4 conserva metadatos y algunas extracciones. No tiene originales binarios ni bóveda. El usuario pidió visualización desde Recursos y límites de lectura.
## Decisión
Recuperar cada adjunto autorizado a demanda mediante el backend V4, sin almacenar binarios. El servidor resuelve IDs contra el snapshot y el catálogo vigente, valida destino Azure y devuelve solo tipos/bytes limitados. El frontend muestra texto, PDF e imágenes y permite descarga; Office permanece descarga/origen. Los datos de extracción e IA quedan intactos. Sin nuevas dependencias ni servicio de conversión.
## Alternativas
Enlace directo: más barato, pero depende de sesión Azure y no brinda visor integrado. Bóveda/OCR: útil para otro alcance, innecesaria para esta solicitud y ya diferida. Conversión Office: amplía servicios/dependencias y no forma parte de lo aprobado.
## Consecuencias
Disponibilidad depende de Azure; se preserva evidencia textual histórica, no el binario original. Límites y fallos explícitos. El consumidor no confunde visualización humana con lectura IA. No se cambia la política de importación V2/V3 ni se conceden permisos.
