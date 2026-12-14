# Tareas independientes de metadatos

El controlador scripts/continue-independent-metadata.mjs procesa portadas e informacion de forma separada. Portadas: cover-limit=12 y description-limit=0. Informacion: cover-limit=0 y description-limit=20. Se ejecutan serialmente bajo el lock compartido para evitar escrituras simultaneas en los manifiestos; una pausa de proveedor en una tarea no impide ejecutar la otra.

Incluye el catalogo vigente, tambien los nuevos archivos de PSX. No modifica Drive, ROMs, Aurora ni ajustes editoriales manuales. Conserva presupuesto de portadas de 2 GiB, reserva de disco de 2 GiB, limite de 512 MiB de RAM y 40% CPU.

Estado separado: /home/dmoir/apiroms-data/catalog-media/independent-queues.json. La actividad actual tambien se publica en queue.json y metadata.json para el panel existente.

El controlador verifica una vez la recuperacion de Wikidata tras el enfriamiento, sin omitir maxlag ni Retry-After. No reinicia una tarea pausada automaticamente en bucle. Limite de seguridad: 100 tandas.

Servicio iniciado para esta tanda: apiroms-independent-metadata-20261210.service. Primer avance confirmado: 10.098 a 10.100 portadas. Las coincidencias ambiguas permanecen pendientes.
