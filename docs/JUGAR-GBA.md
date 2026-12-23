# Jugar Game Boy Advance - Beta 1

En la ficha de una variante GBA compatible, Jugar abre
`/catalog/play-gba?rom=<artifactId>`. Se carga exactamente ese archivo.
Reutiliza la descarga verificada o prepara una con la cola existente;
comprueba tamano y SHA-256 antes de cargarla. No modifica originales,
Aurora, identificadores ni los guardados de otras consolas.

## Motor y requisitos

@wasm-gaming/mgba-wasm fijado en 0.3.1, nucleo mGBA. Los recursos se
sirven desde apiRoms, sin CDN, y se ejecutan en el navegador. Requiere HTTPS,
WebAssembly, Canvas 2D y AudioWorklet; no requiere SharedArrayBuffer.
Utiliza la interfaz createMgbaCore del paquete: es interna, por lo que
cualquier actualizacion debe repetir las pruebas de integracion y estados.

Esta vista solo admite GBA. GB y GBC tienen sus propias vistas y guardados;
consulta JUGAR-GB-GBC.md. Archivo .gba o ZIP
con exactamente un .gba; descarga maxima 40 MiB, cartucho maximo 32 MiB.
La extraccion ocurre en un Worker con limites. Se valida la cabecera.
Proporcion original 3:2; filtro de pixeles configurable. Audio con la
cola y remuestreo del motor. No se incluye una BIOS: usa el reemplazo
de alto nivel de mGBA, no garantiza compatibilidad con cada juego/accesorio.

## Controles y partidas

Flechas, X/Z para A/B, A/S para L/R, Enter para Start y Shift derecho
para Select. Teclas reasignables desde Controles. Mando estandar: cruceta
o analogico izquierdo, botones 0/1 para A/B, 4/5 para L/R y 8/9 Select/Start.
Otros mapeos requieren una prueba aparte. No certifica hardware PS5.

Tres ranuras manuales, automatica, exportacion/importacion JSON, pausa,
reinicio, pantalla completa y selector de otro juego GBA. IndexedDB
apiroms-player usa gba:<sha256>:<ranura>. La SRAM se conserva bajo
OPFS mgba/apiroms-<sha256>/sram.bin. No se cambian claves nes:, snes:,
genesis: o n64:. Se comprueba ROM, formato y version antes de importar.
Los guardados son locales al navegador/origen, no se sincronizan al Acer.
Exportar antes de limpiar datos del navegador o cambiar de dominio.

## Categoria y estado

`/catalog/?online=1` abre Jugar online. Los sistemas habilitados se declaran
una sola vez en web/online.js, incluyendo ruta, formatos y limite.
La misma declaracion decide el boton Jugar de cada version del catalogo.
La seccion muestra los sistemas habilitados y las plataformas reales
sin modulo web; permite buscar y exportar CSV. Sin modulo web no significa
que sea tecnicamente viable implementar esa consola en un navegador.
No implica multijugador, streaming de video ni ROMs incluidas.

La lista descargada se calcula con el catalogo actual. La fotografia de
validacion se documenta en ONLINE-ESTADO.md y puede regenerarse en el Acer
con `node scripts/report-online-systems.mjs` despues de las pruebas.

## Verificacion

`npm run check`

`node --test test/gba-play.test.mjs`

En el Acer: `node scripts/smoke-gba-player.mjs`.
La prueba usa Aladdin (USA) (En,Fr,De,Es).gba, identificador
c4d3afff-914d-5052-a402-4337afd2cefc. Verifica video no vacio/cambiante,
entrada de teclado y mando virtual que llega al nucleo, guardar/cargar,
exportar/importar, recargar y continuar. Comprueba sentinelas de los cuatro
modulos anteriores, vista movil, categoria online, exportacion CSV y enlace
de lanzamiento de la variante elegida. No equivale a una prueba fisica de
mando ni confirma todos los textos del juego en espanol.
Resultados y capturas: apiroms-data/reviews/gba-player/.

## Licencia

Motor, SDK y shim MPL-2.0. Conservar avisos y cumplir las condiciones de
distribucion y fuentes de los archivos cubiertos, incluidas modificaciones.
Fuentes y receta del nucleo: https://github.com/wasm-gaming/mGBA-wasm
Upstream: https://github.com/mgba-emu/mgba
