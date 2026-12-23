# Proveedores por consola

Panel privado Acer: /catalog/ -> Proveedores. Este modulo configura las
fuentes de imagenes y descripciones mediante un selector separado, sin cambiar
credenciales ni reemplazar contenido ya existente.

Seleccionar consola, habilitar busqueda y fuentes compatibles, maximo 1-12
imagenes por tanda y espera 7-60 segundos. No hay URLs ni comandos arbitrarios.
MAME muestra 2003+, 2010 y 2015; las consolas compatibles muestran Libretro
y GameTDB. Sin fuente compatible, guardar esta deshabilitado.

Se necesita la clave de administrador para guardar (no la de dispositivo).
No se almacena la clave en navegador ni en el archivo de configuracion.
GET /api/v1/catalog/provider-settings requiere sesion o credencial de lectura.
PUT /api/v1/admin/provider-settings/:id exige administrador y esquema estricto.
El guardado requiere revision vigente; los cambios concurrentes devuelven 409.

Persistencia: apiroms-data/provider-settings/settings.json. Volumen separado
del catalogo de medios; escritura atomica y lock exclusivo. El worker host
lee el mismo archivo una sola vez por tanda. No reiniciar la cola para aplicar.
settingsRevision en cover-task.json permite comprobar la aplicacion.

Los cooldowns por familia y Retry-After no se modifican desde el formulario.
Estados del proveedor se consultan, no se fuerzan reintentos. Presupuestos de
almacenamiento y limites globales siguen en el worker. Deshabilitar no borra
portadas ni catalogo. No se tocan ROMs, Aurora ni partidas.

## Descripciones

Selector Descripciones: por consola habilitar Wikidata, Wikipedia y GameTDB
cuando sean compatibles. Wikidata verifica titulo y plataforma; Wikipedia
requiere esa identificacion y no puede activarse sin Wikidata. Puede usarse
solo Wikidata. Limite 1-20 juegos consultados por consola/tanda y espera
7-60 segundos para solicitudes externas. Un juego puede requerir varias
solicitudes; no es una cuota de solicitudes HTTP. GameTDB usa indice local,
sin una consulta externa por juego; la espera no altera el refresco del indice.

Estado Wikimedia con maxlag, cooldown y pausa del worker, sin botones para
eludir limites. GET /api/v1/catalog/description-settings y PUT administrador
/api/v1/admin/description-settings/:id. Persistencia independiente en
provider-settings/descriptions-settings.json con lock y revision propios.
No se modifica settings.json de portadas. Ambos workers de descripciones
(enrich-catalog y el importador GameTDB) leen los ajustes al iniciar su tanda.
No se reinician tareas ni se despejan checks o pausas al guardar. Las fichas
existentes se conservan; esto gobierna consultas/importaciones futuras.

Pruebas adicionales: scripts/test-description-settings.mjs comprueba limites,
dependencia y ausencia de llamadas con Wikidata deshabilitado; el test TS
verifica archivos/revisiones independientes. Validacion live: 401 anonimo,
403 dispositivo, 400 intervalo inseguro/dependencia, 200 guardado de valores
actuales y 409 revision vieja. Hash de configuracion de portadas intacto.

Pruebas: test/provider-settings.test.ts y scripts/test-provider-settings.mjs.
Verificacion live: lectura anonima 401, escritura dispositivo 403, intervalo
inseguro 400, guardado sin cambiar valores 200, revision vieja 409. Navegador
desktop y movil: fuentes MAME visibles, sin errores JS ni overflow horizontal.
