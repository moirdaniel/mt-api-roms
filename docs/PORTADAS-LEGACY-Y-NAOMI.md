# Portadas: convenciones antiguas y fuente Naomi

## Coincidencias conservadoras

El comparador de portadas reconoce etiquetas antiguas de GB, GBC y GBA: U, E, J y W como pistas regionales; M seguido de numero como recuento de idiomas; C, S, SGB Enhanced y GB Compatible como metadatos de compatibilidad. No deduce idiomas verificados ni altera el titulo o nombre original. Las regiones explicitas incompatibles y anotaciones de hacks u origen desconocido siguen rechazadas.

Se incorpora la sustitucion exacta de caracteres invalidos por guion bajo documentada por Libretro: https://docs.libretro.com/guides/roms-playlists-thumbnails/ . La comparacion original tiene prioridad y la alternativa se marca como referencia con evidencia `exact-provider-filename-sanitization`. No hay busqueda difusa ni coincidencia entre consolas. Para Atari y CPC, un ano entre parentesis puede tratarse como metadato del volcado, sin eliminar subtitulos ni palabras del juego.

La auditoria previa a la descarga encontro 195 asociaciones candidatas: GBC 107, Jaguar 27, NES 13, SNES 9, GB 9, Mega Drive/Genesis 11, NDS 5, Game and Watch 5, C64 2, GBA 2, N64 2, Master System 1, Dreamcast 1 y 3DS 1. Cada descarga aun debe superar integridad, resolucion de alias, PNG, decodificacion y presupuesto de disco.

## Fuente Naomi

Se incorpora el indice oficial https://github.com/libretro-thumbnails/Sega_-_Naomi , rama `main`, consultando raiz y Named_Boxarts con limites existentes. Tiene 116 portadas. Las 20 entradas Naomi del inventario usan nombres cortos como toyfight.zip y no se vinculan por suposicion a titulos largos. El indice esta disponible, pero esta entrega no certifica nuevas coincidencias Naomi; necesitan una tabla de correspondencias comprobada.

`scripts/refresh-naomi-cover-index.mjs` fija ese repositorio. La lista de arboles GitHub conserva repositorios conocidos, ramas master/main y revisiones SHA; no permite repositorios arbitrarios ni parametros nuevos. No se toca el indice del trabajador de Aurora.

## Operacion y pruebas

La cola del Acer se reanuda solamente con portadas; las descripciones permanecen pausadas. Continuan el intervalo, los cooldowns y Retry-After, los lotes acotados y el presupuesto de espacio. No se sustituyen imagenes existentes ni se modifican ROMs, configuracion del catalogo, identificadores o descargas.

Pruebas: `scripts/test-cover-legacy-tags.mjs`, `scripts/test-cover-platforms.mjs`, `scripts/test-cover-apostrophes.mjs`, `scripts/test-cover-image.mjs`, `scripts/test-provider-c64.mjs`, `scripts/test-provider-gametdb.mjs` y `scripts/test-gametdb-covers.mjs`.

Respaldo de codigo, manifests e inventario protegido: `.local/backups/legacy-tags-naomi/`. Para revertir, restaurar solo codigo con el worker detenido; no restaurar manifests antiguos ni perder asociaciones nuevas. El trabajo se ejecuta en Acer y no requiere reiniciar la API, Aurora ni los emuladores.
