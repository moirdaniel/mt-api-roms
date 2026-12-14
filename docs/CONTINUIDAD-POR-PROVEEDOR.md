# Regla de continuidad por proveedor

Una pausa del proveedor de descripciones no detiene las portadas, y viceversa.
Se conserva un solo worker y el bloqueo existente: las tareas se ejecutan en
lotes secuenciales, nunca en paralelo sobre el mismo manifiesto.

metadata.json conserva taskPauses.covers y taskPauses.descriptions con causa,
espera y fecha. El controlador calcula los limites de cada lote: una tarea
pausada recibe limite cero y no hace consultas a su proveedor. La espera
vencida NO borra automaticamente la pausa. Para volver a habilitar la tarea,
se requiere comprobar el proveedor y ejecutar una prueba autorizada de esa
tarea; un lote exitoso con limite positivo limpia solo su pausa.

Las portadas continuan de 12 en 12, con cadencia, checksums, presupuesto y
reserva de disco existentes. Descripciones y resultados negativos confirmados
no se reinician entre lotes. Si no quedan coincidencias en la tarea disponible,
la cola se marca pausada esperando la otra, no como catalogo totalmente completo.

Errores de espacio, corrupcion, worker desconocido o pausas sin tarea identificada
siguen deteniendo toda la cola para inspeccion. No se borran cooldowns. Si ambas
tareas estan pausadas, no se ejecuta ninguna. El limite de seguridad de 200 lotes
se conserva.

La pausa maxlag ya existente se migra una vez con isolate-maxlag-pause.mjs,
solo con workers cerrados y comprobando la causa. Se respaldan manifiesto y
metadatos antes de añadir la marca. No cambia Aurora, ROMs, IDs ni descargas.
El detalle de queue.json indica Covers only; descriptions remain paused.

Esta regla queda en el codigo del servicio del Acer; no depende de este chat
ni de mantener Windows encendido. Las pausas se consultan en metadata.json
y los registros con journalctl --user -u apiroms-catalog-queue.service.

Validacion: 24 pruebas correctas. En la ejecucion real se verifico el paso a
la segunda tanda con 12 portadas nuevas, 6.055 portadas anteriores conservadas
y 2.634 descripciones sin cambios. El archivo de ultima solicitud a Wikidata
y su cooldown permanecieron identicos. Se verificaron 6.067 imagenes y las
huellas de inventario, ajustes y descargas. Evidencia en
logs/task-isolation-verification.json. La cola sigue en modo solo portadas.
