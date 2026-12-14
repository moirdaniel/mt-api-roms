# Portadas arcade mediante DAT oficial

## Fuente y correspondencia

Fuente adicional: https://github.com/libretro/libretro-database/blob/master/metadat/fbneo-split/FBNeo%20-%20Arcade%20Games.dat . La copia del Acer contiene 7718 correspondencias entre nombre ZIP del set y titulo oficial usado en metadatos FBNeo. Su URL, fecha y SHA-256 se guardan en `.local/provider-indices/fbneo-names.json`; la copia original queda como `fbneo-names.source.dat`.

El formato ClrMamePro se procesa con un lector estructurado de tokens y grupos, limitado en bytes, numero de tokens y profundidad. No ejecuta datos ni extrae campos con una expresion regular global. Se descartan ZIPs con rutas, campos de identidad duplicados y nombres cortos asociados a titulos contradictorios.

El nuevo enlace es exclusivo para FBNeo y archivos ZIP: nombre corto exacto del inventario -> titulo exacto del DAT -> portada del indice de la misma consola. No se aplican correspondencias FBNeo a Neo Geo, Naomi u otros sistemas por suposicion. La busqueda directa anterior tiene prioridad. No se cambia el nombre de la ROM, el titulo del catalogo ni sus identificadores.

La auditoria inicial detecto 572 candidatos entre 797 entradas FBNeo pendientes. Son asociaciones de referencia por nombre de set, no verificacion del contenido del ZIP. El worker no lee ROMs ni compara sus hashes con el DAT. La asociacion nueva registra `matchedTitle`, `nameSource` y evidencia `official-dat-shortname-*`, ademas de la procedencia y hash de la imagen de Libretro.

## Descarga y limites

La imagen sigue viniendo de los indices de miniaturas Libretro, con revision fijada, blob Git comprobado, alias resueltos solo en el mismo indice, PNG valido, decodificacion acotada y optimizacion. Se mantienen el intervalo, cooldown y Retry-After del solicitador, el maximo de 12 portadas por lote, el presupuesto total y la reserva de disco. No se amplian limites para terminar un lote.

La lista permitida de proveedores agrega exclusivamente la ruta DAT citada, sin permitir repositorios o archivos arbitrarios. La cola continua solo con portadas; las descripciones siguen pausadas. No se modifica Aurora, Samba, las ROMs, las partidas, el inventario ni las transferencias.

## Pruebas y respaldo

En Acer: `node scripts/test-arcade-dat.mjs`, `node scripts/test-provider-arcade.mjs`, y las pruebas anteriores de correspondencias, alias, regiones y proveedores. `scripts/audit-cover-candidates.mjs` comparte exactamente el mismo comparador DAT que el descargador.

Preparacion de la fuente: `node scripts/refresh-arcade-names.mjs`. Los procesos normales leen la copia local; no vuelven a descargar el DAT en cada lote.

Respaldo de codigo, manifests e inventario: `.local/backups/arcade-dat/`. Al revertir, esperar a que termine el worker y recuperar solo codigo; no restaurar manifests antiguos ni perder portadas nuevas. La interfaz y la API no requieren reinicio para mostrar las asociaciones incorporadas.
