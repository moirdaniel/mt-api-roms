# Jugar SNES - Beta 1

Cada variante compatible de SNES dispone de Jugar en su ficha. La vista
`/catalog/play-snes?rom=<artifactId>` carga exactamente esa variante.
Reutiliza las descargas verificadas del NAS o prepara una copia mediante
la cola existente y comprueba su tamano y SHA-256 antes de ejecutar.
No modifica la ROM original, Aurora ni las partidas de otros emuladores.

## Motor y formatos

Snes9x WebAssembly, paquete fijado @wasm-gaming/snes9x-wasm 0.3.1.
Los recursos se sirven desde apiRoms, sin CDN. Se utiliza la interfaz
createSnes9xCore del paquete: cualquier actualizacion requiere repetir
las pruebas de integracion, controles y compatibilidad de guardados.

Admite SFC, SMC, FIG y SWC, o ZIP con exactamente un cartucho compatible.
Limites: descarga 16 MiB, cartucho 12 MiB; acepta cabecera de copiador.
No requiere BIOS para los cartuchos ordinarios. No promete compatibilidad
con todos los juegos, accesorios ni chips especiales. No incluye MSU-1.
Requiere HTTPS o localhost para almacenamiento y APIs del navegador.

## Controles y guardados

Teclado configurable y mando estandar mediante el motor. El dialogo de
controles muestra las teclas vigentes. Hay pausa, reinicio, volumen,
pantalla completa, filtro de pixeles y selector de otro juego SNES.

Tres ranuras manuales, guardado automatico y exportacion/importacion JSON.
IndexedDB apiroms-player conserva los estados bajo snes:<sha>:<ranura>;
las claves nes:<sha>:<ranura> no se migran ni se eliminan. La SRAM usa
OPFS bajo snes9x/apiroms-<sha>. Se valida identidad de ROM y version del
motor antes de importar. No existe sincronizacion de partidas entre equipos.
Limpiar los datos del navegador elimina sus guardados: exportarlos primero.

## Verificacion

Prueba real desde el Acer con Super Mario World (ESP).smc:
05c3f443-ec11-5e49-a2a7-b1ebde5dafc2. La prueba automatizada comprueba
fotogramas cambiantes, teclado, mando virtual, guardar/cargar, exportar,
importar, recuperar la partida tras recarga, ausencia de desbordamiento
movil y preservacion de un guardado NES de control.

Comandos: npm run check; node --test test/snes-play.test.mjs;
node scripts/smoke-snes-player.mjs. El ultimo requiere el entorno privado
de pruebas del Acer. Resultados en apiroms-data/reviews/snes-player.
La prueba de mando fisico y del navegador PS5 sigue pendiente. El nombre
ESP identifica el archivo elegido, no certifica cada texto dentro del juego.

## Licencia

El envoltorio del paquete no cambia la licencia del nucleo Snes9x:
su uso es personal/no comercial. Antes de distribuir o vender un producto
con este motor se debe revisar y resolver la autorizacion correspondiente.
Licencia oficial: https://github.com/snes9xgit/snes9x/blob/master/LICENSE
El texto completo se conserva en docs/licenses/SNES9X-LICENSE.txt.
