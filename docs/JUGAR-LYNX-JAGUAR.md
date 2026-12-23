# Jugar: Atari Lynx y Jaguar

Validacion del Acer: 2026-12-23T15:35:01.722Z

## Pruebas reales

| Sistema | Nucleo | ROM | Guardado probado |
| --- | --- | --- | --- |
| Atari Lynx | Handy | Ms. Pac-Man (USA, Europe).lnx | Estado rapido, tres ranuras y automatico |
| Atari Jaguar | Virtual Jaguar | Hyper Force (World).j64 | Memoria EEPROM, 128 bytes; no estado rapido |

Teclado y mando virtual llegan al nucleo. Las pruebas comprueban imagen no vacia/en movimiento, guardar/cargar, exportar/importar, recuperacion al recargar, aislamiento de otras partidas y vista movil de 390 px. En Jaguar se compararon los bytes EEPROM antes/despues de importar y recargar. Esto valida el almacenamiento, no una partida avanzada completada dentro del juego. Mando fisico y audio en los dispositivos del usuario siguen pendientes.

## Limites importantes

- Lynx: LNX o ZIP, hasta 4 MiB. El nombre historico Atari Linx sigue reconocido sin cambiar el ID del catalogo.
- Jaguar: J64, JAG, ROM, ABS, COF, BIN, PRG o ZIP, hasta 8 MiB. No se habilita Jaguar CD.
- Jaguar en EmulatorJS 4.2.3 no entrega estados rapidos validos (Size is zero). Se deshabilita esa via y se usa memoria de cartucho; restaurarla no reanuda el punto exacto de juego. Usa la funcion de guardado del propio juego cuando exista.
- Hyper Force J64 paso las pruebas. JagMarble 2000 no mostro movimiento y Zoop JAG quedo negro: compatibilidad experimental por juego; no se convirtieron ni reemplazaron archivos.
- Ms. Pac-Man de Lynx arranco sin agregar una BIOS externa. No se garantiza lo mismo para todos los juegos o versiones de motor.
- Los guardados son locales a este navegador/origen; exportalos antes de borrar datos del sitio.

## Controles y conservacion

Flechas para direccion, Z/X para botones y Enter/Shift para Start/Select. El icono de mando abre el remapeo nativo. Los juegos que usan teclado numerico de Jaguar requieren revisar los botones adicionales del nucleo.
Las claves siguen separadas por consola, SHA-256 y ranura: retro:atarilynx:SHA:ranura y retro:atarijaguar:SHA:ranura. Jaguar usa un sobre apiroms-retro-native-save distinto, limitado a 1 MiB y rechazado por las otras consolas. La memoria nativa tiene su propia base IDBFS por ROM.
Se conservaron fichas, identificadores y archivos originales; se vincularon 81 juegos de Lynx y 67 de Jaguar desde Drive con alcance de solo lectura. Se excluyo una BIOS del enlace de juegos, sin borrar su ficha ni archivo. Plan y respaldos privados: /home/dmoir/apiroms-data/reviews/lynx-jaguar-sources/.
Aurora, PS5, Samba, montajes y partidas existentes no se modificaron.

## Despliegue y verificacion

Se mantiene EmulatorJS 4.2.3 y el SHA-256 del paquete oficial; cuatro archivos nuevos de nucleos (normal/legacy) en el manifiesto local. Sin CDN de ejecucion ni cambios de CSP en reproductores anteriores.
Los informes y capturas estan en /home/dmoir/apiroms-data/reviews/retro-player/atarilynx/ y atarijaguar/.

```sh
cd /home/dmoir/apiroms-server
node scripts/inspect-retro-catalog.mjs atarilynx atarijaguar
APIROMS_TEST_DEPLOYED=1 node scripts/smoke-retro-batch.mjs atarilynx atarijaguar
node scripts/smoke-retro-online.mjs
node scripts/report-lynx-jaguar-player.mjs
node scripts/report-online-systems.mjs
```

Fuentes oficiales: [Lynx](https://emulatorjs.org/docs/systems/atari-lynx/) y [Jaguar](https://emulatorjs.org/docs/systems/atari-jaguar/). Se verifica el comportamiento de esta version fijada, no se extrapolan funciones de versiones recientes de Libretro.
Listado: [ONLINE-ESTADO.md](ONLINE-ESTADO.md).
