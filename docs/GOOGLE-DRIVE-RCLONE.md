# Google Drive por consola - apiRoms 0.3.0

## Estado probado

Estado ampliado: 20 bibliotecas activas y 5735 ubicaciones, con diez descargas
nuevas completas y siete limitadas por tamaño. PS4/PS5 pendientes de encontrar su
origen. Consultar [CONSOLAS-DRIVE.md](CONSOLAS-DRIVE.md) para los resultados por
consola y las limitaciones; lo siguiente conserva el detalle de las primeras fases.

En el laboratorio local se activo un conector directo a Google Drive mediante
rclone 1.76.0 (paquete del repositorio Alpine de la imagen). El NAS continua como
fuente alternativa, con sus recursos y manifiesto sin modificar.

Estan habilitados NES (923 archivos), SNES (471) y Genesis (918): 2312 ubicaciones
de ROMs indexadas por ID. En Genesis se listaron 925 archivos y se excluyeron
correctamente 3 metadatos (.txt/.xml) y 4 partidas (.srm/.sav), sin modificarlos.
Las entradas NES y SNES se conservaron completas y sin cambios. El NAS permanece
disponible para sus recursos actuales.
Esos son los recuentos de las primeras tres consolas; ahora tambien estan activas
las bibliotecas del informe ampliado. No se descargan todas las ROMs al indexar.

Prueba real: Super Mario Bros. 3 (ESP-Wave).nes, 393232 bytes, transferido por
Google Drive -> rclone -> cache local -> HTTP. Tamaño y MD5 coinciden con Drive;
SHA-256 de la copia y del cliente:
`966e7cfb36aebfc8f8680b5cd1d2c7633564cf55d998b51fad7a146a3ed2acec`.
El nombre ESP es informacion heredada del archivo, no una prueba de idioma jugable.

Prueba SNES: Super Mario Kart (ESP-CHIP).sfc, 786432 bytes, descargado directamente
desde Google Drive con progreso queued -> downloading -> ready. Se comprobaron
MD5 de Drive, tamaño y SHA-256 del contenido recibido por HTTP:
`b6c2e9e45286e3eb8dfe71dc29f62f43fc441546cf8b97f1bdca455b42767b96`.
No se uso una copia previamente descargada en apiRoms para esta prueba.

Prueba Genesis: Sonic The Hedgehog III.zip, 1283480 bytes, descargado directamente
desde Drive con progreso queued -> downloading -> ready. Tamaño y MD5 coinciden
con Drive, y el SHA-256 de cache y cliente HTTP es:
`ced0f71d0f727326c267ba14bc2870300652a5890240e60d1389a9b14e9cb4c0`.
Se verifico la transferencia del ZIP, no su ejecucion, idioma ni extraccion.

Aurora, partidas, ROMs originales, montajes y configuracion del NAS no se modifican.
No hay despliegue en la PS5 ni conexion nueva desde Aurora en esta etapa.

## Rutas configurables, no incrustadas en el codigo

Archivo privado: `.local/console-sources.json`. Su ubicacion dentro del contenedor
se define con CONSOLE_SOURCES_FILE. Plantilla sin datos privados:
`deploy/console-sources.example.json`.

```json
{
  "version": 1,
  "consoles": [
    {
      "key": "nes",
      "enabled": true,
      "libraryId": "ID_EXISTENTE_DE_BIBLIOTECA",
      "roots": [
        {
          "remote": "cloud",
          "rootFolderId": "ID_CARPETA_NES_EN_DRIVE",
          "path": "",
          "recursive": true
        }
      ]
    }
  ]
}
```

- key identifica la consola en la configuracion del conector.
- enabled activa/desactiva las ubicaciones Google de esa consola. No borra juegos,
  cache ni biblioteca y no deshabilita las fuentes NAS existentes. La visibilidad
  global del catalogo sigue controlada por platforms.enabled y published.
- libraryId debe conservar el ID original de la biblioteca importada. NO renombrarlo
  ni generar uno nuevo al cambiar una carpeta: forma parte de la identidad heredada.
- remote es el nombre del perfil privado de rclone; no contiene credenciales.
- rootFolderId es el ID de la carpeta base de Drive, no su nombre ni una URL.
- path es una subruta relativa dentro de esa carpeta. Vacio significa la propia
  carpeta base. No escribir de nuevo Emulation/Roms/nes si rootFolderId ya es NES.
- recursive incluye subcarpetas. Hasta 8 raices por consola y 64 consolas.

Alternativa: si rootFolderId apunta a la raiz de Drive, path puede ser
`Emulation/Roms/nes`. Si apunta a Emulation/Roms, usar `nes`. Se pueden agregar
varias entradas en roots, incluso perfiles diferentes previamente autorizados.
No se admiten rutas absolutas, traversal ni protocolos incrustados en remote.

## Actualizar por etapas

1. Modificar solo la consola deseada en .local/console-sources.json.
2. Guardar el archivo y ejecutar el indexador de metadatos.
3. Revisar .local/gdrive-index-report.json: consolas, raices, incluidos y omitidos.
4. Recrear solo la API para cargar el manifiesto/configuracion nuevos.

```powershell
npm run drive:index
docker compose -p apiroms-lab up -d --force-recreate --wait api
npm run drive:smoke
npm run drive:smoke -- snes
npm run drive:smoke -- genesis
```

La recreacion es obligatoria; no hay recarga en caliente. Si hay una copia activa,
dejarla terminar primero: el cierre seguro interrumpe parciales, nunca originales.
El indexador publica atomicamente el manifiesto al terminar correctamente. Si
falla la consulta a Drive, conserva el manifiesto anterior y no escribe en Google.

NES, SNES y Genesis ya tienen enabled=true y sus propias carpetas. Para sumar
otra consola, conservar su libraryId, configurar roots y habilitarla. drive:smoke
acepta la consola como argumento (nes por defecto); elige un archivo real aun no
cacheado en apiRoms y verifica que la transferencia provenga de Drive. La prueba
usa archivos menores de 2 MiB para NES y 8 MiB para las otras consolas. No es un
descargador masivo ni prueba automaticamente todas las consolas habilitadas.

## Conservacion de IDs y duplicados

El indexador cruza libraryId + ID real de Google con la instantanea de metadatos
ya importada. Mantiene exactamente el alias SHA256(libraryId + '/' + fileId) y el
UUID del artefacto. No vuelve a importar juegos ni altera los 12594 IDs del catalogo.

No empareja por nombre. Omite IDs desconocidos, cambios de tamaño, archivos sin
checksum y rutas ambiguas con nombres duplicados. Las subcarpetas y nombres se
usan para localizar, pero el ID y checksum se comprueban antes de descargar.
Un archivo nuevo o una copia con otro ID requiere una importacion de catalogo
explicita posterior; cambiar la ruta no crea juegos nuevos silenciosamente.

La instantanea local .local/nas-real.json es solo metadatos de referencia. Una
vez configurado Drive, la descarga no requiere que Samba o el Acer respondan.
No hace consultas al NAS durante una transferencia Google.

## Seleccion y verificacion

Se mantienen los endpoints de DESCARGAS-NAS.md y se agregan estos campos:
- availability.preferredSource: gdrive, nas o null.
- availability.sources: proveedores actualmente configurados para el artefacto.
- job.sourceProvider: gdrive, nas o unknown si su fuente ya no esta configurada.

Drive tiene prioridad cuando esta habilitado. Una copia lista del NAS puede
reutilizarse si sus checksums prueban que es el mismo contenido. No se reutiliza
una version anterior solo porque el artifactId o el tamaño coincidan.
Las tareas NAS ya encoladas conservan su fuente fijada por fingerprint.

rclone primero consulta metadatos del archivo y compara ID, tamaño y MD5. Despues
usa cat a stdout; no hay mount, sync, move, delete, copy remoto ni Remote Control.
El motor existente conserva contrapresion, progreso, cancelacion, cuota y reserva.
Verifica el parcial mediante una segunda lectura y calcula SHA-256; solo entonces
publica la copia y permite GET content. Se vuelve a verificar SHA-256 al servirla.

Si Google cambia el archivo, falla cerrado con source_changed o checksum_mismatch.
Si no responde, gdrive_unavailable. No cambia automaticamente al NAS a mitad de
una transferencia: no se mezclan bytes ni versiones de distintas fuentes.
Para usar exclusivamente NAS en una consola, desactivar su entrada Google y
recrear api. Las solicitudes nuevas vuelven a usar las fuentes NAS conservadas.
Las claves idempotentes anteriores siguen ligadas a su resultado original.

## Credenciales y permisos

Se reutilizo la autorizacion Drive existente mediante una copia privada e
independiente del archivo, sin modificar la configuracion usada en el Acer.
Su scope configurado es drive.readonly. La copia local no es un consentimiento
OAuth nuevo ni un permiso revocable de forma independiente; comparte la concesion
existente. Una nueva instalacion debe autorizar su propia cuenta con rclone.

RCLONE_CONFIG_FILE apunta a /private/rclone/rclone.conf, montado desde
.local/rclone/. Es el unico directorio de credenciales writable: permite renovar
el access token sin escribir la configuracion original del NAS. En Windows se
comprobo ACL limitada al usuario actual y SYSTEM. En Linux usar directorio 0700,
archivo 0600 y el UID del proceso. Todo .local esta excluido de Git y de la imagen.

No pegar el contenido en tickets, logs o Swagger. No existe endpoint para obtenerlo.
El servidor ejecuta argumentos fijos sin shell; los clientes solo envian artifactId
e idempotencyKey, nunca una ruta, URL, remote, comando o credencial.
No se expone rclone rcd ni se agrega un puerto publico.

Los helpers bootstrap-rclone.mjs y bootstrap-console-paths.mjs son solo para esta
migracion inicial desde Acer, mediante SSH autorizado. No son necesarios durante
la operacion normal. No sobrescriben configuraciones ya personalizadas.

## Limites y evidencia

Se conservan 1 GiB de cache, reserva de 512 MiB, limite de 256 MiB por archivo,
una copia activa y hasta 20 tareas pendientes/activas. rclone usa buffer 1 MiB,
un checker/transfer y limite de 2 solicitudes por segundo. No se necesita Redis.
El indexador admite hasta 25000 ubicaciones por ejecucion; habilitar por etapas
si se alcanza el limite. Un fallo de indexacion no sustituye el manifiesto anterior.
El limite inicial es deliberado para las primeras consolas, no suficiente para
la mayoria de discos Wii/PS2. Los archivos grandes se rechazan, no se truncan.

Evidencias privadas: gdrive-index-report.json, gdrive-download-smoke.json,
gdrive-download-smoke-snes.json,
gdrive-download-smoke-genesis.json y genesis-omitted-audit.json,
catalog-after-downloads.json y las copias de pruebas en .local/download-smoke/.
Los originales no se borran. Las pruebas automatizadas de fallos usan fixtures
locales desechables en apiroms_test, no modifican ROMs ni credenciales de Google.

Fuentes oficiales del comportamiento de rclone:
- https://rclone.org/drive/
- https://rclone.org/commands/rclone_lsjson/
- https://rclone.org/commands/rclone_cat/
