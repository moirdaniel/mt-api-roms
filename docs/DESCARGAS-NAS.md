# Descargas verificadas del NAS - apiRoms 0.2.0

Etapa historica del conector NAS, conservado en 0.3.0. Desde 0.3.0 tambien se puede
descargar directamente de Google Drive; ver GOOGLE-DRIVE-RCLONE.md. Cuando ninguna
fuente esta habilitada/disponible, availability.reason ahora es source_unavailable.

## Alcance

El cliente solicita un artifactId del catalogo existente. apiRoms copia desde un
recurso SMB ya preparado del Acer hacia su volumen local exclusivo y entrega la
copia solo cuando termina la verificacion. No se configura ni se modifica Aurora.
No se escriben archivos en el NAS, no se eliminan originales y no se accede a partidas.
No se modifican Samba, los montajes ni las colas de preparacion del Acer.

No todo el catalogo esta descargable: al comprobarlo el 2026-12-05 habia 2320
ubicaciones preparadas: NES 923, SNES 471, Genesis 925, Descargas 1 (Nintendo 64).
Los otros registros conservan su identidad y devuelven not_prepared_on_nas.
Preparar juegos adicionales en el NAS sigue siendo una operacion separada.
Esta version no descarga desde Google, no descomprime archivos ni ejecuta emuladores.

## Flujo HTTP

Usar Authorization: Bearer con la clave local de dispositivo o administrador.
Swagger: http://127.0.0.1:18861/docs/ (seccion Descargas).

1. GET /api/v1/artifacts/{id}/download-availability comprueba disponibilidad declarada
   y limites; no es una sonda de conectividad en tiempo real al NAS.
2. POST /api/v1/downloads con JSON:

```json
{"artifactId":"UUID-del-archivo","idempotencyKey":"solicitud-unica-001"}
```

Respuesta 202 y Location /api/v1/downloads/{jobId}. No acepta URL, servidor,
carpeta, comandos, claves SMB ni destino del cliente.

3. GET /api/v1/downloads/{jobId} cada 2 segundos devuelve state, bytesDone,
   totalBytes, percent, sha256 y errorCode. Durante verifying el porcentaje queda
   como maximo en 99.9; solo ready significa 100 y habilita el contenido.
4. GET /api/v1/downloads/{jobId}/content descarga los bytes verificados. Devuelve
   Content-Length, ETag y X-Checksum-SHA256. El cliente debe volver a comprobar el
   SHA-256 recibido. El nombre de entrega usa el UUID estable y la extension.
5. POST /api/v1/downloads/{jobId}/cancel con {} cancela solo la copia activa local.
6. GET /api/v1/downloads devuelve los ultimos 50 trabajos del propietario.
7. GET /api/v1/downloads/storage informa uso, espacio libre, presupuesto, reserva,
   limite por archivo y disponibilidad del worker, sin exponer rutas internas.

El progreso representa NAS -> cache de apiRoms. No representa la segunda copia
HTTP al cliente; este mide sus bytes recibidos usando Content-Length.
No hay todavia SSE, estimacion de tiempo, rangos HTTP ni reanudacion por offset.

## Identidad, consistencia y fallos

- UUID de catalogo y alias NAS no cambian. Los trabajos son entidades separadas.
- Misma clave y mismo artifactId devuelven la misma operacion; reutilizar la clave
  para otro archivo devuelve 409 idempotency_conflict.
- Peticiones diferentes pueden reutilizar una copia lista o una transferencia
  pendiente, sin crear copias simultaneas del mismo artifactId.
- transferRequests conserva cada clave incluso cuando reutiliza otra operacion.
- Una tarea fallida no se reintenta automaticamente. Para reintentar, usar una
  nueva clave. Una clave anterior siempre conserva su resultado previo.
- Una cola persistente sobrevive a reinicios. Una transferencia que estaba activa
  queda failed/interrupted y se retira SOLO su parcial/copia incompleta local.
  No se intenta continuar un archivo cuyo contenido o version puedan haber cambiado.
- Un lease Mongo con renovacion impide dos workers simultaneos para el mismo
  propietario. Si se pierde el lease, se aborta el trabajo y se rechazan nuevas colas.
  Ante un corte abrupto el lease puede tardar hasta 30 segundos en vencer; volver
  a arrancar despues de ese plazo si aparece worker_already_running.
- La cancelacion y publicacion final usan condiciones atomicas para no entregar
  una operacion cancelada. No hay transaccion global entre Mongo y el sistema de
  archivos; los restos de un trabajo activo interrumpido se retiran al recuperar.
- La publicacion, la descarga de contenido y su encolado validan que juego/edicion
  esten publicados y la plataforma habilitada. No hay acceso anonimo.

Codigos relevantes: source_unavailable, source_changed, nas_unavailable,
checksum_mismatch, size_mismatch, budget_exceeded, file_too_large, queue_full,
worker_unavailable, interrupted, cache_invalid y not_ready. No se exponen rutas
privadas, stderr de Samba ni credenciales en las respuestas.

## Verificacion y seguridad

Las fuentes estan en un manifiesto local de solo lectura, no en parametros HTTP.
El exportador consulta el indice PostgreSQL en transaccion READ ONLY y lista los
archivos compartidos; solo empareja nombres inequivocos. Las ubicaciones se limitan
a NES, SNES, Genesis y Descargas en 192.168.1.104:445. No se copian tokens Google.
El adaptador ejecuta smbclient sin shell, unicamente get, SMB2 como minimo y SMB3
como maximo. Usa acceso invitado de los recursos existentes de solo lectura.
No admite rutas absolutas, traversal, comillas, separadores de comando ni comodines.

Durante la copia se limita el tamano y se aplica contrapresion, sin cargar la ROM
completa en memoria. El parcial se sincroniza al disco, se vuelve a leer y se
compara contra MD5/SHA-256 esperado por el NAS. Se calcula SHA-256 local incluso
cuando el indice solo tiene MD5. Un hard link publica sin sobrescribir otra copia.
Al servir contenido se abre sin seguir enlaces simbolicos y se vuelve a comprobar
SHA-256 antes de enviar bytes. Si falla, deja de considerarse listo.

MD5 heredado detecta errores accidentales; no es firma ni garantia contra un NAS
hostil. El SHA-256 local garantiza la integridad de la copia posterior, no autoriza
la procedencia, licencia o compatibilidad jugable. Para fuentes no confiables se
requiere un SHA-256 de referencia confiable o un manifiesto firmado.

## Recursos y operacion

- Volumen Docker exclusivo apiroms-lab_lab-downloads, montado en /downloads.
- Cache maxima 1 GiB, reserva libre 512 MiB, maximo por archivo 256 MiB.
  La reserva mide el sistema de archivos del volumen Docker; en Docker Desktop no
  sustituye vigilar el espacio fisico de Windows que aloja el disco virtual.
- Una transferencia activa y hasta 20 trabajos pendientes/activos.
- Transferencia limitada a 30 minutos; timeout SMB de 30 segundos.
- API limitada a 256 MiB RAM y Mongo a 768 MiB; no se necesita Redis.
- No hay expulsion automatica ni borrado de copias listas. Al alcanzar el limite
  se rechazan nuevas descargas, conservando las anteriores. La contabilidad es
  conservadora e incluye parciales y reservas de trabajos activos.
- API sigue publicada solo en 127.0.0.1:18861; no hay acceso publico nuevo.

```powershell
npm run lab:init
npm run build
node scripts/export-nas-sources.mjs
npm run lab:up
npm run lab:test
node scripts/smoke-downloads.mjs
npm run docs:export
```

El exportador necesita SSH autorizado al Acer. Su manifiesto esta ligado al ownerId
actual de laboratorio. Para otro propietario, adaptar explicitamente el exportador.
Actualizarlo y recrear solo api despues de preparar nuevos archivos en el NAS.
No se monta el disco del NAS ni la carpeta de Aurora en los contenedores locales.
Los permisos originales SMB no se cambian.

Para detener: npm run lab:down. Conserva Mongo y la cache. Para deshabilitar solo
descargas, retirar DOWNLOADS_ROOT del servicio api y recrearlo; catalogo y volumen
se conservan. No usar down -v ni prune para hacer limpieza general.

## Pruebas reales y limites de la evidencia

Cuatro transferencias de recursos existentes verificadas por SMB -> cache -> HTTP:
NES 16400 bytes, SNES 262144 bytes, Genesis 4525 bytes y Nintendo 64 8388608 bytes.
El ultimo permitio observar downloading; SNES tambien paso por verifying.
Esto prueba transferencia e integridad, no ejecucion de juegos en una consola.

Evidencias privadas: .local/nas-sources-report.json, .local/download-smoke.json
y copias de cliente en .local/download-smoke/. No contienen credenciales.
Las pruebas de fallos usan fixtures desechables y Mongo apiroms_test, nunca ROMs
reales. Incluyen cancelacion activa, corrupcion local, desconexion, espacio,
reanudacion segura, idempotencia, limite de cola y aislamiento de propietario.

Referencias de implementacion:
- https://www.samba.org/samba/docs/current/man-html/smbclient.1.html
- https://nodejs.org/docs/latest-v24.x/api/fs.html
