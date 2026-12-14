# Lotes de metadatos en Acer

Todo el procesamiento, las imágenes, las respuestas de proveedores y el progreso quedan en el Acer. En Windows se conserva únicamente el código fuente; no se recrean los datos, las dependencias ni los contenedores locales.

## Lote actual

Servicio de usuario `apiroms-enrichment-batch.service`, sin reinicios automáticos frente a cuotas. Límite de memoria de 512 MiB y CPU del 40 %. Este lote busca hasta 12 nuevas portadas inequívocas y revisa hasta 100 archivos para descripciones. No significa que todo el inventario quedará cubierto.

Panel privado: http://100.84.14.87:18861/catalog/. El bloque **Metadatos** se actualiza cada diez segundos y muestra portadas, descripciones y pendientes por consola. La API recarga los manifiestos sin reiniciarse. Una coincidencia dudosa no se cuenta como completada.

## Proveedores y seguridad

- Portadas: índices existentes de Libretro, leídos sin modificar archivos del trabajador de Aurora. Solo imágenes PNG regulares, coincidencia única, sin sustituir una región explícita por otra y con verificación del hash de Git del contenido descargado.
- Descripciones: Wikidata y Wikipedia. Coincidencia de título exacto normalizado y plataforma declarada, sin mezclar hacks, traducciones o anotaciones desconocidas. Se conserva idioma, enlace, licencia y fecha. Español cuando existe; inglés identificado en caso contrario.
- Una sola petición externa cada siete segundos. Respuestas JSON en `/home/dmoir/apiroms-data/provider-cache`, reutilizadas durante treinta días.
- HTTP 429/503 respeta `Retry-After` y pausa el lote; si no existe, espera mínima conservadora. HTTP 403 pausa al menos una hora, sin intentar eludir el bloqueo. La espera se conserva en disco: reiniciar el proceso no la elimina.
- El servicio no reintenta en bucle ni cambia de IP/proveedor para evitar una cuota. Tras una pausa hay que revisar el estado antes de iniciar otro lote.
- No se escriben ROMs, partidas, configuración de emuladores, cadena de PS5 ni archivos de Aurora.

Política oficial: https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits

## Operación en el servidor

```sh
systemctl --user status apiroms-enrichment-batch.service
journalctl --user -u apiroms-enrichment-batch.service --no-pager -n 30
```

Los manifiestos y el reporte permanecen en `/home/dmoir/apiroms-data/catalog-media` y `/home/dmoir/apiroms-data/catalog-enrichment-report.json`. Se preservan las asociaciones e imágenes existentes. No iniciar simultáneamente un segundo trabajador: el archivo de bloqueo protege esos manifiestos.

Pruebas del control de cuotas, caché y coincidencias: `node --test test/provider-request.test.mjs`, ejecutado en el Acer. Los archivos temporales de prueba se crean allí y se retiran al terminar.
