# Jugar: Atari 2600, 5200 y 7800

Validacion: 2026-12-23T15:04:10.794Z

## Sistemas habilitados

| Consola | Nucleo | ROM real probada | Formatos | Limite |
| --- | --- | --- | --- | --- |
| Atari 2600 | Stella 2014 | Air-Sea Battle ~ Target Fun (USA).a26 | A26 / BIN / ZIP | 2 MiB |
| Atari 5200 | a5200 | Frogger (USA).a52 | A52 / BIN / ZIP | 2 MiB |
| Atari 7800 | ProSystem | Asteroids (USA).a78 | A78 / BIN / ZIP | 4 MiB |

Las tres pruebas pasaron imagen no vacia/en movimiento, teclado y mando virtual, guardar/cargar, exportacion/importacion, recuperacion al recargar y viewport movil de 390 px. El mando fisico y el sonido en los dispositivos del usuario requieren confirmacion. No se garantiza compatibilidad universal, especialmente para juegos con paddle o controles especiales.

## Partidas y controles

- Se conserva la base `apiroms-player` sin migracion ni borrado. Las nuevas ranuras usan `retro:atari2600:SHA256:ranura`, `retro:atari5200:SHA256:ranura` o `retro:atari7800:SHA256:ranura`.
- La memoria interna del nucleo tiene una base separada por consola y SHA-256. Se comprobaron centinelas de los reproductores anteriores y de las otras familias retro en navegadores de prueba aislados.
- Tres ranuras, autoguardado y exportacion/importacion JSON. Las partidas siguen siendo locales a este navegador y origen: exportarlas antes de borrar datos del sitio.
- Los botones I/II o Fire se configuran desde el icono del mando. Teclado base: flechas, Z/X, Enter y Shift, con opciones adicionales segun el nucleo.
- Atari 2600: el boton Reset consola representa el interruptor Reset. Atari 7800: Reset consola envia Reset; el Start del mando representa Pause y puede reasignarse.
- Atari 5200: Frogger arranco en la configuracion probada sin agregar una BIOS externa. No se descargaron BIOS comerciales ni se modificaron los archivos existentes; otros juegos y controles requieren comprobar su compatibilidad.

## Fuentes y conservacion

Se respaldaron y vincularon en solo lectura las fuentes existentes de Drive: 559 archivos de Atari 2600, 72 de 5200 y 64 de 7800 (695 en total). La vinculacion compara identidades y tamanos del inventario existente y confirma muestras en la API. No se reimportaron fichas ni se cambiaron identificadores, portadas, ROMs o partidas.
Respaldos y plan privados: `/home/dmoir/apiroms-data/reviews/atari-sources/`. La deteccion admite solo los formatos de cada consola y excluye carpetas de BIOS, configuracion y partidas.

## Version y seguridad

Se reutiliza EmulatorJS estable 4.2.3 y su paquete oficial ya verificado. Se agregan seis archivos de nucleos (version normal y legacy) al manifiesto local; no se cambia de version ni se habilita un CDN. El preparador conserva los nucleos previos y verifica el SHA-256 del paquete antes de extraer.
No se alteran las politicas de los reproductores anteriores, las cuentas, Aurora, Samba ni los montajes. Se mantienen las comprobaciones de acceso y verificacion SHA-256 de las descargas.

## Repetir pruebas

```sh
cd /home/dmoir/apiroms-server
APIROMS_TEST_DEPLOYED=1 node scripts/smoke-retro-batch.mjs atari2600 atari5200 atari7800
node scripts/smoke-retro-online.mjs
node scripts/report-atari-player.mjs
node scripts/report-online-systems.mjs
```

Informes y capturas: `/home/dmoir/apiroms-data/reviews/retro-player/atari2600/`, `atari5200/`, `atari7800/` y `atari-batch.json`. Las pruebas usan un proxy efimero solo en 127.0.0.1, contextos separados y cierran el navegador y el servidor al terminar.

Fuentes de los nucleos: [EmulatorJS](https://emulatorjs.org/docs4devs/cores/). Ver tambien [JUGAR-RETRO.md](JUGAR-RETRO.md) y [ONLINE-ESTADO.md](ONLINE-ESTADO.md).
