# apiRoms

Repositorio de codigo: https://github.com/moirdaniel/mt-api-roms

## Continuidad y siguiente fase

Estado comprobado y alertas: [punto de continuidad](docs/ESTADO-GUARDADO.md).
Plan de consolidacion: [plan maestro](tasks/plan.md) y [backlog](tasks/todo.md).
Delegacion acotada: [encargo para Hermes](docs/HERMES-ENCARGO.md).
Estos documentos distinguen implementacion, pruebas, pendientes y datos no respaldados.

## Operacion actual en Acer

El despliegue persistente utiliza `compose.server.yml`. El laboratorio local
descrito mas abajo es un entorno separado, no el servidor operativo.
Los datos y credenciales del Acer viven fuera del checkout y no se versionan.

- Catalogo por plataforma, juegos agrupados y edicion manual reversible.
- Portadas independientes de descripciones, con limites de proveedores.
- Recuperacion automatica de pausas transitorias y progreso en Actividad.
- Nombres visibles por DAT o indice de plataforma; dudosos pendientes.
- ROMs, partidas y Aurora quedan fuera del alcance de estas tareas.

Guias: [recuperacion](docs/metadata-recovery.md),
[portadas independientes](docs/independent-covers.md),
[nombres verificados](docs/automatic-titles.md).

Este repositorio no debe contener claves, OAuth, configuracion privada de rclone,
bases de datos, ROMs, imagenes descargadas, caches ni respaldos del servidor.
Las fotografias de consolas no se redistribuyen mientras sus licencias esten
pendientes de revision; `web/hardware/sources.json` conserva sus referencias.
Los scripts de operacion del Acer incluyen rutas e IP privadas de esa instalacion;
no deben ejecutarse sin revisar su alcance en un servidor distinto.

API privada de catalogo personal. Version 0.3.0 con TypeScript, Fastify y MongoDB.
Proyecto independiente del NAS y de Aurora: no cambia PostgreSQL, ROMs, partidas,
caches, Samba ni la cadena de PS5. El runtime descarga desde Google Drive/rclone
o lee archivos preparados del Acer por SMB, guardando copias en un volumen
exclusivo local. No monta ni modifica originales. Las rutas Google se configuran
por consola en .local/console-sources.json; hay 20 bibliotecas activas para Drive.
PS4/PS5 siguen pendientes de origen y siete bibliotecas requieren mas espacio o
limite por archivo para comprobar descargas completas; ver el informe de consolas.

## Laboratorio local

Requisitos: Node.js 24, npm y Docker Desktop con contenedores Linux.

```sh
npm ci
npm run lab:init
npm run lab:up
npm run lab:test
npm run smoke
npm run docs:export
```

- Swagger: http://127.0.0.1:18861/docs/
- OpenAPI: http://127.0.0.1:18861/openapi.json
- Salud: http://127.0.0.1:18861/health/ready
- API: http://127.0.0.1:18861/api/v1

MongoDB no publica puertos. La API solo se publica en loopback. No se despliega
al Acer ni Internet. Proyecto Docker, red y volumen exclusivos: apiroms-lab.
Limites configurados: Mongo 768 MiB y API 256 MiB; no equivalen a consumo real.

## Autorizacion

`lab:init` crea claves aleatorias en `.local/`, sin imprimirlas ni reemplazarlas.
En Swagger, Authorize acepta el contenido de `.local/api-admin-key` o
`.local/api-device-key`. No compartir estos archivos ni pegarlos en chats.
El dispositivo solo lee el catalogo; la administracion requiere su propia clave.
Las credenciales de Mongo no son claves de API. La API no usa el usuario root.

El laboratorio empieza vacio intencionalmente. No hay semillas de juegos falsos.
Los fixtures se crean solo en apiroms_test durante las pruebas y se eliminan.
No es aun un sistema multiusuario ni un emparejamiento de consolas: esta base usa
un ownerId de instalacion y dos claves locales. Cada consulta/ref valida ese ownerId.

## Incluido

- 20 colecciones con validacion estricta MongoDB, indices y UUID.
- Catalogo publicado, busqueda literal, filtro por plataforma y cursores acotados.
- Administracion de metadatos con referencias verificadas y If-Match.
- Identidades legacy compatibles con SHA256(libraryId + '/' + fileId).
- Plan de importacion JSON sin escritura en Mongo ni lectura de ROMs.
- OpenAPI activo generado desde los mismos esquemas de las rutas.
- Pruebas reales con Mongo autenticado, no un simulador en memoria.
- Descargas desde recursos NAS preparados, con progreso persistente y SHA-256.
- Google Drive directo mediante rclone, ID y checksum comprobados, rutas por consola.
- Cache local acotada, cancelacion y exclusividad del worker con lease.

Login OAuth desde el panel y Aurora NO estan integrados en esta API.
Drive reutiliza una autorizacion backend privada; las descargas no escriben en
Google ni en el Acer como origen. La deteccion de archivos y los enriquecimientos
son tareas explicitas de servidor; no descargan ROMs de sitios de terceros.
Consultar `/api/v1/capabilities` para el alcance real.

## Documentacion

- [Modelo de datos](docs/MODELO.md)
- [Endpoints activos y previstos](docs/ENDPOINTS.md)
- [Reutilizacion del NAS](docs/REUTILIZACION.md)
- [Operacion, seguridad y pruebas](docs/OPERACION.md)
- [Resultados de verificacion](docs/VERIFICACION.md)
- [Descargas, progreso y verificacion NAS](docs/DESCARGAS-NAS.md)
- [Google Drive, rclone y rutas por consola](docs/GOOGLE-DRIVE-RCLONE.md)
- [Estado y pruebas de todas las consolas solicitadas](docs/CONSOLAS-DRIVE.md)
- [Decision MongoDB y licencia](docs/ADR-001-MONGODB.md)
- [OpenAPI generado](docs/openapi.json)
- [Validadores Mongo generados](docs/mongo-models.json)
- [Union manual reversible de juegos entre consolas](docs/UNION-ENTRE-CONSOLAS.md)

Para detener solo este laboratorio: `npm run lab:down`. Conserva su volumen.
El despliegue operativo y los temporizadores se administran en el Acer;
este repositorio no activa despliegues automaticamente al publicar un commit.
## Importacion real

El despliegue del Acer contiene 17.480 archivos en 65 plataformas al 14-12-2026,
con los alias conservados. Estos recuentos son una instantanea, no datos incluidos.
Consulta [la operacion y limites de la importacion](docs/IMPORTACION-NAS.md).
Las descargas del NAS y Google Drive estan conectadas; Aurora permanece sin cambios.
