# Interfaz del catalogo 0.7.0

La interfaz privada se sirve desde el Acer en `/catalog/`. No requiere instalaciones ni datos locales en el PC del usuario.

## Organizacion

- Consolas: imagen real, cantidad de archivos y cobertura de portadas y descripciones.
- Catalogo: busqueda, selector de consola, vistas agrupada y por archivo, filtros desplegables y ficha con versiones disponibles.
- Actividad: progreso de enriquecimiento y deteccion automatica, separado de la navegacion del catalogo.
- Navegacion adaptable a escritorio, tablet y movil; temas conservados y version visible.

El resumen incorpora `metadataProgress.taskPauses` como informacion de solo lectura. Mostrar una pausa no reanuda proveedores ni modifica sus limites.

## Verificacion

En el Acer, ejecutar `npm run check` y la suite con la base exclusiva `apiroms_test`. La suite de esta entrega paso 58 pruebas.

`scripts/test-ui-refresh.mjs` verifica version, navegacion, filtros, detalle agrupado, apertura y cancelacion del editor, temas y ausencia de desbordamiento horizontal en escritorio, tablet y movil. Usa Playwright y una sesion temporal sin imprimir credenciales. La variable `APIROMS_UI_TEST_BASE_URL` permite comprobar la instancia publicada; el valor por defecto corresponde a la previsualizacion local del Acer.

Antes y despues del despliegue, `scripts/protected-inventory.mjs` compara cantidades y huellas de documentos protegidos y rechaza despliegues con transferencias activas. El despliegue reemplaza solamente el servicio API, sin modificar ROMs, Aurora, partidas, Samba ni la cola de enriquecimiento.

## Reversion

La interfaz anterior se conserva en el Acer bajo `.local/backups/ui-before-0.7.tar`. Restaurar sus archivos en una copia del directorio `web`, reconstruir y publicar solamente el servicio API tras comprobar que no existen transferencias activas. No restaurar bases de datos ni datos multimedia para revertir una interfaz.

La previsualizacion temporal se detiene con `systemctl --user stop apiroms-ui-preview.service`.
