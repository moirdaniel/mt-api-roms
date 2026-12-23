# Cola autonoma de portadas en Acer

Servicio existente apiroms-covers.service ejecuta scripts/cover-chain.mjs.
Timer cada 15 minutos, con estado persistente de admision: no implica consultas
al proveedor cada 15 minutos cuando existe una pausa o no hay coincidencias.

- Si una tanda termina con nuevas imagenes, espera 60 segundos y continua.
- Cada tanda conserva maximo 12 flyers MAME y 120 imagenes globales.
- Maximo 20 tandas por activacion; despues cede al siguiente ciclo del timer.
- Sin coincidencias nuevas: espera 12 horas antes de otra revision.
- Limite/proveedor no disponible: respeta nextAttemptAt, minimo una hora.
- Bloqueo de almacenamiento, integridad o error: revision manual, sin reset.
- Presupuestos existentes 2 GiB de imagenes y 2 GiB de reserva, sin cambios.
- El requester conserva cadencia de 7 segundos y pausas por familia.
- No reinicia una tanda activa. systemd serializa el servicio y el worker
  conserva su lock exclusivo frente a otros workers.

Estado de la cadena: apiroms-data/catalog-media/cover-chain.json.
Estado de cada tanda: catalog-media/cover-task.json (newCovers solo esa tanda).
Informes completos: reviews/pending-all-covers.json.

X68000: reviews/x68000-candidates.json se genera al iniciar una activacion.
Contiene candidatos por titulo exacto, revision del indice y rutas, con
approved=false. No descarga ni aprueba coincidencias, no elimina tags de forma
general y no mezcla compilaciones o secuelas. Primera revision: 1018 pendientes,
261 con candidatos. Las referencias ya aprobadas siguen por el worker normal.

## Revision en bloque autorizada

scripts/approve-x68000-block.mjs genero reviews/x68000-approved.json: 37
referencias aprobadas de 261 candidatos y 224 pendientes. Es revision por
reglas de identidad, no inspeccion visual humana de cada caja ni prueba del ZIP.
Requiere titulo exacto, mismo SHA para todas las imagenes candidatas, una
editora y anio coherentes, etiquetas de disco reconocidas, entrada Git segura.
Descarta demos, prototipos y recopilaciones ambiguas. Las referencias requieren
id, filename, revision del indice y SHA exactos al descargarse; el flujo comun
verifica los bytes y respeta limites. No se aprueban candidatos nuevos solos.
La cola activa las lee al iniciar la siguiente tanda sin reiniciar MAME.
Prueba adicional: node --test scripts/test-x68000-review.mjs.

Pruebas: node --test scripts/test-cover-chain.mjs scripts/test-small-gaps.mjs
scripts/test-mame-flyers.mjs scripts/test-provider-gametdb.mjs

Operacion: systemctl --user status apiroms-covers.service apiroms-covers.timer
Detener nuevas activaciones: systemctl --user stop apiroms-covers.timer
No detener el servicio activo salvo necesidad operativa.
Reversion: restaurar las unidades .pre-chain en ~/.config/systemd/user,
systemctl --user daemon-reload y reiniciar solo el timer cuando termine la tanda.
Los manifiestos e imagenes no se borran; no se tocan ROMs, Aurora ni partidas.
