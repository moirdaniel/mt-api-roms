# apiRoms en Acer

Panel: http://100.84.14.87:18861/catalog/ (requiere Tailscale).

API y MongoDB ahora están en `acer-aws`, separados del NAS y Aurora. No hay publicación en Internet ni cambios en Cloudflare, Samba, las consolas o las ROMs originales.

## Carpetas

| Ruta | Contenido |
| --- | --- |
| `/home/dmoir/apiroms-server` | Código, Dockerfile y `compose.server.yml` |
| `/home/dmoir/apiroms-data/mongo` | Base MongoDB, sin puerto publicado |
| `/home/dmoir/apiroms-data/catalog-media` | Portadas PNG, manifiesto con hashes, descripciones, índice de carpetas Switch y progreso |
| `/home/dmoir/apiroms-data/downloads` | Copias verificadas que ya estaban en la caché local |
| `/home/dmoir/apiroms-data/rclone` | Configuración privada de las nubes |
| `/home/dmoir/apiroms-data/secrets` | Credenciales y manifiestos de fuentes, nunca en Git |
| `/home/dmoir/apiroms-data/backups` | `migration.archive.gz`, respaldo del catálogo antes del traslado |
| `/home/dmoir/apiroms-data/logs` | Resultados de pruebas y procesos |

El directorio de datos y el de secretos son privados (0700). Los tres archivos que lee MongoDB tienen permiso de lectura dentro de su contenedor; el directorio padre impide acceso de otros usuarios del host. No se comparten estas carpetas por Samba.

## Operación

```sh
cd /home/dmoir/apiroms-server
docker compose -f compose.server.yml ps
docker compose -f compose.server.yml logs --tail 80 api
docker compose -f compose.server.yml stop
docker compose -f compose.server.yml up -d --wait
```

Las dos aplicaciones tienen `restart: unless-stopped`. API: 256 MiB; MongoDB: 768 MiB, con caché WiredTiger de 256 MiB. Caché de descargas: 1 GiB, reserva de disco de 2 GiB y límite de 256 MiB por archivo. No se ampliaron las descargas grandes ni se ejecutaron instalaciones en consolas.

El origen web permitido es únicamente `http://100.84.14.87:18861`, además del localhost interno para comprobaciones. El login conserva las claves existentes y la protección contra peticiones de otro origen. La URL HTTP viaja dentro de la VPN cifrada; no se autoriza publicarla sin una revisión HTTPS, autenticación y licencias.

Desde el PC, `node scripts/open-catalog.mjs` detecta la migración y abre una sesión en el Acer sin mostrar la clave. La copia local de código y datos se conserva. Para volver temporalmente al laboratorio: detener primero el servidor para evitar dos trabajadores y ejecutar `docker compose -p apiroms-lab up -d` en el repositorio local. No utilizar `down -v` ni borrar los datos.

Actualización tras autorizar la limpieza local: `node scripts/open-catalog.mjs` usa por defecto SSH al Acer para generar un acceso de un solo uso, sin guardar claves de API ni datos en Windows. Requiere Node y acceso SSH por Tailscale, pero no `node_modules`. Para reconstruir un laboratorio nuevo se necesita `npm ci`, `npm run lab:init` y configurar de nuevo sus fuentes; no se debe arrancar esperando los antiguos datos locales, que fueron autorizados para eliminación.

## Estado y verificaciones

Traslado inicial: 12.594 archivos, 44 registros de plataforma (43 tarjetas al agrupar Genesis/Mega Drive), 2.527 portadas. Identificadores: `2492104733e8f29c1344054456556a9859504f3a01a935eddf9eea5672e21c53`. Se verificaron todas las imágenes por SHA-256 y 11 copias pequeñas de la caché. Los informes locales están en `.local/acer-migration.json` y `.local/acer-verification.json`.

Las descripciones siguen pendientes: Wikimedia limitó las primeras consultas. El proceso se detuvo sin inventar textos ni reintentar continuamente. GameTDB no se importa al panel porque su base exige permiso para usarla en una web. El progreso por consola distingue cobertura real y pendientes, no promete el 100 %.

`scripts/migrate-acer.mjs` es una migración inicial, no un sincronizador: no debe repetirse sobre una base ya restaurada. El código del PC se conserva para desarrollo; desplegar nuevas versiones no debe sobrescribir los secretos, MongoDB ni el directorio de medios.

## Carga de portadas en el servidor

El código tiene un enlace privado `.local` hacia el directorio de datos para las herramientas de operación. El plan y la instantánea del catálogo también se conservaron allí. El proceso de portadas puede usar los archivos ya existentes en el Acer **solo en lectura**, sin editar el trabajador de Aurora:

```sh
cd /home/dmoir/apiroms-server
APIROMS_ARTWORK_LOCAL_ROOT=/home/dmoir/aurora-artwork-worker/output/real-catalog \
APIROMS_COVER_BUDGET_BYTES=536870912 \
APIROMS_RESERVE_BYTES=2147483648 \
node scripts/enrich-catalog.mjs --description-limit=0
```

El lote continúa desde su manifiesto, omite imágenes existentes y valida el SHA-256 del archivo de origen antes de crear su copia optimizada. Tiene un límite de 512 MiB y reserva 2 GiB de disco. La API recarga el manifiesto y el panel muestra el progreso por consola sin reiniciar servicios.

`--description-limit=0` evita volver a consultar Wikimedia durante la migración. No se intenta evitar sus límites de uso. Reanudar descripciones requiere respetar el plazo del proveedor y ajustar la cadencia antes de otro lote.

La base sigue limitada a `apiroms_lab` y `apiroms_test`: el nombre histórico lab se conserva para no migrar identidades, roles o contratos junto con el servidor. No implica que la nueva instancia sea pública ni habilita otras bases.

## Cierre de la migración

El 5 de diciembre de 2026 terminaron 51 pruebas en el Acer y la comprobación en Edge de escritorio/móvil por VPN. Los contenedores `apiroms-lab-api-1` y `apiroms-lab-mongo-1` de Windows quedaron detenidos, no eliminados; sus volúmenes y la copia de medios permanecen como respaldo.

El lote de portadas terminó en **5.094 asociaciones confirmadas**, 317.025.922 bytes de imágenes, conservando intactas las 2.527 portadas trasladadas al principio. Las restantes entradas no se rellenan con coincidencias dudosas. Las descripciones continúan pendientes y no se hicieron consultas nuevas a Wikimedia en el Acer.

Se creó `/home/dmoir/apiroms-data/backups/catalog-media-20261205.tar.gz`, con los medios, manifiestos, progreso y plan de importación. El archivo MongoDB previo sigue en la misma carpeta. El archivo de medios no respalda el directorio MongoDB activo: para la base se utiliza el archivo de `mongodump`, no una copia de sus archivos abiertos. Los informes del servidor están en `logs/media-verification.json` y el marcador `.migration-complete` del código evita repetir por accidente la migración inicial.

Estos datos aún no están publicados a Internet. Antes de publicar: permisos/licencias de imágenes y textos, HTTPS, autenticación de usuarios, cuotas, restauración probada y respaldo periódico. No incluir `secrets`, `rclone`, `.local` ni volúmenes de MongoDB en Git o una imagen Docker pública.
