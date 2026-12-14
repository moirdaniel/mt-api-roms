# Fuente adicional de portadas: GameTDB

## Alcance

Se agrega GameTDB para referencias de portada de GameCube y Wii. La ruta de imagen coincide con la usada por Dolphin: https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/UICommon/GameFile.cpp . La informacion del proveedor esta en https://www.gametdb.com/Main/FAQ y https://www.gametdb.com/Wii/downloads .

Se consideran exclusivamente los archivos catalogados de esas consolas con formatos de disco conocidos y un unico identificador de seis caracteres entre corchetes. El identificador procede del nombre, no de una lectura o verificacion de la ROM. Se excluyen anotaciones evidentes de hacks, mods, CTGP, Newer y parches conocidos. No se asignan imagenes mediante busqueda aproximada de titulos.

La auditoria inicial encontro 161 candidatos: 94 GameCube y 67 Wii. La disponibilidad real se comprueba al solicitar cada imagen. El registro conserva `provider=GameTDB`, URL HTTPS, SHA-256 del original descargado y de la copia optimizada, evidencia `filename-game-id-*`, atribucion y `referenceOnly=true`. La portada no verifica la region, idioma ni contenido de la ROM. Las portadas Libretro ya existentes no se sustituyen.

## Limites y recuperacion

- Solicitudes seriales espaciadas mediante el solicitador existente, con familia de cooldown propia `gametdb`.
- Solo se permiten las rutas fijas `https://art.gametdb.com/wii/cover/{region}/{id}.png`, sin puertos no estandar, parametros, otros hosts ni redirecciones.
- `Retry-After`, 403, 429 y 503 pausan al proveedor; no se borran cooldowns para continuar.
- Las respuestas 404/410 se recuerdan durante 30 dias en `.local/catalog-media/gametdb-checks.json`. Una respuesta que no es PNG se omite y se recuerda 24 horas.
- Cada lote tiene como maximo 48 consultas GameTDB y conserva el limite total de 12 portadas entre fuentes, el presupuesto de disco y la reserva existentes.
- `newCoverChecks` permite que el controlador avance al lote siguiente si hubo consultas nuevas aunque algunas no encontraran imagen. Cuando no hay descargas ni consultas nuevas, se detiene normalmente, sin repetir las ausencias en bucle.
- Se conserva la decodificacion y optimizacion con limite de pixeles. GameTDB no dispone en este flujo de un indice de blobs Git: la integridad de su descarga se registra mediante SHA-256 y HTTPS, sin atribuirle la verificacion Git de Libretro.

No se consultan descripciones ni Wikidata; permanecen pausadas. No se cambia la API, Aurora, Samba, las transferencias ni las ROMs originales.

## Verificacion y respaldo

En Acer: `node scripts/test-gametdb-covers.mjs` y `node scripts/test-provider-gametdb.mjs`, ademas de las pruebas existentes de alias, coincidencias y proveedor C64. Cubren identidad por nombre, rechazo de mods/rutas ajenas, preservacion, cache negativa, propagacion de limites y aislamiento de cooldowns.

Respaldo de codigo, manifests e inventario protegido anterior: `.local/backups/gametdb-covers/`. Para revertir se restaura solo codigo cuando no haya worker activo; no restaurar manifests viejos ni perder las nuevas asociaciones. La cola continua mediante `apiroms-catalog-queue.service` y la interfaz muestra el avance existente sin necesidad de desplegarla nuevamente.
