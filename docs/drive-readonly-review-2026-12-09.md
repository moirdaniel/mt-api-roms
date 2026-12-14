# Google Drive: revision previa a importar

Fecha: 2026-12-09.

- Acer: cliente OAuth propio de escritorio, con permiso efectivo drive.readonly comprobado durante la autorizacion.
- Se preservaron los otros remotos y la raiz configurada. No se importaron archivos.
- El timer de usuario apiroms-drive-discovery.timer esta detenido y deshabilitado; su servicio esta inactivo.
- Los inventarios protegidos antes/despues son identicos, incluyendo catalogo y transferencias.
- Respaldo privado del remoto: /home/dmoir/apiroms-data/backups/oauth-own-readonly/rclone-before.conf.
- Informe de metadatos: /home/dmoir/apiroms-data/reviews/drive-consoles-before-import.json.

La revision solo enumero metadatos. No valida el contenido de ZIP/PKG, integridad ni compatibilidad de emuladores. Excluir guardados, configuraciones y listas auxiliares al preparar una futura importacion. Revisar especialmente Sega32x (mezcla CHD y 32X), Windows y ScummVM (archivos ZIP), y PS4/PS5 (paquetes, no ROMs crudas).

No reactivar la deteccion hasta autorizar la importacion. Cuando corresponda: systemctl --user enable --now apiroms-drive-discovery.timer. No se ejecuto esta reactivacion.

No se modificaron Aurora, partidas ni ROMs originales.
