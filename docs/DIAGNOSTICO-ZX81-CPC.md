# Arranque ZX81 y Amstrad CPC

## Resultado

Ambos sistemas siguen pendientes y fuera de Online. No se publico un nucleo
experimental ni se modificaron Aurora, las partidas o las ROMs originales.
El resto del modulo Jugar conserva sus 28 sistemas habilitados.

## Pruebas reales en el Acer

- ZX81: Frogger.p y 3D Monster Maze.p. Se verificaron extension y SHA-256 de
  los bytes entregados al nucleo frente a la copia privada descargada.
- 3D Monster Maze muestra su pantalla `ANYONE THERE?`; cargar esa pantalla
  no prueba que el teclado, el mando o la partida sean jugables.
- Se probaron carga rapida, espera de cinta, teclado directo, espacio y
  configuraciones de dispositivo RetroPad/teclado y Cursor Joystick/Sinclair.
  En modo normal no se obtuvo una respuesta visual verificable al control.
- Un informe de diagnostico parecio pasar por cambios de escala y presentacion.
  La revision visual lo rechazo: no constituye validacion de juego. No se debe
  confundir un contador de frames creciente con gameplay.
- CPC: Emilio Butragueno Futbol y Renegade 3 fallan con Caprice32 al cargar
  DSK. El modo detallado alcanza `retro_load_game`, tipo de archivo 2, antes
  de `RuntimeError: unreachable`. El fallo ocurre antes del primer frame util.
- Se probaron nombre virtual corto y la variante legacy, sin corregir el fallo.
- CrocoDS del mismo archivo oficial se probo aislado con Emilio Butragueno;
  Chromium termino con `Target crashed`. No se habilito ni sustituyo Caprice32.
- Los informes oficiales del CDN latest para 81 y cap32 coinciden con los
  paquetes instalados: build del 14 de junio de 2025. No se descargaron ROMs
  de fuentes externas ni se reemplazo el motor general.

## Seguridad de las pruebas

`APIROMS_TEST_PENDING=1` habilita perfiles pendientes solo en las respuestas
del proxy de prueba, que escucha en loopback. No modifica el catalogo publicado.
No combinarlo con `APIROMS_TEST_DEPLOYED=1` para declarar un sistema disponible.
`APIROMS_TEST_DEBUG=1` usa la variable real del proveedor `EJS_DEBUG_XX`;
estos informes se guardan aparte y no sirven como aprobacion de publicacion.
Las pruebas usan perfiles de navegador temporales y un mando virtual.

## Siguiente paso necesario

Preparar una compilacion corregida de los nucleos en un laboratorio con espacio
suficiente, conservando el motor y los espacios de guardado existentes. El Acer
tenia aproximadamente 2,7 GiB libres durante la investigacion: no se instalo una
cadena de compilacion grande sobre ese volumen. Una correccion debe superar:

1. Juego visible y respuesta real a teclado y mando, no solo BASIC o un menu.
2. Guardar/cargar y exportar/importar, con recuperacion tras recarga.
3. Aislamiento de partidas por sistema y ROM y prueba en modo desplegado.
4. Revision visual y regresion de los sistemas ya habilitados.

Fuentes de referencia: [EightyOne](https://docs.libretro.com/library/eightyone/),
[Caprice32](https://docs.libretro.com/library/caprice32/),
[fuente de EightyOne usado por EmulatorJS](https://github.com/EmulatorJS/81-libretro),
[fuente de Caprice32 usado por EmulatorJS](https://github.com/EmulatorJS/libretro-cap32).
