# Sincronización del catálogo del Acer

## Diferencia encontrada

Los manifiestos y la API tenían los mismos recuentos. La interfaz actualizaba el bloque de metadatos, pero no las tarjetas ya abiertas, y mantenía los filtros de disponibilidad al navegar desde un contador. Además, la caché de los archivos de interfaz podía conservar una versión anterior durante cinco minutos.

## Correcciones

- Datos solicitados con `cache: no-store` y archivos de interfaz servidos sin caché persistente. Las portadas conservan su caché porque su contenido se verifica y no se reemplaza.
- El catálogo visible se recarga cuando cambian los recuentos, manteniendo página, búsqueda, vista y posición. Si se está leyendo una ficha o escribiendo una búsqueda, la actualización se difiere para no interrumpir.
- Botones para actualizar catálogo y ficha. Identificación visible `Acer · 0.4.1` y hora de consulta.
- Filtros `metadata=covered`, `described`, `missing-cover` y `missing-description`, además de `all`. Los totales corresponden a archivos visibles del propietario, no a coincidencias inventadas.
- Los contadores por consola abren el filtro correspondiente y restablecen la disponibilidad a todos los archivos. Genesis y Mega Drive se agrupan del mismo modo en el catálogo y en el progreso.
- Acceso directo a los juegos con texto: http://100.84.14.87:18861/catalog/?metadata=described

Puede hacer falta recargar una vez una pestaña que ya tenía el JavaScript anterior. No es necesario borrar ni recrear cuentas, bibliotecas o datos.

## Continuación automática

`apiroms-catalog-queue.service` en el Acer espera a que termine un trabajador existente y ejecuta tandas secuenciales. Conserva el bloqueo de exclusión, caché y esperas de proveedores. Se detiene si recibe un error o aviso de cuota, si falta espacio, al agotarse las coincidencias elegibles o al llegar al límite de seguridad de 200 tandas. No salta las pausas ni vuelve a intentar automáticamente una cuota.

El estado se guarda en `/home/dmoir/apiroms-data/catalog-media/queue.json`, se valida en la API y aparece en el progreso del panel. No hay dos trabajadores editando los manifiestos simultáneamente. El procesamiento continúa en el servidor sin que Windows esté encendido.

Se amplió la lectura de etiquetas compartidas `mul` en Wikidata. Las plataformas Genesis/Mega Drive, Master System y PS2 usan identificadores canónicos y comprueban el nombre recibido antes de asociar juegos. Se vuelven a revisar únicamente negativas del emparejador anterior; no se reemplazan descripciones confirmadas ni identificadores del inventario.

## Pruebas

52 pruebas de API aprobadas, más cinco pruebas de proveedor, cadencia, persistencia de cuota y coincidencia de plataforma. La comprobación visual y funcional se ejecuta solo en el Acer con `scripts/test-panel-sync.mjs`: datos reales, filtro de descripciones, enlace a fuente, refresco automático mediante una respuesta simulada solo dentro del navegador y escritorio/móvil sin desbordamiento. Los artefactos quedan en `/home/dmoir/apiroms-data/logs/panel-sync-*`; la simulación no escribe en los datos reales.

No se modifican Aurora, sus ajustes, ROMs, partidas, Samba ni la cadena de las consolas.
