# Jugar Game Boy y Game Boy Color - Beta 1

Vistas: /catalog/play-gb?rom=<artifactId> y /catalog/play-gbc?rom=<artifactId>.
Ambas reutilizan mGBA WASM 0.3.1, ya fijado y desplegado para GBA.
No se actualiza el motor ni se modifica la vista GBA. Se reutiliza su
descarga autenticada y verificacion de tamano/SHA-256, sin alterar originales.

## Perfiles

Game Boy fuerza modelo DMG; Game Boy Color fuerza CGB. Proporcion nativa
160x144 (10:9), filtro de pixeles configurable, audio y pantalla completa.
Formatos GB: .gb, .sgb o ZIP. GBC: .gbc, .gb o ZIP. La plataforma del
catalogo determina la vista; la cabecera confirma su compatibilidad.
Cartucho maximo 8 MiB; descarga ZIP maxima 10 MiB y un solo cartucho.
No requiere una BIOS del usuario en esta integracion.

Una ROM exclusiva CGB se rechaza en el perfil DMG. Una ROM clasica sin
bandera de color no se presenta como GBC. Los cartuchos duales (0x80)
son validos en ambos perfiles. No se renombran, corrigen ni mueven originales.
No incluye modo Super Game Boy, cable link, multijugador ni accesorios.

## Controles y guardados

Teclado: flechas, X/Z para A/B, Enter para Start y Shift derecho para Select.
Remapeo de teclas; mando estandar con cruceta/analogico, botones 0/1 y 8/9.
No se muestran controles L/R que no existen en estas consolas.

Tres ranuras, automatica, guardar/cargar, exportar/importar JSON y selector
de juegos de la misma consola. Se valida SHA de ROM, formato y version.
IndexedDB apiroms-player usa gb:<sha>:<ranura> y gbc:<sha>:<ranura>.
OPFS: mgba/apiroms-gb-<sha>/ y mgba/apiroms-gbc-<sha>/ para SRAM.
Los ajustes de controles y motor tambien usan un prefijo por perfil.
Incluso un cartucho dual identico conserva partidas independientes.
Se rechaza importar un estado del otro perfil, aunque tenga el mismo SHA.
No se migran ni eliminan claves de GBA, NES, SNES, Genesis o N64.

Guardados locales al navegador y dominio, sin sincronizacion automatica.
Exportar antes de limpiar almacenamiento o cambiar de equipo/dominio.

## Catalogo online

web/online.js declara GB y GBC por separado. La categoria Jugar online,
los botones de cada version y el CSV usan ese registro. Son siete sistemas
habilitados; las demas plataformas reales figuran sin modulo web.
No se garantiza que toda consola pendiente sea viable en un navegador.
ONLINE-ESTADO.md se regenera desde una prueba validada reciente; el script
rechaza pruebas cuyo numero/nombre de sistemas no coincida con el registro.

## Pruebas

`node --test test/gb-play.test.mjs test/gba-play.test.mjs`

En el Acer:

`node scripts/smoke-gb-player.mjs gb`

`node scripts/smoke-gb-player.mjs gbc`

`node scripts/smoke-gba-player.mjs`

`node scripts/report-online-systems.mjs`

Las pruebas usan ROMs reales del catalogo y un navegador aislado con proxy
temporal loopback. Verifican imagen cambiante, teclado y mando virtual que
llegan al nucleo, estados, exportar/importar, recarga, vista movil, enlaces
online y preservacion de sentinelas de las otras consolas.
Resultados: apiroms-data/reviews/gb-player/ y gbc-player/.
El mando fisico y el navegador PS5 requieren confirmacion del usuario.

## Fuente GBC recuperada

La configuracion no tenia un origen GBC activo. Se consultaron carpetas
de Drive en solo lectura y se verificaron 536 coincidencias por identidad
de archivo y biblioteca existentes, tamano y MD5 del proveedor.
Se anadio unicamente el origen de esos identificadores al manifiesto y
su carpeta a console-sources.json; no se importaron fichas nuevas ni se
escribieron ROMs. La deteccion GBC reconoce esas identidades sin duplicarlas.
El otro directorio encontrado, sin coincidencias de identidad, no se agrego.

Plan y respaldos privados: apiroms-data/reviews/gbc-source/.
scripts/inspect-gbc-source.mjs solo consulta metadatos; connect-gbc-source.mjs
separa plan/apply, verifica hashes de configuracion y usa el bloqueo de
descubrimiento. apply rechaza cambios concurrentes y origenes ya registrados.
No repetir apply sobre la configuracion actual: el origen ya esta conectado.

Licencia MPL-2.0, misma version y fuentes que la integracion GBA:
https://github.com/wasm-gaming/mGBA-wasm
No se modifican Aurora, partidas de otras aplicaciones ni las ROMs originales.
