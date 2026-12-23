# Jugar NES - Beta 2.2

En la ficha del catalogo, cada variante NES compatible tiene su propio boton
Jugar. Abre `/catalog/play?rom=<artifactId>` con ese archivo exacto: no elige
otra region ni otra ROM del grupo. SNES tiene su propia vista documentada
en JUGAR-SNES.md; no comparte el motor ni las claves de guardado de NES.

## Flujo y limites

La vista consulta la ficha autenticada, reutiliza una copia local verificada
o pide prepararla mediante la cola de descargas existente. Muestra progreso,
espera hasta cinco minutos y verifica tamano y SHA-256 antes de cargar bytes.
Un timeout del navegador no cancela trabajos compartidos en el Acer.

La emulacion se ejecuta en el navegador con JSNES 3.1.0 (Apache-2.0), servido
desde node_modules del Acer, no desde un CDN. El Acer solo sirve metadatos y
la copia verificada; no ejecuta el emulador para cada usuario.

Primera version: NES/iNES clasico, archivo .nes o ZIP con exactamente una
ROM .nes, descarga maxima 8 MiB y ROM extraida maxima 4 MiB. No incluye FDS,
NES 2.0, BIOS, otros sistemas ni promesa de compatibilidad con cada mapper.
No depende de BIOS. Los ZIP se abren en un Worker del navegador usando
fflate 0.8.4, con limites y timeout; no se extraen archivos al disco servidor.

Se requiere contexto seguro: HTTPS en api-roms.moir.cl. El acceso conserva
Cloudflare Access, sesion de apiRoms y autorizacion de las descargas. Las
rutas del proveedor y los enlaces de Drive no se entregan al reproductor.

## Controles y partidas

Teclado predeterminado del motor: flechas, X para A, Z para B, Enter para
Start y Ctrl para Select. El dialogo Controles permite cambiar cada tecla
y restaurar los valores originales. Los cambios se guardan en el navegador.
Mando estandar: botones 0/1 para A/B, 8/9 para Select/Start, cruceta y ejes
del primer analogico. P1; los mandos no estandar requieren revision adicional.
No hay una prueba fisica de mando ni de navegador PS5 en esta beta.

Incluye pausa, reinicio confirmado, silenciar, pantalla completa y filtro
pixelado. Al ocultar la pestana o perder foco se pausa y libera botones.
La integracion de volumen adapta el audio de la version fijada de JSNES;
debe repetirse su prueba de pausa/restauracion al actualizar ese motor.

Partidas nuevas en IndexedDB `apiroms-player`, almacen `saves`. Tres ranuras
manuales y una automatica, separadas por SHA-256 de la ROM, no por titulo.
Autoguardado cada 30 segundos y al pausar/ocultar la vista. El cierre brusco
puede perder los ultimos segundos. No se sobrescriben partidas de Aurora ni
de otros emuladores. No hay sincronizacion entre dispositivos ni respaldo de
estas partidas en el Acer: borrar datos del navegador puede perderlas.

Exportar genera un JSON versionado con identidad de la ROM, estado del motor
y ultimo fotograma; Importar exige misma ROM y version, maximo 8 MiB, ademas
de confirmacion. La restauracion conserva una copia temporal del estado
actual para revertir si el nucleo rechaza el archivo. La imagen guardada se
redibuja aunque la partida quede pausada. Exportar es el respaldo recomendado.

## Pruebas

`node --test test/nes-play.test.mjs`: filtros de consola/formato/tamano,
cabeceras truncadas, identidad y ranuras, ZIP de cero/una/varias ROMs y limite.
`npm run check` y audit de dependencias de produccion: correctos, sin avisos.

`scripts/smoke-nes-player.mjs` se ejecuta solamente desde el Acer. Usa un
navegador aislado y un proxy temporal escuchando solo en loopback para tener
un contexto seguro sin modificar el origen de produccion ni crear reglas
Cloudflare de prueba. No reutiliza ni modifica las partidas del usuario.
Comprueba carga, pixeles no vacios/cambiantes, teclado, mando virtual estandar,
guardado/restauracion, importacion/exportacion, continuacion tras recarga y
capturas escritorio/movil sin desbordamiento.

Prueba real: Millipede (ESP), 24592 bytes, copia ya preparada; 1942 (ESP),
40976 bytes, preparacion nueva desde Drive al Acer y juego en movimiento.
Resultado final y capturas: `apiroms-data/reviews/nes-player/`.
Esta prueba automatizada no sustituye confirmar sonido y mando fisico desde
el equipo del usuario a traves de Cloudflare Access.

## Correccion Beta 2

Se retiro la pausa automatica al evento window.blur: los selectores nativos
o una ventana de descarga podian detener el juego sin indicacion suficiente.
Solo ocultar la pestana activa la pausa automatica. El estado muestra En juego
o En pausa y, al pausar, hay un panel Continuar sobre el ultimo fotograma.
Start y Select virtuales son acciones separadas del control de pausa del motor.
Los campos de formularios no envian teclas al juego.

Cambiar juego abre un buscador NES paginado, con miniaturas, filtro de copias
preparadas y seleccion de la ROM concreta. Se guarda el estado automatico antes
de navegar; no se cancelan las preparaciones remotas al abandonar la vista.
Se conservan la base IndexedDB, identidad por SHA y las ranuras de Beta 1.

Descargar ROM se distingue de exportar una partida. El endpoint de contenido
entrega el nombre original saneado en Content-Disposition, con alternativa
ASCII y filename* UTF-8; no usa el UUID como nombre. Solo cambia el encabezado,
no el archivo original, su contenido ni su checksum. La ficha tiene acciones
Jugar y Descargar ROM; mantenimiento en un menu Mas y preparacion con progreso.

Regresion en Acer: Start, movimiento de imagen, teclado, mando virtual,
blur y selector de ranura sin pausa accidental, pausa/continuacion explicita,
guardado/restauracion, exportacion/importacion, nombre 1942 (ESP).nes en una
descarga nativa real, selector/cambio a Millipede y vista movil sin overflow.

## Video Beta 2.1

El temporizador JSNES 3.1.0 adelanta lastFrameTime cuando el audio genera
fotogramas para rellenar su buffer. Si RAF calcula numFrames <= 0, devuelve
sin llamar onWriteFrame. Puede avanzar la CPU y el buffer de video sin pintar
la pantalla; pausar o cargar un estado deja ver despues otro fotograma.

play-video.mjs adapta exclusivamente la presentacion: observa nes.ui.writeFrame
y pinta el ultimo fotograma completo desde el mismo RAF, aunque este no genere
uno nuevo. No crea otro reloj, no ejecuta frames extra ni cambia el nucleo,
el audio, la ROM o el formato de partidas. Evita copias cuando no hay imagen
nueva y restaura los callbacks al cerrar.

`node --test test/nes-video.test.mjs` reproduce la omision con el FrameTimer
real instalado y valida el arreglo. `NES_TEST_AUDIO_AHEAD=1` en la prueba
smoke fuerza esa condicion en un navegador aislado con 1942: CPU avanzando,
16 capturas diferentes sin pausa, ademas de guardado, teclado, mando virtual,
descarga y cambio de ROM. No representa una prueba fisica del navegador del
usuario; requiere recargar la vista y confirmar Beta 2.1 en su equipo.

## Audio Beta 2.2

La frecuencia de salida se obtiene del AudioContext real. Se alinean
nes.opts.sampleRate y papu.sampleRate usando setFramerate(60), sin reiniciar
la CPU o borrar partidas. Al cargar una partida de 44.1 kHz en un equipo de
48 kHz, la siguiente activacion de audio corrige el muestreo de salida.

El AudioWorklet propio conserva el protocolo Float32 stereo de Speakers
JSNES y sus metodos writeSample/flush/stop. Espera 60 ms de muestras antes
de reproducir; cola limitada a 250 ms como maximo, transiciones suavizadas
y una sola peticion de recuperacion por vaciado. No genera avisos durante
el llenado inicial ni adelanta la emulacion por mensajes pendientes en pausa.
Se conservan video Beta 2.1, teclado, mando, ranuras e identidad de guardados.
Rutas nuevas: play-audio.mjs y nes-audio-worklet.js, servidas desde apiRoms.

Pruebas medidas en el navegador aislado del Acer, ventana de 15 segundos
despues del calentamiento con 1942:

| Salida | Antes: motor/salida | Vaciados antes | Despues: motor/salida | Vaciados despues |
| --- | --- | ---: | --- | ---: |
| 44.1 kHz | 44100/44100 | 8 | 44100/44100 | 0 |
| 48 kHz forzado en la prueba | 44100/48000 | 459 | 48000/48000 | 0 |

Reportes audio-before.json, audio-before48.json, audio-after44.json y
audio-after48.json en reviews/nes-player. Las mediciones detectan vaciados
del buffer: no equivalen a escuchar los altavoces fisicos del usuario.
La regresion completa del juego, video con audio adelantado, guardado,
importacion/exportacion y cambio de ROM paso sin errores Javascript.

## Reversion

Quitar el boton Jugar y las rutas estaticas play/vendor incorporadas en
src/app.ts, reconstruir solo la API. No borrar IndexedDB, cache de descargas,
colecciones, ROMs ni configuraciones para deshabilitar el modulo. La tarea
de optimizacion WebP y las colas de metadatos son servicios independientes.

Fuentes del motor y archivos: https://github.com/bfirsh/jsnes y
https://github.com/101arrowz/fflate . Se conservan las licencias de ambos
paquetes en node_modules; la licencia JSNES se sirve tambien en
`/catalog/vendor/jsnes-license.txt`.
