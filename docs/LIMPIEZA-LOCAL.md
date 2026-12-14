# Limpieza local después de migrar

Ejecutada con autorización el 5 de diciembre de 2026, después de verificar el servidor.

## Eliminado en Windows

- Contenedores `apiroms-lab-api-1` y `apiroms-lab-mongo-1`.
- Volúmenes exclusivos `apiroms-lab_lab-downloads` y `apiroms-lab_lab-mongo`.
- Red de Docker `apiroms-lab_lab` e imagen exclusiva `apiroms-lab-api`.
- Directorios regenerables `C:\Repositorios\apiRoms\.local`, `node_modules` y `dist`.

Se retiraron 770.686.671 bytes de archivos del repositorio. La medición inmediata del disco pasó de 225.771.520 a 1.015.889.920 bytes libres (unos 790 MB recuperados). El espacio disponible fluctúa con otros procesos. Eliminar volúmenes de Docker libera espacio dentro de su almacenamiento virtual; no se forzó una compactación global del VHDX ni una limpieza de otras aplicaciones.

## Conservado

Código fuente, pruebas, scripts, imágenes de hardware incluidas en `web`, documentación, Dockerfile, Compose y manifiestos de dependencias. El resumen SHA-256 conjunto de estos archivos se comparó antes y después de borrar datos y resultó idéntico. No se utilizaron comandos globales `prune`, no se borró la imagen compartida de MongoDB y no se tocaron otros proyectos, Aurora o las ROMs originales.

El Acer conserva el catálogo de 12.594 archivos, sus identificadores, 5.094 portadas verificadas y la caché trasladada. Se comprobaron además 11 copias pequeñas por tamaño y SHA-256. Los respaldos del catálogo y de los medios siguen en `/home/dmoir/apiroms-data/backups`.

Panel: http://100.84.14.87:18861/catalog/ por Tailscale. Desde el PC, `node scripts/open-catalog.mjs` solicita un acceso de un solo uso por SSH; no requiere dependencias npm, claves locales ni recrea `.local`.

Los scripts históricos de importación y verificación local necesitan una instantánea/configuración que ya no está en Windows; no deben ejecutarse esperando recuperar los datos borrados. Para revisar el servidor sin secretos locales:

```powershell
ssh dmoir@100.84.14.87 'cd /home/dmoir/apiroms-server && node scripts/verify-server-media.mjs'
```

Reconstruir un laboratorio vacío es una acción explícita: `npm ci`, `npm run lab:init`, configurar sus fuentes y luego `npm run lab:up`. No usarlo como instancia paralela del servidor sin planificar los trabajos y el almacenamiento.
