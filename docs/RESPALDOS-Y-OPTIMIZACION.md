# Respaldo automatico de apiRoms en Acer

Servicio: apiroms-backup.service. Timer diario 04:15 America/Santiago,
con hasta cinco minutos de variacion y Persistent=true si el equipo estaba apagado.
Ubicacion: /home/dmoir/apiroms-data/backups/automatic-v1.

Primer respaldo verificado: snapshot-20261222T205148032180Z.json,
11840 archivos, 1132277063 bytes de objetos, databaseRestoreVerified=true.
Restauracion comprobada en contenedor aislado; servicio termino con exito.

Incluye dump comprimido MongoDB apiroms_lab, catalog-media (imagenes y fichas),
manual-covers, provider-settings, provider-indices, reviews, nas-real.json,
nas-import-plan.json, rutas console-sources.json y copias locales verificadas
de transferencias ready. Los originales Drive/NAS no se leen ni se modifican.
Credenciales OAuth/rclone, claves API y Mongo no se copian; requieren custodia
privada separada. No se copian archivos vivos de WiredTiger ni provider-cache.

Objetos por SHA-256: una copia de cada contenido identico. Siete snapshots
verificados retenidos; solo se rotan snapshots y objetos propios de automatic-v1,
nunca respaldos anteriores de otras carpetas. Presupuesto 3 GiB, reserva 3 GiB.
Ante falta de espacio falla con estado privado sin borrar datos de las apps.

Mongo se verifica antes/despues del dump por hashes de colecciones persistentes,
sin bloquear escrituras ni detener workers. Los heartbeats/leases transitorios
no invalidan esa comparacion. Si el catalogo cambia, reintenta hasta tres veces.
Cada dump se restaura en un contenedor Mongo aislado sin red ni puertos; se
comparan hashes y recuentos. Solo se publica el snapshot si pasa la restauracion
y las referencias/hashes de las portadas son validos. La prueba se elimina al
terminar. Las tareas e imagenes se capturan desde archivos publicados atomicos;
no es una instantanea distribuida a un mismo microsegundo entre JSON y Mongo.

Copias descargadas ausentes se registran sin eliminar fichas ni impedir proteger
los metadatos. Los bytes presentes deben coincidir con SHA y tamano registrados.

Estado: automatic-v1/status.json. Un snapshot contiene files con ruta relativa,
sha256 y byteSize; el contenido esta en objects/<sha256>. No es un ZIP monolitico.
Para restaurar: materializar en directorio separado, verificar todos los hashes,
restaurar mongodb/catalog.archive.gz en Mongo 8 aislado y comprobar catalogo e
imagenes antes de planificar reemplazar una instalacion. No copiar sobre el
servidor operativo sin una ventana de restauracion y respaldo previo.

Operacion:
systemctl --user status apiroms-backup.service apiroms-backup.timer
systemctl --user start apiroms-backup.service
systemctl --user stop apiroms-backup.timer
No se publica ningun puerto nuevo. Directorios y archivos privados para dmoir.

Limitacion: respaldo en el mismo disco protege frente a borrados/logica de la
aplicacion, pero NO frente a la averia o perdida del Acer. Falta una segunda
copia en otro disco o destino remoto autorizado; no se subio nada a nubes.

## Analisis de imagenes

Prueba sobre 80 imagenes distribuidas del catalogo de 11715, sin modificar
originales. PNG de la muestra 3552537 bytes. WebP lossless: 3075950 (-13.4%).
WebP calidad 82: 1467542 (-58.7%). AVIF calidad 55: 847130 (-76.2%).
El ahorro con perdida no prueba equivalencia visual; debe revisarse calidad.
Reporte privado reviews/cover-format-benchmark.json. Los porcentajes son de la
muestra y no garantizan igual ahorro sobre todo el catalogo.

Recomendacion: conservar PNG compatible con Aurora y evaluar variantes WebP
para web con negociacion de formato y cache limitada. No generar todas las
variantes por adelantado mientras haya poco disco. AVIF exige probar soporte
de clientes y coste de CPU. PNG y manifiestos actuales permanecen intactos.

### WebP implementado en el panel

El panel pide `?variant=thumbnail` (240 px de ancho) para cuadriculas y
`?variant=detail` (hasta 640 px) para la ficha. Se conserva la proporcion,
sin ampliar imagenes pequenas ni recortar portadas. Calidad WebP 82.
La ruta sin variante sigue sirviendo PNG: no requiere cambios en Aurora.
Si falta una variante o falla su integridad, la API utiliza el original PNG.
No se transforma ninguna imagen durante una peticion HTTP.

`catalog-media/optimized-v1/` contiene derivados por SHA-256 del original:
imagenes identicas comparten la misma variante. Los JSON laterales permiten
verificar origen, tamano e integridad antes de servir cada derivado.
Las respuestas siguen siendo privadas/autenticadas; cache de una hora con
ETag y respuestas 304. Las imagenes web usan carga diferida y decoding async.

`apiroms-optimize-covers.service` genera secuencialmente en segundo plano,
CPUQuota 25%, memoria maxima 256 MiB y prioridad baja. Presupuesto 512 MiB
para derivados y reserva de 3 GiB libres. No elimina originales ni otros
datos para liberar espacio; se pausa si llega al limite. Reutiliza derivados
verificados y solo conserva WebP cuando pesa menos que el PNG original.
`apiroms-optimize-covers.timer` revisa diariamente a las 06:30, con hasta
15 minutos de variacion; recupera ejecuciones omitidas al volver a encender.
Las imagenes incorporadas por las colas usan PNG hasta la siguiente pasada.

Operacion en Acer:

```sh
systemctl --user status apiroms-optimize-covers.service
cat /home/dmoir/apiroms-data/catalog-media/optimized-v1/status.json
systemctl --user start apiroms-optimize-covers.service
```

Reversion sin borrar datos: detener el timer/worker y retirar las peticiones
de variantes del helper `image` en `web/app.js`; PNG y sus rutas no cambian.
Los derivados son regenerables. El respaldo de catalog-media tambien los
incluye, sujeto al presupuesto global del respaldo.

Validacion inicial HTTP sobre una portada real: PNG 553347 bytes,
miniatura WebP 25184 bytes y detalle WebP 69804 bytes; no es un promedio
del catalogo. Las tres respuestas devolvieron 200 y 304 al revalidar;
la peticion anonima devolvio 401. El PNG servido conserva su SHA original.

Fuentes:
https://www.mongodb.com/docs/database-tools/mongodump/
https://sharp.pixelplumbing.com/api-output/
