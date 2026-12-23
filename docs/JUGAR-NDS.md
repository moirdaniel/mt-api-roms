# Nintendo DS en Jugar

Beta con Pilas-melonDS, revision fija 4aee467df214df7f2f346bcba2219dd7bfafc4b2 (GPL-3.0). Binarios verificados con SHA-256 y servidos desde apiRoms.

- Cartuchos NDS o ZIP con un solo NDS, hasta 128 MiB; copia verificada, originales sin cambios.
- Dos pantallas verticales, horizontales o una sola. La pantalla inferior acepta raton y tactil. Mando estandar: stick derecho mueve el lapiz y R2 pulsa.
- Teclado configurable, mando, pausa, reinicio, audio, pantalla completa y selector de juegos.
- Tres ranuras, autoguardado, exportacion/importacion y memoria de cartucho en IndexedDB. Espacio independiente `nds:SHA256:ranura`; no modifica otros guardados.
- Arranque directo DS con FreeBIOS del motor. No se habilitan DSi, NAND, microfono, camara ni Wi-Fi.
- Los guardados siguen siendo locales a este navegador; exportarlos antes de borrar los datos del sitio.

## Nintendo 3DS: pendiente

Existe un port experimental [Azahar Web](https://github.com/Shubin123/azahar_web), pero no se habilita en produccion hasta validar su consumo de memoria, aislamiento entre origenes, formatos y guardados en un entorno separado. No se cambian los limites ni las cabeceras globales de apiRoms. No se convierten ni descifran archivos.

Pruebas: `node --test test/nds-play.test.mjs` y `node scripts/smoke-nds-player.mjs` en el Acer. Las pruebas con mando virtual no sustituyen la comprobacion con el mando fisico.

## Resultado de validacion

Prueba real aprobada con `Battle of Giants Mutant Insects.nds`: imagen no vacia y en movimiento, teclado, mando virtual, tactil, disposicion horizontal/vertical, guardado/carga, exportacion/importacion y continuacion al recargar. Las claves de guardado de los siete sistemas anteriores permanecieron intactas en el navegador aislado de pruebas. Sin desbordamiento horizontal a 390 px.

El cartucho de demostracion de Mario & Luigi: Bowser's Inside Story quedo en pantalla blanca; no se garantiza compatibilidad universal. Los archivos 7z no se anuncian como jugables: esta beta admite NDS y ZIP de un unico cartucho. No se ha validado el mando fisico del usuario.

Informe privado: `/home/dmoir/apiroms-data/reviews/nds-player/result.json`. Categoria online: ocho sistemas habilitados y 57 plataformas pendientes en el catalogo revisado.
