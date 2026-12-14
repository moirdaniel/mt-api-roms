# Nombres visibles verificados

Extension a todas las plataformas: FBNeo y MAME usan DATs distintos de
libretro-database. El DAT MAME consolidado es historico: solo se usa como
referencia del titulo, no para afirmar version o compatibilidad del ZIP.
MAME no reutiliza el DAT FBNeo. El importador elimina claves ambiguas.
Para las otras plataformas se usan indices completos de libretro-thumbnails,
fijados por revision y acotados a la plataforma correcta. Se admiten solo
coincidencias exactas; los hacks y etiquetas desconocidas quedan pendientes.
Los guiones bajos ambiguos de los indices no sustituyen titulos existentes.
Cada nombre almacena procedencia, evidencia y el identificador original.

Pendiente significa sin referencia automatica inequivoca, no que el nombre
actual sea incorrecto. Los nombres existentes se conservan en esos casos.
Actividad incluye una tabla de nombres verificados y pendientes por consola.
Los titulos manuales siempre tienen prioridad; los grupos no se recombinan.

FBNeo utiliza nombres cortos de ROM como digdug.zip. La tarea
apiroms-titles.service relaciona cada ZIP con el indice DAT existente de FBNeo
por nombre exacto, sin comparacion aproximada ni reglas entre consolas.
El DAT proviene de libretro-database; su URL y SHA-256 quedan en el informe.
La tarea reutiliza este indice validado; no descarga un DAT nuevo cada dia.

El temporizador apiroms-titles.timer comprueba cada 24 horas y al arrancar.
Solo escribe catalog-media/automatic-titles.json de forma atomica.
No cambia nombres de archivos, Mongo, identificadores, agrupaciones,
descargas, ROMs originales, partidas o Aurora. Puede ejecutarse mientras
se procesan portadas y descripciones porque utiliza un archivo y lock propios.

El titulo manual del mantenedor siempre tiene prioridad. Sin coincidencia
exacta se conserva el nombre anterior y se registra pendiente de revision.
Actividad muestra cuantos nombres fueron identificados y cuantos faltan.
La busqueda del catalogo agrupado admite el nombre corregido y el archivo.

Reversion: deshabilitar el timer y mover automatic-titles.json a un respaldo
fuera de catalog-media; reiniciar la API para descartar su ultima copia valida.
Los nombres manuales y las ROMs no cambian. No eliminar respaldos para revertir.

    systemctl --user list-timers apiroms-titles.timer
    journalctl --user -u apiroms-titles.service
    systemctl --user disable --now apiroms-titles.timer

Las consolas sin indice confiable disponible conservan sus nombres actuales.
No se aplica el DAT de FBNeo a MAME ni a Neo Geo.
