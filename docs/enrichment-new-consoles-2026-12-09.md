# Portadas y descripciones de las consolas nuevas

## Operacion en Acer

Servicio de usuario: apiroms-reviewed-metadata.service. Ejecuta scripts/continue-reviewed-metadata.mjs en /home/dmoir/apiroms-server. No instala nada en Aurora ni lee o modifica ROMs. No reactiva la deteccion de Drive.

El alcance es exclusivamente la lista de artefactos aprobados en /home/dmoir/apiroms-data/reviews/new-consoles-2026-12-09/plan.json: 4.333 archivos de 23 consolas. Los cuatro paquetes de sistema pendientes no participan.

Antes del inicio se conservaron manifest.json, metadata.json, inventario protegido y codigo del worker en metadata-before/ dentro del directorio de revision. verify-metadata-preserved.mjs comprueba cada entrada anterior y el SHA-256 de cada imagen anterior.

## Fuentes y coincidencias

- Se incorporaron 19 repositorios concretos de Libretro, comprobados contra sus submodulos oficiales: https://github.com/libretro-thumbnails/libretro-thumbnails/blob/master/.gitmodules
- Los indices se descargan una vez, de forma serial, verificando SHA de revision y subarbol sin truncar. Se reutilizan en los lotes siguientes.
- Portadas: coincidencia exacta de nombre o titulo normalizado y region cuando existe. Los hacks y etiquetas desconocidas no se eliminan para forzar coincidencias.
- Descripciones: entidad unica por titulo y plataforma en Wikidata, preferencia por texto de Wikipedia en espanol, guardando fuente, licencia y revision cuando existe.
- OpenBOR, PICO-8 y Sega Model 2/3 no tienen una fuente de portadas verificada en esta tanda. No se inventa una imagen. MAME y motores sin identidad de plataforma verificada no reciben descripciones especulativas.
- Las diferencias entre region, formato, variante y traduccion de la ROM no se presentan como verificadas a partir de una portada.

## Limites

Una peticion cada siete segundos, cache JSON de 30 dias y enfriamientos persistentes por familia de proveedor. Respeta Retry-After, 403, 429 y 503. Wikidata utiliza maxlag=5: https://www.mediawiki.org/wiki/Manual:Maxlag_parameter

Se prueba la recuperacion de Wikidata una vez, solo despues del enfriamiento. Si sigue saturado, las descripciones permanecen pausadas y las portadas pueden continuar. No se elimina una pausa silenciosamente ni se reintenta en bucle un proveedor bloqueado.

Cada lote solicita como maximo 12 nuevas portadas y 20 consultas de descripcion. Controlador limitado a 200 lotes; 512 MiB de RAM y 40% CPU. Presupuesto de imagenes ampliado con autorizacion a 2 GiB, conservando al menos 2 GiB libres. No se cambian las cuotas de descarga de ROMs.

## Progreso

El panel existente http://100.84.14.87:18861/catalog/ muestra recuentos reales por consola, portadas y descripciones; requiere Tailscale y su autenticacion habitual. Durante la preparacion de indices la cola indica esa fase y las cifras pueden seguir en cero.

Archivos de estado en el directorio de revision:

- index-progress.json: repositorios preparados y errores o enfriamientos.
- metadata-progress.json: avance por consola escrito por el worker durante los lotes.
- metadata-snapshot.json: fotografia detallada generada por scripts/reviewed-metadata-progress.mjs.

Para revisar desde SSH al Acer:

```sh
cd /home/dmoir/apiroms-server
node scripts/reviewed-metadata-progress.mjs
journalctl --user -u apiroms-reviewed-metadata -n 30 --no-pager
```

No hay una ETA fiable para las coincidencias pendientes: dependen de la cobertura del proveedor y de posibles pausas. Un lote terminado sin coincidencias no implica catalogo completo. No se alteran las portadas o fichas ya existentes para mejorar artificialmente el porcentaje.
