# Revision de portadas PSX e informacion

Se comprobo Wikidata con maxlag=5 y el requester compartido. La respuesta fue maxlag; se conserva el enfriamiento y no se elimina la pausa para forzar consultas. La tarea de informacion permanece independiente de las portadas.

Se revisaron los 58 nombres PSX pendientes. scripts/lib/psx-cover-reference.mjs agrega equivalencias conservadoras para errores concretos de escritura, abreviaturas claras y el tag compacto EnFrDeEsIt. La equivalencia solo se usa si existe una imagen coincidente en el indice oficial de la misma plataforma. Se registra reviewed-psx-title-reference, matchedTitle y referenceOnly; no se cambia el nombre de archivo, idioma, region, formato o identidad de la ROM.

Mods, hacks, demos, titulos ambiguos y juegos distintos con nombres parecidos no se asignan automaticamente. Ejemplos mantenidos pendientes: Winning Eleven 2020, The Contra Adventure, Batman Forever y Hugo 3. No se sustituye un juego por otra entrega para obtener una imagen.

Pruebas focalizadas de equivalencias, preservacion del nombre y regresion de coincidencias aprobadas en el Acer. Se inicio apiroms-independent-metadata-psx-retry.service con 512 MiB de RAM y 40% CPU, presupuesto de imagenes de 2 GiB y reserva de disco de 2 GiB. El controlador ejecuta portadas e informacion con limites separados y escrituras seriales.

Primer avance confirmado: tres portadas adicionales, desde 10.595 a 10.598. El progreso posterior se publica en catalog-media/metadata.json e independent-queues.json. No se modificaron Aurora ni ROMs originales.
