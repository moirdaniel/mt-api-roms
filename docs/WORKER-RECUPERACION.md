# Recuperacion del worker en Acer

El 6 de diciembre de 2026 el lote 13 se detuvo con `worker_error`.
El registro antiguo no guardaba la excepcion original: no permite afirmar
si fue un timeout u otra causa. La prueba controlada posterior avanzo sin
reproducir el error, conservando el progreso existente.

El worker ahora registra nombre, codigo y stack de la excepcion en journal.
Los fallos de transporte, lectura incompleta y JSON invalido se clasifican
como `provider_unavailable`. Se permite un solo reintento por solicitud para
fallos de conexion o de lectura del cuerpo, tras al menos 30 segundos. Cada
intento tiene un timeout de 45 segundos incluyendo la lectura; los fragmentos
recibidos antes de un corte se descartan y nunca entran en cache. Si falla el
segundo intento, se pausa. JSON invalido tambien puede reintentarse dentro del
mismo maximo de dos intentos. El exceso de tamaño y los errores HTTP no se
reintentan por esta via.
Los limites 403/429/503 mantienen su cooldown persistente y Retry-After.

Consultar `journalctl --user -u apiroms-catalog-queue.service` en el Acer.
No borrar cooldowns, checks, manifest ni bloqueos de procesos vivos.
La cola conserva sus limites de CPU, RAM, almacenamiento y cadencia.
Estas tareas solo escriben metadatos y portadas derivados; no ROMs ni Aurora.

## Fallo de lectura de respuesta

El lote 2 se detuvo el 6 de diciembre a las 23:17 UTC (20:17 en Chile) dentro
del lector del cuerpo HTTP, con codigo de timeout 23. El reintento anterior
solo cubria fetch hasta recibir los encabezados: no cubria la lectura posterior.
Se amplio a la transferencia completa, manteniendo un maximo de dos intentos
totales por solicitud (no dos de conexion mas dos de lectura).
Los registros nuevos incluyen etapa connect/body, host, causa y hash de la
solicitud sin credenciales. Los cooldowns existentes se conservan.
Las pruebas reproducen el corte parcial, la recuperacion y la cache limpia,
ademas de verificar que los errores HTTP no se reintentan como errores de red.

Validacion de esta recuperacion: 18 pruebas correctas en Acer. La tanda real
de cuatro archivos completo sin errores e incorporo tres descripciones (995->998).
Se conservaron exactamente las 5.635 portadas y 995 descripciones del respaldo;
se verificaron tambien las imagenes y las huellas de inventario/transferencias.
Evidencia en logs/body-recovery-verification.json. Cola general reanudada tras
la prueba. No se eliminaron cooldowns ni se alteraron los limites del proveedor.

## Respuesta de API rechazada, 7 de diciembre

El lote 34 paro al validar JSON/error de API (no al conectar o leer el cuerpo).
La respuesta fallida no estaba guardada: no puede afirmarse su codigo original.
La consulta pendiente encontrada en el cache de busqueda ya respondio
correctamente al revisarla. Ahora se guarda apiCode/etapa/host/hash de solicitud.

Una respuesta transitoria interna de API o JSON invalido admite un reintento
con espera, compartiendo el limite global de dos intentos por solicitud. Errores
permanentes de API siguen pausando y nunca se convierten en una falta de juego.
ratelimited, maxlag y readonly dentro de JSON HTTP 200 generan cooldown
persistente respetando Retry-After. No se borraron los cooldowns existentes.
Las peticiones no interactivas a Wikidata llevan maxlag=5; se reutiliza el cache
existente porque ese parametro no cambia los resultados exitosos de la consulta.
Referencia: https://www.mediawiki.org/wiki/Manual:Maxlag_parameter

Validacion: 21 pruebas correctas en Acer. La prueba real de cuatro archivos
anadio tres descripciones (2.631->2.634), preservando las 6.043 portadas y todas
las descripciones anteriores. Verificacion de imagenes/API y huellas de
inventario/transferencias correctas. Cola reanudada tras comprobarlo.
Evidencia: logs/api-recovery-verification.json.
