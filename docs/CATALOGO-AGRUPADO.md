# Catalogo agrupado y mantenedor

El panel 0.5.0 muestra una ficha por juego y consola con varias ROMs.
Genesis y Mega Drive se consideran la misma familia. El selector permite
volver a la vista de todos los archivos.

## Identidad y seguridad

No se migran ni cambian games, releases, variants, artifacts, aliases, fuentes,
transferencias ni ROMs. La agrupacion es una proyeccion reversible. Los IDs
de archivos y todos los endpoints de descarga existentes permanecen iguales.
La nueva coleccion catalogEdits solo contiene ajustes editoriales por archivo.
El importador y worker de metadatos no escriben esta coleccion.

Se eliminan del titulo de agrupacion exclusivamente etiquetas conocidas de
region, idioma, revision y disco. Etiquetas desconocidas y mods permanecen
separados. Las coincidencias automaticas son por nombre, no una verificacion
del contenido. Los discos aparecen individualmente y no se fusionan fisicamente.
Un juego en dos consolas diferentes sigue separado (salvo Genesis/Mega Drive).

## API

- GET /api/v1/catalog/grouped: filtros y paginacion del catalogo existente;
  total cuenta fichas y files cuenta archivos; versionCount indica cuantas ROMs.
- GET /api/v1/catalog/grouped/:artifactId: ficha, versions, datos editoriales.
- POST /api/v1/admin/catalog-edits: crear ajuste (artifactId, separate,
  displayTitle, description, coverArtifactId, groupWithArtifactId).
- PATCH /api/v1/admin/catalog-edits/:id: editar con If-Match de la version actual.
- Los campos editoriales nullable se restauran a automatico enviando null.
- separate:true separa el archivo; false permite agrupacion de nuevo.

Las escrituras requieren clave de administrador, no la clave de lectura.
El panel solicita la clave al guardar y no la persiste. Las versiones usan
los endpoints /api/v1/downloads existentes y su verificacion SHA-256.
El idioma indicado en el nombre se muestra como no verificado.

## Panel

Editar ficha permite cambiar titulo, descripcion, elegir portada ya verificada
de sus versiones, buscar otro archivo de la consola para unir y separar el
archivo seleccionado. Restaurar automatico limpia el ajuste editorial.
No permite renombrar archivos fisicos, borrar ROMs ni editar rutas de origen.
Subida de portadas nuevas y escaneo automatico de nuevas ROMs quedan pendientes.

## Pruebas y despliegue

Pruebas de agrupacion y API en apiroms_test, nunca sobre las ROMs reales.
Antes del despliegue: respaldo Mongo, digest de IDs/aliases y registro de
transferencias activas. Solo se recrea el contenedor API si no hay transferencias.
La cola de metadatos sigue independiente. En Acer se guardaron
`backups/app-before-grouped.tar`, `backups/mongo-before-grouped.archive.gz` y
`backups/before-grouped-inventory.json` bajo `/home/dmoir/apiroms-data`.
La imagen anterior no pudo etiquetarse por capas faltantes en Docker; el tar
conserva el codigo, dist y dependencias de la aplicacion que estaba funcionando.
Para revertir, reconstruir API con el contenido anterior de ese tar en una
carpeta separada. No restaurar Mongo para revertir solo la interfaz: la coleccion
editorial puede conservarse y no altera las fuentes ni las transferencias.

Validacion inicial en Acer: 12.594 archivos -> 12.048 fichas; 55 pruebas
correctas en apiroms_test, comprobacion de UI real en escritorio y movil.
Las nueve colecciones protegidas conservaron sus huellas antes/despues.
