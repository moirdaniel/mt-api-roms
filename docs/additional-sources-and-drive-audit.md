# Fuentes adicionales y revision de archivos nuevos

GameTDB publica Wii/GameCube en
https://www.gametdb.com/Wii/downloads . Se usa el ZIP oficial en espanol con
GAMECUBE=1 y WIIWARE=1. Limites: 8 MiB descargados, 64 MiB XML, sin DTD ni
entidades, unicamente wiitdb.xml sin extraer rutas del archivo ZIP.
No hay lectura de contenido de ROMs.

Las descripciones requieren ID de juego, titulo exacto y plataforma compatibles.
Se conserva la procedencia y hash del indice; no se afirma la version o idioma
de la ROM por el idioma del texto. Las fichas existentes tienen prioridad.
Los derechos de la fuente se conservan; no se asigna una licencia libre inventada.
metadata-extra.json complementa el archivo original sin sobrescribirlo.
El temporizador apiroms-gametdb.timer revisa cada 24 horas.

La tarea de portadas ahora consulta tambien GameTDB dentro de su ejecucion
independiente, respetando el historial de 404 y las pausas del requester.

audit-new-drive-files.mjs ejecuta exclusivamente listados rclone usando las
credenciales de lectura ya configuradas. Escribe el informe privado
reviews/drive-new-files.json; no importa, renombra ni elimina archivos.
La deteccion usa las reglas existentes por consola y conserva los identificadores.

Revision del 14-12-2026: 212 nuevos candidatos en 7 plataformas. Deben revisarse
antes de importarlos, en especial versiones o duplicados aparentes de PSX.
El descubridor antiguo tiene un tope global de 15.000 y no debe lanzarse sin
corregirlo y probarlo: el catalogo ya supera ese limite. No se activo ese escaneo.

IGDB se evaluo como siguiente alternativa. Requiere validar su integracion,
atribucion y credenciales; esta mejora no copia secretos desde otros servicios.
