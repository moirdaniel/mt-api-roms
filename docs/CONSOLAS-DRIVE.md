# Consolas de Google Drive: configuracion y pruebas

Estado verificado el 2026-12-05 en el laboratorio local apiroms-lab.
Se conservaron NES, SNES, Genesis y el NAS y se habilitaron 17 bibliotecas nuevas.
Hay 20 bibliotecas configuradas, 5735 ubicaciones de archivos y 12594 identidades
del catalogo original sin cambios. Configuracion: .local/console-sources.json.

No se afirma que todas las consolas sean emulables en PS5. Estas pruebas validan
la transferencia de archivos propios, no su ejecucion, idioma ni compatibilidad.

## Resultado por consola

| Consola | Archivos Drive | Prueba de descarga |
| --- | ---: | --- |
| NES | 923 | Conservada; copia anterior comprobada nuevamente |
| SNES | 471 | Conservada; copia anterior comprobada nuevamente |
| Sega Genesis | 918 | Conservada; copia anterior comprobada nuevamente |
| Nintendo 64 | 591 | Completa: ZIP, 221669 bytes |
| GameCube | 449 | Completa: Pac-Man Vs, RVZ, 52943452 bytes |
| Wii | 383 | Completa: Anubis II, RVZ, 52571092 bytes |
| Game Boy | 685 | Completa: Serpent, ZIP, 20733 bytes |
| Game Boy Advance | 405 | Completa: archivo bonus GBA, 59396 bytes |
| Nintendo 3DS | 100 | Completa: Bust-A-Move Universe, 67597824 bytes |
| Nintendo DS | 486 | Completa: Crazy Machines, 7z, 1594240 bytes |
| PlayStation / PSX | 4 | Bloqueo de tamaño verificado: minimo CHD 311497536 bytes |
| PlayStation 2 | 82 | Completa: Marvel vs Capcom 2, ISO, 209393664 bytes |
| PlayStation 3 | 3 | Bloqueo de tamaño verificado: minimo ISO 18045796352 bytes |
| PlayStation 4 | Sin biblioteca | No encontrada en las rutas revisadas; no configurada |
| PlayStation 5 | Sin biblioteca | No encontrada en las rutas revisadas; no configurada |
| Neo Geo | 117 | Completa: neogeo.zip, 1416625 bytes |
| Dreamcast | 97 | Completa: Namco Museum, CHD, 13976296 bytes |
| Switch 1 | 2 | Bloqueo de tamaño verificado: minimo NSP 985948750 bytes |
| Switch 2 (etiqueta heredada) | 1 | Bloqueo de tamaño verificado: NUP 25622267860 bytes |
| Wii U | 4 | Bloqueo de tamaño verificado: minimo WUX 2981330944 bytes |
| Xbox | 10 | Bloqueo de tamaño verificado: minimo ISO 395853824 bytes |
| Xbox 360 | 4 | Bloqueo de tamaño verificado: minimo ISO 7572881408 bytes |

Las diez descargas nuevas pasaron Google Drive -> rclone -> cache -> cliente HTTP,
con tamaño y MD5 de referencia coincidentes, SHA-256 de la copia y del cliente,
sourceProvider=gdrive y progreso persistente hasta ready=100%. Los archivos grandes
permitieron observar avances intermedios y la fase verifying antes de publicar.
Se verificaron 399794991 bytes nuevos en total, conservando las copias de pruebas.

Las muestras se seleccionaron por formato y tamaño para no llenar el disco.
GameBooster 64 y el bonus GBA son archivos auxiliares, y neogeo.zip no se presenta
como un juego comercial validado. No se descomprimieron los archivos ni se inicio
ningun emulador. Una transferencia correcta no demuestra que el archivo sea jugable.

## Limites: siete descargas grandes pendientes

Se conservan las protecciones del laboratorio: 256 MiB por archivo, cache total
de 1 GiB y reserva de 512 MiB. No se elevaron limites ni se borraron copias para
forzar las pruebas. El plan tambien limita las pruebas segun el espacio fisico de
Windows, teniendo en cuenta la copia en Docker y la copia del cliente.

Para PS1, PS3, Switch 1/2, Wii U, Xbox y Xbox 360 se comprobaron los metadatos y
el rechazo real HTTP 413/file_too_large. No se leyeron ni verificaron sus archivos
completos. No deben figurar como descargas completas aprobadas. Hay que asignar
almacenamiento suficiente y revisar la politica antes de probarlas integralmente.

El NUP se conserva con la identidad y etiqueta recibidas del NAS; no se ha
verificado que sea un juego de Switch 2 ni su compatibilidad con un emulador.

## PS4 y PS5 pendientes de origen

La consulta de bibliotecas del NAS no encontro PlayStation 4/5. La comprobacion
de carpetas en Drive encontro Emulation/Roms, pero no carpetas con nombres
convencionales PS4, PS5 o PlayStation 4/5 dentro de ella. No se exploro el contenido
de carpetas ajenas a esa ruta ni se inventaron IDs o juegos.

Para continuarlas se necesitan las rutas reales y una importacion explicita de
metadatos. Si los archivos estan en otro lugar, registrar ese origen conservando
los identificadores existentes, no crear placeholders que parezcan operativos.

## Omisiones y nombres especiales

Se omitieron solo 11 registros del indice actual: 7 metadatos (.txt/.xml) y 4
partidas (.srm/.sav), sin modificarlos ni descargar sus contenidos. Se conservaron
los archivos originales. Las dos omisiones iniciales de 3DS se corrigieron:
eran nombres con dos puntos. Ahora se validan como nombres literales de Drive,
sin shell ni cambios en los originales; el destino local sigue siendo un UUID.
Se comprobaron por rclone stat sus IDs, tamaños y MD5 sin descargar esos dos discos.

## Repetir las pruebas

```powershell
npm run build
npm run drive:index
docker compose -p apiroms-lab up -d --force-recreate --wait api
node scripts/smoke-requested-consoles.mjs
npm run lab:test
node scripts/check-catalog-integrity.mjs
npm run smoke
```

Antes de recrear api, comprobar que no haya transferencias activas. La prueba por
lotes elige muestras nuevas no cacheadas y conserva las anteriores, por lo que
repetirla consume mas espacio. No ejecutarla como sincronizacion masiva. El helper
enable-requested-consoles.mjs es de aprovisionamiento inicial y rechaza sobrescribir
consolas ya configuradas; no se usa para actualizar carpetas existentes.

La lista de formatos del plan de pruebas excluye partidas y texto. El indice sigue
vinculado a los IDs de archivos ya importados, sin agrupar por nombre ni crear
entradas nuevas silenciosamente. No modifica las bibliotecas no solicitadas.

## Evidencia y conservacion

Reportes privados en .local:
- multiconsole-configuration.json: bibliotecas nuevas y faltantes.
- gdrive-index-report.json: recuentos por consola y raices examinadas.
- multiconsole-download-results.json: muestras, progreso, hashes y bloqueos.
- missing-console-folders.json: comprobacion de las rutas PS4/PS5.
- multiconsole-preservation.json y multiconsole-final-preservation.json.
- catalog-after-downloads.json: huella conjunta de alias y destinos.
- console-sources-before-multiconsole.json y gdrive-sources-before-multiconsole.json.
- nas-sources-before-multiconsole.json: respaldo del manifiesto NAS conservado.

Las entradas NES/SNES/Genesis y su configuracion se compararon completas contra
el respaldo anterior. El manifiesto NAS es identico byte a byte. Tambien se
entregaron nuevamente sus copias anteriores por HTTP y se comprobaron sus hashes.
Los 12594 alias mantienen la huella conjunta
2492104733e8f29c1344054456556a9859504f3a01a935eddf9eea5672e21c53.

Aurora, configuracion y servicios del NAS, partidas, ROMs originales y cadena de
PS5 permanecen sin cambios. No se instalo nada en la consola ni en el Tarro.
