# Portadas sin bloquear descripciones

El bloqueo observado era real: el worker antiguo conservaba un lock global
y publicaba tanto manifest.json como metadata.json durante todo el lote.
La tarea en espera no descargaba mientras las descripciones estaban activas.

apiroms-covers.service ahora ejecuta independent-covers.mjs. Escribe solo
supplemental-manifest.json, los PNG nuevos y cover-task.json. No escribe
metadata.json. La API une ambos manifiestos por identificador sin duplicados.
Un worker antiguo de descripciones puede seguir publicando su copia del
manifiesto principal sin perder las portadas del manifiesto adicional.

Los nuevos workers antiguos de portadas comparten independent-covers.lock;
si esta ocupado omiten portadas y no interfieren con las descripciones.
Al arrancar incorporan el manifiesto adicional para no volver a descargarlo.
No se debe borrar supplemental-manifest.json: contiene procedencia y cobertura.

MAME usa su DAT dedicado para traducir nombres cortos a referencias de
portadas de su propio indice. No reutiliza nombres de FBNeo. Se mantiene
la verificacion de blobs Git y los limites de descarga y de imagen.

Por ejecucion: hasta 120 coincidencias, cadencia compartida de 7 segundos,
presupuesto total 2 GiB y reserva 2 GiB. Los proveedores transitorios causan
una pausa de al menos una hora y respetan Retry-After. Errores de integridad
o espacio bloquean para revision manual. No se fuerzan coincidencias.

Actividad muestra el estado independiente y nuevas portadas de esta ejecucion.
El timer de 12 horas sigue habilitado en el Acer. No depende del PC ni de SSH.
Las ROMs, partidas, Aurora y credenciales no se modifican.

    systemctl --user status apiroms-covers.service
    journalctl --user -u apiroms-covers.service

Para detener solo futuras ejecuciones:

    systemctl --user disable --now apiroms-covers.timer
