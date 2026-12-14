# Importacion revisada de consolas de Google Drive

Fecha: 2026-12-09. Ejecucion y datos: Acer, /home/dmoir/apiroms-server y /home/dmoir/apiroms-data.

## Alcance

Se publicaron 4.333 archivos de 23 plataformas mediante importacion aditiva. Se conservaron los identificadores anteriores, las descargas y los campos editoriales. No se escribio en Drive ni se modificaron Aurora, ROMs o partidas. La autorizacion de Drive sigue siendo de solo lectura.

El catalogo publicado queda en 16.927 archivos, frente a 12.594 anteriores. No son necesariamente juegos unicos: las variantes regionales conservan sus identidades.

## Rutas comprobadas

Todas las rutas parten de cloud:Emulation/ROMs/. Se resolvio cada carpeta por su ID real de Drive, rechazando carpetas ambiguas. El manifiesto guarda el ID de carpeta y la ruta relativa; no duplica Emulation/ROMs al descargar.

| Ruta relativa | Plataforma | Archivos publicados |
| --- | --- | ---: |
| Nintendo/Virtualboy | Virtual Boy | 25 |
| Otros/Gx4000 | GX4000 | 20 |
| Otros/Intellivision | Intellivision | 156 |
| Otros/MAME | MAME | 1319 |
| Otros/MSX2 | MSX2 | 200 |
| Otros/Ngpc | Neo Geo Pocket Color | 88 |
| Otros/Openbor | OpenBOR | 155 |
| Otros/PcEngine | PC Engine | 287 |
| Otros/Pcenginecd | PC Engine CD | 40 |
| Otros/Pico8 | PICO-8 | 44 |
| Otros/Supergrafx | SuperGrafx | 5 |
| Otros/Vectrex | Vectrex | 26 |
| Otros/WonderSwan | WonderSwan | 42 |
| Otros/WonderSwanColor | WonderSwan Color | 29 |
| Otros/X68000 | Sharp X68000 | 1068 |
| Otros/ZX81 | ZX81 | 20 |
| Otros/Zxspectrum | ZX Spectrum | 329 |
| Otros/odyssey2 | Odyssey 2 | 3 |
| Sega/Gamegear | Game Gear | 292 |
| Sega/Model 2 | Sega Model 2 | 19 |
| Sega/Model 3 | Sega Model 3 | 22 |
| Sega/Saturn | Sega Saturn | 79 |
| Sega/Sg1000 | SG-1000 | 65 |

Virtual Boy reutiliza la plataforma existente; no se creo una segunda categoria. El importador automatico contempla esta reutilizacion para bibliotecas drive-*.

## Filtros y pendientes

- 112 archivos fuera de los formatos aprobados: guardados, configuraciones, listas y formatos ajenos a la carpeta. No se borraron ni movieron. Entre ellos hay 12 WSC dentro de WonderSwan: no se reasignan sin revisar.
- Tres copias con igual MD5 y tamano dentro de una plataforma se dejaron fuera para no publicar dos veces el mismo contenido. El informe conserva ambas identidades de Drive.
- Cuatro paquetes de sistema de MAME se dejaron sin publicar: konamigx.zip, neogeo.zip, neogeo (3).zip y skns.zip. Sus registros de revision y sus archivos se conservan; no hay descargas asociadas.
- Carpetas pendientes completas: Microsoft/Windows, Otros/Scvumm, Sega/Sega32x, Sony/ps4 y Sony/ps5. Contienen archivos sin inspeccionar, mezcla de plataformas o paquetes que requieren clasificacion.
- Los ZIP y otros archivos se clasificaron por metadatos y formato; esto no certifica su contenido, idioma ni funcionamiento en un emulador.

## Verificacion y operacion

- Pruebas unitarias de la politica de formatos y filtros: 3.
- Suite de API en base separada apiroms_test: 62 pruebas, incluyendo reutilizacion de consola e idempotencia.
- Verificacion de los documentos anteriores mediante sus IDs y hashes: sin cambios.
- Verificacion de las 23 rutas mediante stat de una muestra por consola: ID de archivo, tamano y MD5 frente al manifiesto.
- Comprobacion HTTP autenticada de resumen, catalogo agrupado y ficha de una muestra por consola.
- Sin descarga de ROMs durante esta importacion; no se afirma una prueba de ejecucion o descarga completa.
- Solo se recreo el servicio API de apiRoms para cargar la configuracion. No se reiniciaron otros servicios.

La deteccion automatica permanece deshabilitada, como se dejo durante la revision. No se reanudo el enriquecimiento ni se ampliaron los limites de descarga o cache. El limite global de nuevas altas del escaner existente debe revisarse antes de reactivarlo sobre este inventario ampliado.

## Informes y respaldo

En /home/dmoir/apiroms-data/reviews/new-consoles-2026-12-09/:

- plan.json: seleccion por consola, rutas e IDs reales, fuentes, exclusiones y pendientes.
- verified.json: comprobaciones de rutas y API posteriores a la publicacion.
- applied.json: registro historico de la primera insercion (4.337), antes de dejar cuatro paquetes de sistema sin publicar; verified.json contiene el resultado final (4.333).
- protected-before.json: IDs y hashes del inventario anterior.
- before-nas-real.json, before-console-sources.json y before-drive-sources.json: configuracion previa.
- mongo-before.archive.gz: respaldo Mongo previo a importar.
- system-packages-before.json: metadatos de los cuatro paquetes que se dejaron pendientes.

Imagen anterior conservada: apiroms-server-api:before-reviewed-consoles-20261209. Los informes y secretos permanecen en el Acer; no contienen credenciales en este documento. Cualquier restauracion de Mongo o reactivacion del escaner requiere una decision separada para no sobreescribir cambios posteriores.
