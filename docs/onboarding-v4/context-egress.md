# Salida de red de capturas V4

Concreción operativa del anexo aprobado, sección 6.1.3. `scripts/v4-context-egress.py` instala reglas del host específicas de las direcciones IPv4/IPv6 del contenedor indicado. Complementa el filtro de URL/DNS/IP de la aplicación. El worker de extracción conserva su aislamiento `network_mode:none`.

## Política

- Detecta las direcciones actuales de todas las redes Docker del contenedor. No usa direcciones productivas fijas en el código.
- Inserta hooks por IP de origen al principio de `DOCKER-USER` y `INPUT`, antes de las reglas existentes. No modifica `DTRACK-ACCESS`, las políticas de cadenas compartidas ni reglas de otros contenedores.
- Conserva conexiones `ESTABLISHED,RELATED` para respuestas a solicitudes entrantes y conexiones que ya estaban abiertas.
- En tráfico reenviado, rechaza rangos IPv4 privados, loopback, link-local/metadatos, documentación, benchmarking, transición, multicast y reservados. IPv6 exige destino `2000::/3` y excluye `2001::/23`, documentación, `2002::/16` y `3fff::/20`; esto también excluye ULA, link-local e IPv4 encapsulado común.
- Para destinos públicos restantes solo permite TCP a puertos 80/443. El resto se rechaza. El tráfico nuevo hacia el propio host se rechaza mediante `INPUT`.
- El nombre DNS interno `127.0.0.11` sigue en el namespace del contenedor. El preflight debe demostrar que el forwarding DNS configurado por Docker funciona: no se agrega una excepción silenciosa a UDP/53 externo.

Se requieren `iptables`, `ip6tables` y sus cadenas `DOCKER-USER`/`INPUT` existentes para las familias utilizadas. Se usa el backend configurado por el host y espera de lock de diez segundos. Si una cadena propia tiene contenido inesperado, el script falla y no la vacía.

## Aplicación y recibo

Ejecutar en el host como root, usando el script de la revisión publicada:

```sh
python3 scripts/v4-context-egress.py apply dashboardma-onboarding-v4 --dry-run
python3 scripts/v4-context-egress.py apply dashboardma-onboarding-v4 --receipt /root/.config/dashboardma-onboarding-v4/private/context-egress.json
```

El recibo privado, escrito de forma atómica con modo0600, contiene únicamente schema, nombre/ID de contenedor, IPs y hash de política; no inspecciona ni guarda variables de entorno o credenciales. Sin `--receipt` se usa `/var/lib/dashboardma-v4-egress/<hash del nombre>.json`.

Repetir `apply` con el mismo contenedor/reglas no duplica hooks. Tras una recreación con nuevas IPs, instala primero la protección nueva y después retira exclusivamente los hooks previos registrados. Conserva temporalmente la unión de IPs en el recibo para poder retirar una aplicación interrumpida durante la limpieza. Un fallo durante la instalación deshace solo los hooks/cadenas que creó esa ejecución; conserva los anteriores.

Retirada explícita, incluso si el contenedor ya no existe:

```sh
python3 scripts/v4-context-egress.py remove /root/.config/dashboardma-onboarding-v4/private/context-egress.json
```

También admite `remove <nombre>` con el recibo predeterminado. No elimina cadenas que tengan referencias adicionales. No utiliza `iptables -F` sobre cadenas compartidas, `iptables-restore` global ni cambios de políticas del host.

Reaplicar y comprobar después de recrear el contenedor, cambiar sus redes o reiniciar el firewall/host. El recibo por sí solo no restaura reglas del kernel. La receta de publicación debe ejecutar `apply` y validar el resultado antes de declarar disponible la captura. Durante rollback, retirar mediante el recibo solo si la versión restaurada no utiliza este control; nunca restaurar un volcado global que pueda sobrescribir cambios ajenos.

## Preflight requerido antes de publicar

Usar un contenedor efímero aislado en las mismas redes, con nombre y recibo propios. No usar contenido ni credenciales de expedientes reales.

1. Registrar el estado de `DTRACK-ACCESS` y reglas ajenas, aplicar la política a la IP del canary y repetir `apply`. Verificar que hay exactamente un hook por IP/cadena y que las reglas anteriores siguen iguales.
2. Resolver un dominio público mediante `127.0.0.11` y completar una lectura HTTPS pública. Comprobar que una petición HTTP entrante al canary recibe respuesta: la política debe conservar tráfico establecido.
3. Desde el canary, abrir sockets directamente, omitiendo el validador JavaScript: deben rechazarse gateway/red local, host de administración, `169.254.169.254:80`, IPv6 ULA/link-local y destino público por puerto distinto de80/443. Verificar contadores de las reglas para distinguir bloqueo local de un rechazo del servidor remoto.
4. Retirar por recibo. Verificar que desaparecen solo las cadenas/hooks del canary y que las reglas ajenas conservan su contenido. Eliminar el canary.
5. Aplicar al contenedor V4 final y repetir DNS/HTTPS, salud de V4/Hermes y comprobación de servicios ajenos. Guardar evidencia agregada de resultados, identidad/IPs/hash de política; no secretos.

Pruebas locales sin firewall real: `python3 -B test/v4-context-egress.test.py`. Evidencia RED/GREEN en `work/features/2026-11-27-onboarding-v4-proposal-review/evidence/egress-*.txt`. Las pruebas simuladas no sustituyen el canary Linux real.
