# Jugar: nuevas consolas retro

Informe generado: 2026-12-23T06:31:23.799Z

## Resultado

Nueve perfiles nuevos en Jugar online, con WonderSwan y WonderSwan Color separados. Los ocho sistemas anteriores se conservan. 3DS permanece pendiente.

| Consola | Juego real probado | Formatos admitidos | Limite por archivo |
| --- | --- | --- | --- |
| Master System | Action Fighter (USA, Europe) (Rev 2).sms | SMS / ZIP | 8 MiB |
| Game Gear | Columns (USA, Europe).gg | GG / ZIP | 8 MiB |
| PC Engine / TurboGrafx-16 | Bomberman (USA).pce | PCE / ZIP | 16 MiB |
| Neo Geo Pocket / Color | Pac-Man (World) (En,Ja).ngc | NGP / NGC / ZIP | 16 MiB |
| WonderSwan | Crazy Climber (Japan).ws | WS / ZIP | 16 MiB |
| WonderSwan Color | Dicing Knight (Japan).wsc | WSC / ZIP | 16 MiB |
| FBNeo | canyon.zip | ZIP completo | 128 MiB |
| MAME 2003-Plus | pacman.zip | ZIP compatible | 128 MiB |
| PlayStation | Air Hockey (Europe).chd | CHD / PBP / ISO / ZIP | 256 MiB |

Todos los casos anteriores superaron imagen no vacia/en movimiento, teclado, mando virtual, guardar/cargar, exportar/importar, recuperacion al recargar, aislamiento de memoria de cartucho y viewport movil de 390 px. El mando fisico y el audio en los dispositivos del usuario requieren confirmacion; esto no garantiza compatibilidad universal de juegos.

## Uso y partidas

- Entrar en https://api-roms.moir.cl/catalog/?online=1 y elegir consola, juego y version.
- El boton Jugar carga una copia con tamano y SHA-256 verificados. No expone rutas de Google Drive.
- Cambiar juego abre el selector del catalogo de la consola; se intenta guardar antes de abandonar la ROM.
- Hay tres ranuras y autoguardado, con importacion y exportacion JSON. Guardados rapidos: `retro:consola:SHA256:ranura` en IndexedDB `apiroms-player`.
- La memoria de cartucho/tarjeta usa una base separada por consola y SHA-256: `apiroms-retro-consola-SHA256/data/saves`. No sustituye las bases de los otros reproductores.
- Las partidas son locales al navegador y origen. Exportar antes de borrar los datos del sitio; no se suben automaticamente al Acer.
- Los controles y opciones del nucleo se abren con el boton del mando. Hay perfiles de cuatro jugadores y asignaciones para ambos sticks.
- En arcade, Select introduce monedas y Start inicia la partida cuando el juego lo admite. En Master System, Start corresponde al boton Pause de la consola; se puede empezar con I/II.

## Limites comprobados

- MAME: Pac-Man permite guardar y recuperar estados. Blockade arranca, pero su driver no ofrece estados rapidos; los botones de estado se deshabilitan para esos casos. El guardado interno depende del juego y del nucleo.
- Arcade necesita un romset compatible con FBNeo o MAME 2003-Plus. Un ZIP de un clon puede requerir el padre o una BIOS. Esta entrega no mezcla, reconstruye ni modifica los ZIP originales y no anuncia sistemas arcade adicionales.
- PC Engine probado con cartuchos HuCard; no se habilitan PC Engine CD ni SuperGrafx.
- PS1 probado con Air Hockey en CHD, sin agregar una BIOS externa. Algunas ROMs pueden necesitar BIOS o no funcionar con el arranque disponible. No se descargan BIOS comerciales.
- PS1: BIN/CUE sueltos, M3U y archivos mayores de 256 MiB quedan fuera de esta beta. PBP, ISO y paquetes completos requieren verificar cada juego; no se garantiza multidisco entre archivos separados.
- Los ZIP se inspeccionan sin extraer en el servidor: sin rutas ascendentes, maximo 4096 entradas, limite expandido por consola y techo global de 256 MiB.

## Version, aislamiento y seguridad

- EmulatorJS estable 4.2.3 y ocho nucleos servidos localmente. Paquete oficial verificado: `07d451bc06fa3ad04ab30d9b94eb63ac34ad0babee52d60357b002bde8f3850b`.
- Archivos preparados en `web/vendor/retro`, ignorados por Git; `manifest.json` registra version, tamano y SHA-256 por archivo. No se sirven rutas arbitrarias del disco.
- La nueva pagina `/catalog/play-retro` permite los envoltorios JavaScript generados por Emscripten; conserva scripts propios/blob, conexiones propias/blob y prohibicion de objetos y marcos externos. Las politicas de los reproductores anteriores no cambian.
- La comprobacion automatica de versiones del proveedor se deshabilita. No se configuran CDN, servidores de netplay ni tiendas externas.
- La denegacion del permiso opcional Wake Lock no detiene el juego. No se garantiza impedir el reposo del sistema.
- Descargas y catalogo siguen protegidos por el acceso existente. No se exponen MongoDB, Samba, secretos ni enlaces de Drive.

## Fuentes existentes de Drive

Se respaldaron y agregaron fuentes de lectura para 99 archivos de Master System y 881 ZIP de FBNeo, conservando identificadores. Los enlaces nuevos que correspondian a NV/FS se excluyeron sin borrar los archivos ni sus fichas. No se reimporto el catalogo ni se cambiaron las ROMs.
Plan y respaldos privados: `/home/dmoir/apiroms-data/reviews/retro-sources/`. Las nuevas claves de deteccion aceptan SMS o ZIP respectivamente y excluyen BIOS y partidas.

## Reproducir las pruebas

En `/home/dmoir/apiroms-server`:

```sh
node scripts/prepare-retro-vendor.mjs
APIROMS_TEST_DEPLOYED=1 node scripts/smoke-retro-batch.mjs sms gg pce ngp ws fbneo mame psx
APIROMS_TEST_DEPLOYED=1 node scripts/smoke-retro-player.mjs ws wsc
node scripts/smoke-retro-online.mjs
node scripts/report-retro-player.mjs
node scripts/report-online-systems.mjs
```

El preparador requiere el paquete oficial `4.2.3.7z` en `/home/dmoir/apiroms-data/tools/emulatorjs-4.2.3.7z`; comprueba su hash antes de extraer solo los archivos necesarios en un contenedor efimero. No instala herramientas en el host.
Los reproductores se prueban con proxy efimero ligado solo a 127.0.0.1 y contextos de navegador separados. Los servidores y navegadores de prueba se cierran al terminar. Informes/capturas: `/home/dmoir/apiroms-data/reviews/retro-player/` y `/home/dmoir/apiroms-data/reviews/retro-online/`.

## Licencias

[EmulatorJS y su version fijada](https://github.com/EmulatorJS/EmulatorJS/releases/tag/v4.2.3). Los nucleos tienen sus propias licencias y fuentes en [EmulatorJS/build](https://github.com/EmulatorJS/build).
La [documentacion de Libretro](https://docs.libretro.com/library/mame2003_plus/) identifica condiciones no comerciales para MAME 2003-Plus. Revisar las licencias de cada nucleo antes de empaquetar o vender una distribucion; el catalogo, las ROMs y las BIOS no quedan licenciados por instalar este modulo.
