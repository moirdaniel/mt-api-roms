# apiRoms 0.6.0: deteccion automatica en Acer

## Flujo

Cada dos horas (y cinco minutos despues del arranque, con hasta dos minutos
de dispersion) systemd ejecuta un listado de las carpetas habilitadas en
console-sources.json. Solo se usan lsjson y metadatos de Drive: no se descargan,
renombran, mueven ni borran ROMs. El servicio y sus datos viven en Acer.

La identidad sigue siendo libraryId + fileId de Drive con los mismos algoritmos
legacyAlias/importId. Una segunda ejecucion no genera copias. Regiones distintas
conservan archivos independientes bajo las fichas agrupadas del panel.

Los registros existentes son inmutables para este escaneo. Cambios de nombre,
tamaño, ruta o MD5 conocidos y nombres ambiguos quedan para revision. No se
detectan duplicados de contenido leyendo ROMs ni se borran archivos ausentes.
BIOS, partidas, formatos ajenos y rutas inseguras se excluyen.

Se incorporan hasta 50 archivos nuevos por consola y 200 por ejecucion; el
inventario queda limitado a 15.000 archivos por el contrato actual de medios.
Los restantes se muestran como diferidos, no como errores. Algunas plataformas
siguen sin rutas habilitadas: no se inventan carpetas ni se escanean nubes ajenas.

Las fuentes de descarga nuevas se publican atomicamente y la API las incorpora
cada 15 segundos sin reiniciar ni cancelar transferencias. El manifiesto original
de NAS/Drive se conserva. Las fichas existentes y catalogEdits no se sobrescriben.

Los archivos recien descubiertos tienen prioridad en el siguiente lote de
portadas/descripciones. Se mantiene una sola cola, su cadencia, Retry-After,
presupuestos de memoria/espacio y pausas por proveedor. Si ya esta pausada por
cuota, almacenamiento o error, el escaneo NO la desbloquea automaticamente.
Un juego puede quedar pendiente si no hay una coincidencia confiable.

## Operacion

- Estado: systemctl --user status apiroms-drive-discovery.timer
- Registro: journalctl --user -u apiroms-drive-discovery.service
- Ejecutar ahora: systemctl --user start apiroms-drive-discovery.service
- Detener futuros escaneos: systemctl --user disable --now apiroms-drive-discovery.timer
- Detener tambien un escaneo activo: systemctl --user stop apiroms-drive-discovery.service

Tras una terminacion forzada, comprobar que no existe el contenedor
apiroms-drive-discovery activo antes de retirar drive-discovery.lock manualmente.
Nunca borrar un bloqueo de un escaneo vivo.

## Datos derivados

En /home/dmoir/apiroms-data:
- nas-real.json: inventario anterior mas descubrimientos (sin eliminaciones).
- nas-import-plan.json: candidatos para el siguiente lote de metadatos.
- catalog-media/drive-sources.json: fuentes nuevas y anteriores, privado.
- catalog-media/discovered.json: IDs prioritarios, maximo 1.000.
- catalog-media/scan.json: progreso seguro por consola para el panel.
- drive-discovery.lock: exclusion de escaneos simultaneos.

Los manifiestos privados no tienen rutas HTTP de acceso. La API solo publica
contadores y estados saneados. La version aparece debajo del titulo del panel.
Para revertir solo la automatizacion, deshabilitar el timer: los catalogos y
descargas que ya existen siguen disponibles. No restaurar Mongo para desactivarla.

## Validacion del 6 de diciembre de 2026

58 pruebas correctas en apiroms_test, incluidos deteccion idempotente, archivos
ambiguos/cambiados y nuevas fuentes sin alterar transferencias pendientes.
Primer escaneo real: 20 consolas, 5.746 archivos listados, 5.690 existentes,
56 excluidos por validacion y cero archivos nuevos incorporados. Termino sin
errores; el timer quedo con su siguiente ejecucion programada.
No habia archivos nuevos compatibles en esa ejecucion, por lo que la adicion
de archivos nuevos se verifico en pruebas aisladas, no inventando ROMs en Drive.
Las huellas de los documentos existentes, sus IDs, ajustes editoriales y
transferencias coincidieron antes/despues. UI de escritorio y movil sin errores,
version 0.6.0 debajo del titulo y estado de deteccion visible.
Respaldos en backups/app-before-discovery.tar y mongo-before-discovery.archive.gz.
