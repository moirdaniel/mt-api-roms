# Contrato HTTP 0.3.0

Base `/api/v1`. JSON. Autorizacion `Authorization: Bearer <clave>`.
Swagger `/docs/`; OpenAPI `/openapi.json` y copia versionada docs/openapi.json.

## Catalogo implementado

| Metodo y ruta | Resultado |
|---|---|
| GET /platforms | Plataformas habilitadas |
| GET /platforms/{id} | Plataforma habilitada |
| GET /games | Juegos publicados; q literal y platformId opcionales |
| GET /games/{id} | Ficha de juego publicado |
| GET /games/{id}/releases | Ediciones publicadas en plataformas activas |
| GET /releases/{id} | Edicion, validando juego publicado y plataforma activa |
| GET /releases/{id}/variants | Variantes accesibles de esa edicion |
| GET /variants/{id} | Variante accesible |
| GET /variants/{id}/artifacts | Metadatos de archivos, no descarga |
| GET /artifacts/{id} | Archivo accesible, sin ubicaciones del proveedor |
| GET /assets/{id} | Metadatos de imagen referenciada por juego/plataforma publicados; sin storageKey |
| GET /capabilities | Funciones reales y pendientes |

Listas: `limit` 1..60 (30 por defecto), `cursor` opaco y ligado al recurso,
propietario y filtros. Orden estable por UUID; no se promete orden alfabetico ni
una instantanea inmutable entre paginas concurrentes. Respuesta:

```json
{"items": [], "nextCursor": null, "limit": 30}
```

No hay carga de toda la biblioteca en memoria ni totalCount obligatorio.
Busqueda `q` de 1..100 caracteres, sin aceptar operadores Mongo del cliente.

## Administracion implementada

Recursos: platforms, games, releases, variants, artifacts, artifact-parts,
source-accounts, source-locations, libraries, assets y legacy-aliases.

- GET `/admin/{recurso}`: lista propia, incluidos registros no publicados.
- GET `/admin/{recurso}/{id}`: ficha con ETag de version.
- POST `/admin/{recurso}`: crea, devuelve 201, Location y ETag.
- PATCH `/admin/{recurso}/{id}`: edita con If-Match; sin reasignar padres.
- Legacy aliases son inmutables: no tienen PATCH.
- No hay DELETE, operaciones de archivos, subida binaria ni borrado de ROMs.

Para editar: GET devuelve `ETag: "1"`; enviar `If-Match: "1"`. Respuesta lleva
nueva version. Sin header: 428. Version anterior: 412. Conflicto unico: 409.
Campos no declarados se rechazan (400), no se descartan silenciosamente.

Error uniforme:

```json
{"error":{"code":"invalid_reference","message":"Referencia inexistente o fuera de esta biblioteca"},"requestId":"req-1"}
```

401: falta clave valida. 403: clave sin permiso administrativo. 404: recurso no
visible/inexistente. 422: referencia o regla de dominio invalida. 429: limite
de solicitudes. 500: mensaje generico sin detalles Mongo, rutas o secretos.

## Operacion

GET `/health/live`: proceso. GET `/health/ready`: ping Mongo (503 si falla).
Limite global inicial: 180 solicitudes/minuto por IP. Cuerpo maximo 32 KiB.
Consultas de catalogo limitadas a 2 segundos. Sin CORS abierto ni proxy publico.

## Descargas implementadas (NAS preparado)

En 0.3.0 tambien funcionan con Google Drive/rclone, habilitado por consola.
availability incluye preferredSource y sources; los trabajos incluyen sourceProvider.
No se admiten rutas ni credenciales desde el cliente. Ver GOOGLE-DRIVE-RCLONE.md.

| Metodo y ruta | Resultado |
|---|---|
| GET /artifacts/{id}/download-availability | Disponibilidad declarada y limite por archivo |
| POST /downloads | Encolar copia con artifactId e idempotencyKey; respuesta 202 |
| GET /downloads | Ultimos 50 trabajos del propietario |
| GET /downloads/storage | Uso y limites de cache local; estado del worker |
| GET /downloads/{id} | Estado, bytesDone, totalBytes, percent, sha256 y errorCode |
| POST /downloads/{id}/cancel | Cancelar solo la transferencia local |
| GET /downloads/{id}/content | Binario listo, con Content-Length y X-Checksum-SHA256 |

Consultar [DESCARGAS-NAS.md](DESCARGAS-NAS.md) para estados, errores, presupuesto
y limites. No se aceptan rutas ni URLs de origen del cliente. La API vuelve a
validar la visibilidad del juego al encolar y antes de entregar contenido.

## Previsto, NO implementado

| Fase posterior | Contratos a disenar/probar |
|---|---|
| Preparacion | POST /preparations, GET /preparations/{id}, POST /preparations/{id}/cancel |
| Transferencia avanzada | Tickets de descarga por dispositivo, Range y reanudacion por offset |
| Dispositivos | POST /device-pairings, aprobacion administrativa, revocacion individual |
| Biblioteca local | GET/POST /me/installations, favoritos y actividad |
| Fuentes | OAuth, explorador por proveedor, escaneos y reconciliacion |
| Imagenes | GET de bytes de imagen con miniaturas y cache HTTP |

Estas rutas no se registran ni aparecen como activas en OpenAPI. Devuelven 404,
no trabajos ficticios. Un catalogo publicado no garantiza emulacion compatible.
