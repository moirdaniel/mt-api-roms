# Reescaneo PSX

Se enumero Google Drive en solo lectura. La raiz anterior de PS1 devolvio cero archivos y la carpeta actual Emulation/ROMs/Sony/psx tenia otro ID. Se agrego la raiz verificada sin quitar la anterior ni reemplazar las fuentes de los archivos existentes.

Resultado: 587 archivos enumerados, 553 nuevas altas, 20 auxiliares o formatos excluidos, seis casos ambiguos y ocho copias con igual tamano/MD5 pendientes. No se descargaron ni modificaron ROMs. Los pendientes no se borraron.

PlayStation queda con 557 archivos y 550 fichas agrupadas. Catalogo general: 17.480 archivos. El numero de fichas es conservador; no se declara que todos los titulos esten curados. Las versiones mantienen sus IDs y descargas independientes.

Inventario anterior verificado sin cambios por digest y fecha de corte. Respaldos de snapshot, fuentes, configuracion y resultados en /home/dmoir/apiroms-data/reviews/psx-scan-2026-12-09/.

Las tareas son independientes: el escaneo solo importa inventario. No arranca portadas ni informacion. La busqueda de portadas debe ejecutarse con description-limit=0; la de informacion con cover-limit=0, usando el alcance PSX aprobado y las pausas de su proveedor. No se invoco run-discovery.mjs, porque ese controlador inicia enriquecimiento tras el escaneo.

La API se recreo para recoger la nueva raiz de configuracion y reconstruyo su indice derivado. No se conecto a Aurora ni se tocaron partidas.
