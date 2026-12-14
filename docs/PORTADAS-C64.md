# Portadas Commodore 64

Se incorpora el repositorio oficial `libretro-thumbnails/Commodore_-_64`, confirmado en https://github.com/libretro-thumbnails/libretro-thumbnails/blob/master/.gitmodules . Se reconocen los nombres de inventario `Comodore 64` y `Commodore 64`. `C20` no se asocia por suposicion a otro sistema.

El indice recursivo completo supera el limite de respuesta existente. `scripts/refresh-c64-cover-index.mjs` consulta primero el arbol raiz y luego solo su carpeta Named_Boxarts, sin aumentar el limite de 8 MiB ni omitir la comprobacion de truncamiento. Conserva la revision raiz y comprueba el SHA del subarbol antes de guardar atomicamente un indice local en el Acer. El indice tiene 2886 entradas de portadas.

La lista permitida de GitHub se amplia exclusivamente a ese repositorio y las rutas de arbol ya admitidas. Se mantienen cache, cooldown, pausas y solicitudes espaciadas del solicitador existente.

Las coincidencias siguen exigiendo titulo normalizado exacto y consola. Solo para C64 se descarta la anotacion Side N: las caras de un mismo juego pueden tener la misma portada de referencia, pero mantienen archivos e identificadores separados. No se ignoran anotaciones desconocidas ni se certifican idiomas por la portada. El cambio no afecta la agrupacion de juegos ni las descripciones.

La auditoria inicial encontro 786 asociaciones candidatas entre 1157 archivos C64 pendientes. Son archivos, no necesariamente juegos unicos. Cada imagen debe superar las verificaciones existentes de hash Git, alias del proveedor, PNG, decodificacion, pixeles y espacio. No se reemplazan portadas existentes.

Pruebas en Acer:

- `node scripts/test-provider-c64.mjs`
- `node scripts/test-cover-platforms.mjs`
- `node scripts/test-cover-image.mjs`
- `node scripts/test-cover-apostrophes.mjs`

La cola se reanuda mediante `apiroms-catalog-queue.service` conservando pausadas las descripciones. Respaldo previo de codigo, manifiestos e inventario: `.local/backups/c64-covers/`. No restaurar manifiestos antiguos al revertir el codigo; se perderian asociaciones nuevas. No se modifican Aurora, las ROMs originales ni las transferencias.
