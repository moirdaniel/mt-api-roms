# Jugar Nintendo 64 - Beta 1

En la ficha del catalogo cada variante compatible tiene Jugar. Abre
`/catalog/play-n64?rom=<artifactId>` para ese archivo, no otra region.
Reutiliza una copia verificada o prepara una con la cola de descargas;
comprueba tamano y SHA-256 antes de abrir el cartucho. No cambia Aurora,
las ROMs originales, los identificadores ni los modulos NES/SNES/Genesis.

## Motor y requisitos

N64Wasm de Neil Barkhina, basado en ParaLLEl-N64/Mupen64Plus.
Revision fijada: bfac222f8a27287022844b47000328531834e9c1.
El motor se ejecuta en el navegador: necesita HTTPS, WebGL 2, WebAssembly
y AudioWorklet. Su memoria WASM inicial es de 512 MiB; no se garantiza
velocidad completa en moviles, equipos antiguos o navegadores de consola.
El Acer sirve datos, no transmite video ni ejecuta una instancia por usuario.

Admite cartuchos Z64, V64 y N64 o ZIP con exactamente un cartucho.
Descarga maxima 80 MiB, ROM extraida maxima 64 MiB. Los ordenes de bytes
se normalizan en una copia en memoria; el original queda intacto.
La identidad de guardado usa el SHA-256 del cartucho normalizado.
No incluye 64DD, Transfer Pak ni soporte garantizado de cada accesorio.
No requiere que el usuario aporte una BIOS para cartuchos ordinarios.

## Controles

P1 con teclado reasignable: flechas para analogico, W/S/A/D para cruceta,
X para A, C para B, Z para Z, Q/E para L/R, Enter para Start; I/K/J/L
para C arriba/abajo/izquierda/derecha. Botones en pantalla: Start y Z.

Mando estandar: analogico izquierdo, cruceta, boton 0 para A, 2 para B,
6 para Z, 4/5 para L/R, 9 para Start y analogico derecho para botones C.
Tambien 3/1 actuan como C arriba/abajo. Otros mapeos requieren revision.

Se usa el puente de entrada existente del motor. Mientras vive esta vista
se desactiva el lector SDL nativo para evitar duplicar entradas; el adaptador
lee los mandos originales, y restaura la funcion del navegador al cerrarse.
No se modifica la configuracion de mandos de la PS5 ni de otros emuladores.

## Guardados y audio

Tres ranuras manuales, automatica cada 30 segundos y al pausar, carga,
exportacion/importacion JSON y selector para cambiar de juego.
IndexedDB apiroms-player conserva claves n64:<sha>:<ranura>, mas n64:<sha>:sram
para memoria de cartucho/controlador cuando el nucleo la escribe.
Nunca se migran ni eliminan claves nes:, snes: o genesis:.
La importacion comprueba formato, version del motor y SHA del cartucho.
No hay sincronizacion entre dispositivos; exportar antes de limpiar datos
del navegador o cambiar de dominio. Cerrar abruptamente puede perder lo
ocurrido desde el ultimo guardado: guardar manualmente antes de salir.

El adaptador mantiene la cola de PCM acotada, con prebuffer y fundidos;
al cargar un estado descarta muestras antiguas. La emulacion sigue un reloj
50/60 Hz segun region, con recuperacion acotada. Un equipo lento puede
tener ralentizacion o cortes; no se promete compatibilidad universal.

## Preparacion y pruebas

En /home/dmoir/apiroms-server ejecutar `node scripts/prepare-n64-vendor.mjs`
antes del build de Docker. Solo descarga recursos del repositorio oficial
en la revision fijada y verifica SHA-256. No incluye ni descarga juegos.
Genera web/vendor/n64/ (ignorado en Git), licencia y SOURCE.json.

`npm run check`

`node --test test/n64-play.test.mjs test/n64-audio.test.mjs`

En el Acer: `node scripts/smoke-n64-player.mjs`.
Usa navegador aislado y proxy temporal exclusivamente loopback; no abre
servicios LAN nuevos ni modifica la proteccion publica. Comprueba video,
entrada que llega al puente nativo, guardado/carga, exportacion/importacion,
recuperacion tras recarga, movil y preservacion de sentinelas NES/SNES/Genesis.
Resultados: apiroms-data/reviews/n64-player/. Mando fisico y navegador PS5
requieren prueba del usuario; una prueba virtual no los certifica.

## Licencias

La interfaz original es MIT; el nucleo incluye componentes GPL/LGPL.
No se debe interpretar la licencia MIT del envoltorio como licencia de
todo el emulador. Se sirven LICENSE, GPL-LICENSE y SOURCE.json junto al
motor. Fuente correspondiente y receta de compilacion:
https://github.com/nbarkhina/N64Wasm/tree/bfac222f8a27287022844b47000328531834e9c1
Revisar todos los avisos de componentes antes de redistribuir o vender.
