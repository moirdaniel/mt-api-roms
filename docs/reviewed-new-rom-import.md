# Importacion aditiva de archivos nuevos

El script import-new-drive-roms.mjs requiere DISCOVERY_DATA_ROOT=/scan-data y
modo explicito plan o apply. Usa el mismo lock de descubrimiento de Drive.
Solo lista metadatos; no descarga ni modifica el contenido de las ROMs.

Plan vuelve a verificar las rutas habilitadas y aplica las reglas de formatos,
archivos auxiliares y BIOS existentes. No cambia rutas configuradas.
En PSX, solo un checksum MD5 valido mas el mismo tamano permite dejar un archivo
como duplicado pendiente. Sin checksum no se deduplica por tamano o por nombre.
Dos revisiones de contenido distinto conservan sus identificadores separados.

Apply verifica los hashes de snapshot, fuentes y configuracion del plan antes
de escribir. No se ejecuta con descargas activas. Guarda snapshot, fuentes e
inventario protegido en reviews/new-roms-20261214. Las inserciones usan
applyImport con setOnInsert, conservando identidades y ediciones existentes.
Tras insertar se verifican los registros previos de once colecciones.

El manifiesto de fuentes se amplia sin reemplazar ubicaciones anteriores.
Los identificadores nuevos se anuncian en discovered.json para priorizar los
metadatos. Los dudosos quedan en plan.json sin borrar ni mover su archivo.
No se usa el descubridor antiguo con el limite global de 15.000.

Prueba focalizada: scripts/test-review-new-roms.mjs.

## Resultado del 14-12-2026

Se revisaron 212 candidatos. Los ocho de PSX coinciden por tamano y MD5 con
archivos ya catalogados, por lo que quedaron pendientes sin borrar sus originales.
Se importaron 204: Xbox 149, Wii U 36, Xbox 360 10, Neo Geo 7, OpenBOR 1 y
ZX Spectrum 1. El catalogo paso de 17.480 a 17.684 archivos en 65 plataformas.
Los registros anteriores de las once colecciones protegidas conservaron su hash.
Las descargas grandes siguen sujetas a sus presupuestos y limites: aparecer
en el catalogo no significa que se haya descargado o probado la ROM.
Se iniciaron las tareas existentes de nombres, portadas y descripciones.
