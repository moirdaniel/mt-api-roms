# Portadas Lynx: referencias PNG del proveedor

## Causa

Las 15 coincidencias pendientes apuntaban a entradas `.png` del indice Libretro que eran blobs de texto, no imagenes. Por ejemplo, `California Games (USA, Europe).png` contenia `California Games (World).png`. El descargador anterior rechazaba correctamente el texto por no tener firma PNG, pero no resolvia esa referencia y volvia a encontrarla en cada revision.

## Correccion

`scripts/lib/cover-image.mjs` verifica tamano y hash de blob Git antes de usar cualquier contenido. Si no es un PNG y es un texto pequeno, admite exclusivamente otro nombre PNG presente en el mismo directorio del mismo indice y revision. No sigue URLs externas, rutas absolutas, barras ni escapes; limita la profundidad, detecta ciclos y propaga las pausas del solicitador existente.

La imagen final conserva las validaciones de PNG, decodificacion, limite de pixeles, optimizacion y almacenamiento. Las nuevas asociaciones registran la URL final y `aliasChain` con la cadena de procedencia. Se marcan como portadas de referencia; no certifican la region o idioma de la ROM. No se sustituyen portadas existentes.

## Pruebas

- `node scripts/test-cover-image.mjs`: PNG directo, alias, hash incorrecto, rutas externas/inseguras, destino ausente, ciclos, profundidad maxima y propagacion de limites.
- `node scripts/test-cover-platforms.mjs`.
- `node scripts/test-cover-apostrophes.mjs`.

La cola del Acer continua solo con portadas, en lotes de 12 y mediante el solicitador con intervalo y cooldown persistentes. Las descripciones siguen pausadas. No se reinicia la API, MongoDB, Aurora, Samba ni los emuladores.

Respaldo previo de codigo, manifiestos e inventario protegido: `.local/backups/lynx-alias-fix/`. Para revertir, esperar a que termine el worker y restaurar solo codigo. No restaurar manifiestos antiguos, para no descartar descargas ya verificadas.

## Resultado verificado

Se recuperaron las 15 portadas. Lynx paso de 55 a 70 portadas sobre 82 ROMs; el catalogo completo paso de 7476 a 7491. Las 15 imagenes tienen SHA-256 verificado, lectura PNG valida y procedencia de los alias registrada. Se conservaron todas las asociaciones anteriores y las descripciones sin cambios.

La cola termino sus coincidencias disponibles y quedo pausada porque las descripciones siguen detenidas. El auditor ya no encuentra candidatos descargables en los indices actuales; las 12 ROMs restantes de Lynx necesitan nuevas coincidencias, no mas reintentos de los alias resueltos. Informe de verificacion del Acer: `.local/logs-lynx-alias-verification.json`.
