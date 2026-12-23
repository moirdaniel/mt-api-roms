# Catalogo persistente independiente de las ROMs

Regla acordada: perder acceso a una ROM no elimina el juego, sus variantes,
identificadores, portada, descripcion ni correcciones. Recuperar o volver a
vincular el archivo debe reutilizar la identidad cuando haya evidencia segura.

La importacion/descubrimiento actual conserva registros anteriores y anade
nuevos: no elimina fichas por ausencia. La disponibilidad actual de descarga
no es todavia un historial fiable de presencia remota; no afirmar deteccion
automatica de ROM perdida donde solo existe un manifiesto antiguo.

Estados implementados por ubicacion/archivo, separados de la ficha del juego:
- Disponible: confirmado en un escaneo completo reciente.
- No encontrada: ausente en una fuente escaneada completamente y con exito.
- Fuente sin conexion: fallo de red, autorizacion o proveedor; no implica perdida.
- Pendiente de verificar: no hay observacion reciente suficiente.
- Copia local lista: puede usarse la cache aunque falte el origen.

Un juego puede tener varias ROMs y cada ROM varias ubicaciones: no debe
marcarse el juego completo como perdido si queda otra copia disponible.
La UI debe mantener la ficha visible, permitir filtrar pendientes y ofrecer
revinculacion sin duplicar juegos ni descargar metadatos otra vez.

Nunca marcar ausencia a partir de escaneo parcial, paginacion incompleta,
cuota, timeout, carpeta sin permisos o cuenta desconectada. Un candidato con
nombre parecido no se revincula automaticamente: usar ID conservado o checksum
y plataforma/variante compatibles, dejando ambiguos para revision.

## Operacion en el panel

En Catalogo, los filtros No encontrada, Fuente sin conexion y Pendiente de
verificar muestran archivos individuales. Cada variante conserva su identidad,
portada y ficha. Desde el detalle, Verificar o revincular solicita la clave de
administracion y permite elegir una carpeta ya configurada de su consola.

La verificacion consulta solamente metadatos de Google Drive. La revinculacion
exige formato, tamano y MD5 iguales, ademas de escribir el nombre original para
confirmar. El candidato expira en cinco minutos y se verifica otra vez antes
de guardar. No se mueve, renombra, descarga ni elimina la ROM original.

El estado se guarda en provider-settings/rom-links.json con historial de los
ultimos 20 cambios de estado. Una revision impide que un escaneo antiguo pise
una revinculacion manual. El descubrimiento posterior conserva el identificador
revinculado sin importar otra ficha del mismo archivo.

Alcance: observaciones de origen Google Drive en las carpetas configuradas;
no implica comprobacion activa de todos los recursos NAS. Sin observacion se
muestra pendiente, no disponible confirmado. Una alternativa NAS configurada
se conserva aunque Drive falte. La copia local lista se comprueba por existencia
y tamano y es independiente del estado remoto.

Pruebas automatizadas cubren ausencia, listado invalido, contenido cambiado,
coincidencia exacta, identidad estable y conflicto de revisiones. No se borran
archivos reales para simular una ausencia.

El respaldo actual
incluye MongoDB y medios independientemente de que la ROM de origen exista.
Si falta una copia descargada local, se registra en el snapshot sin perder
la proteccion del catalogo y sus portadas.

## Verificacion global sin importacion

`src/verify-roms-cli.ts` recorre secuencialmente las carpetas Drive habilitadas,
con limites rclone de dos consultas por segundo y pausa entre carpetas.
Solo consulta listados con ID, tamano y MD5: no lee contenido de las ROMs,
no importa juegos y no modifica MongoDB ni los manifiestos del catalogo.
Guarda estados en `provider-settings/rom-links.json` y progreso por consola
en `catalog-media/availability-scan.json`. Los recursos no configurados o
deshabilitados no se declaran ausentes. Los conflictos de revision quedan
pendientes de revision, sin pisar una revinculacion concurrente.

Ejecucion aislada en el Acer (despues de `npm run build`):

```sh
docker compose -f compose.server.yml -f compose.discovery.yml run -d \
  --no-deps --name apiroms-availability-check \
  -v /home/dmoir/apiroms-data:/scan-data \
  -v /home/dmoir/apiroms-server/dist:/verify:ro \
  -e DISCOVERY_DATA_ROOT=/scan-data api node /verify/verify-roms-cli.js
docker logs --tail 20 apiroms-availability-check
```

La tarea no depende del PC ni reinicia el panel. No iniciar otra mientras
exista `availability-scan.lock`; revisar primero el contenedor correspondiente.
