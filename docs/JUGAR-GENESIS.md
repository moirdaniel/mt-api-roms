# Jugar Mega Drive / Genesis - Beta 1

La ficha de cada variante compatible ofrece Jugar y abre
`/catalog/play-genesis?rom=<artifactId>`. Selecciona ese archivo exacto,
sin cambiar su region, identificador ni nombre original. La descarga se
prepara mediante la cola existente; se comprueban tamano y SHA-256.
No modifica Aurora, los originales de Drive ni los guardados NES/SNES.

## Motor y limites

BlastEm WebAssembly, @wasm-gaming/blastem-wasm fijado en 0.3.1.
Todo se sirve desde apiRoms y se ejecuta en el navegador, no en el Acer.
Requiere HTTPS, WebAssembly, WebGL y audio habilitado tras pulsar Iniciar.
La primera carga del motor es mas grande que NES/SNES (~31 MB sin gzip).

Cartuchos BIN, GEN, MD, SMD o ZIP con exactamente un cartucho compatible.
Descarga maxima 16 MiB y cartucho extraido maximo 12 MiB. Se verifica
cabecera SEGA o cabecera SMD intercalada. No incluye Sega CD, 32X ni BIOS;
no promete compatibilidad con todos los cartuchos, hacks o accesorios.

Teclado predeterminado: flechas, A/S/D (A/B/C), Q/W/E (X/Y/Z), F (Mode),
Enter (Start). Controles permite reasignar teclas. Mando estandar mediante
SDL2: A/B/C en botones 0/1/5; X/Y/Z en 2/3/4; Mode/Start en 8/9;
cruceta estandar. Mandos no estandar requieren una comprobacion aparte.

## Partidas

Tres ranuras manuales y una automatica; exportacion/importacion JSON,
pausa, reinicio, pantalla completa, selector de juego y filtro de pixeles.
IndexedDB apiroms-player almacena estados bajo genesis:<sha256>:<ranura>.
Las claves nes: y snes: no se cambian ni migran. SRAM y copia del motor
se guardan en OPFS blastem/apiroms-<sha256>.

El adaptador usa el slot interno 9 como transferencia de estados entre
BlastEm e IndexedDB. Las operaciones de guardado se serializan; el motor
puede avanzar unos fotogramas en silencio al guardar estando pausado.
Se valida formato, version y SHA del cartucho antes de importar.
Los guardados son locales a ese navegador/origen: no hay sincronizacion.
Exportar las partidas antes de limpiar datos del navegador.

## Verificacion y mantenimiento

`npm run check`

`node --test test/genesis-play.test.mjs test/nes-play.test.mjs test/snes-play.test.mjs`

En el Acer: `node scripts/smoke-genesis-player.mjs`.
La prueba usa un navegador aislado y proxy loopback temporal, no abre
puertos LAN. Comprueba ROM real, video no vacio y cambiante, teclado,
mando virtual disponible, guardar/cargar, importar/exportar, recarga,
preservacion de sentinelas NES/SNES y ausencia de desbordamiento movil.
Resultados y capturas: apiroms-data/reviews/genesis-player/.
La respuesta fisica del mando y el navegador PS5 requieren prueba manual.

El adaptador conserva acceso al modulo Emscripten mediante genesis-loader
para exportar e importar estados sin alterar el paquete. Una actualizacion
del motor requiere repetir las pruebas, especialmente formato de estados,
audio y SDL. No se mezclan guardados de versiones incompatibles.

## Licencias y fuentes

Motor y SDK: GPL-3.0-or-later; sus requisitos deben conservarse al distribuir.
Licencia y avisos completos se sirven en /catalog/vendor/genesis/LICENSE
y /catalog/vendor/genesis/THIRD_PARTY_NOTICES.md.
Fuente correspondiente, scripts y version fijada de BlastEm:
https://github.com/wasm-gaming/blastem-wasm
https://github.com/wasm-gaming/blastem-wasm/blob/main/CORE.md
No se incluye ninguna ROM en el paquete ni en el codigo del reproductor.
