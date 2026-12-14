# Agrupacion manual de ROMs - interfaz 0.8.1

## Uso

1. En Catalogo, usar la vista Juegos agrupados y abrir una ficha.
2. Elegir Unir con otro juego. El selector muestra exclusivamente juegos de la misma consola (Genesis y Mega Drive mantienen su equivalencia).
3. Buscar un titulo o navegar por las paginas, seleccionar su ficha y revisar la lista de ROMs de ambos juegos. Confirmar con Unir juegos y la clave administrativa.
4. La ficha muestra Versiones y archivos por plataforma, con los datos y descargas de cada ROM.
5. En Uniones manuales, Deshacer union solicita confirmacion y la clave. Solo elimina ese enlace editorial; conserva nombres y descripciones editadas.

No se unen automaticamente titulos de plataformas distintas. Genesis y Mega Drive conservan la equivalencia existente. Una union puede conectar grupos regionales completos. Las uniones encadenadas se muestran individualmente: si existen otros caminos entre dos grupos, retirar un enlace no elimina los otros. Deshacer todas las uniones entre ellos restaura los grupos automaticos originales. Mantener este archivo separado sigue aislando esa ROM.

Editar ficha queda dedicado a nombre, descripcion, portada y separacion; no reemplaza las uniones existentes al guardar metadatos. El nuevo selector presenta juegos agrupados, estado de carga, ausencia de resultados, seleccion visible y vista previa; no pide elegir una ROM en un combo. Para sumar mas juegos, busca un extremo libre y conserva las uniones anteriores, sin sobrescribirlas. Si todos los extremos elegibles tienen separaciones o enlaces incompatibles, informa el conflicto sin escribir.

Se conservan las uniones entre plataformas creadas previamente y el contrato API 0.8.0 para no perder configuracion. El flujo simplificado del panel crea nuevas uniones solamente dentro de la consola del archivo seleccionado; no elimina ni transforma relaciones previas.

## Contrato API

Se reutiliza `catalogEdits.groupWithArtifactId`: no hay migracion de esquema ni cambios en juegos, releases, variantes, artefactos, ubicaciones o transferencias.

- `POST /api/v1/admin/catalog-edits`: crea una relacion manual entre dos artefactos visibles del mismo propietario, aunque pertenezcan a consolas diferentes.
- `PATCH /api/v1/admin/catalog-edits/:id`: permite retirar la relacion con `{"groupWithArtifactId":null}` y `If-Match` de la version vigente.
- No se admite unir un artefacto consigo mismo ni referencias ajenas, inexistentes o no visibles. Solo la clave administrativa permite escribir; las sesiones de catalogo y claves de dispositivo siguen siendo de lectura editorial.
- `GET /api/v1/catalog/grouped`: agrega `platforms` a cada ficha. Los IDs de ROM y las rutas de descarga no cambian. El filtro de plataforma encuentra la ficha si contiene una version de esa plataforma, pero no oculta las otras versiones dentro de ella.
- `GET /api/v1/catalog/grouped/:artifactId`: conserva `versions` e incorpora `platformVersions` (plataforma, titulo, portada, descripcion/fuente y ROMs) y `manualLinks` (ID editorial, version y extremos).

La portada y descripcion comunes pertenecen a la ficha agrupada; las secciones por plataforma mantienen los datos de sus versiones. No se presupone que dos juegos sean identicos, que sus idiomas coincidan o que compartan emulador por tener el mismo titulo.

## Pruebas y operacion

Las pruebas unitarias cubren union explicita, restauracion, grupos regionales, cadenas, ciclos y referencias ausentes sin mutar los registros originales. La integracion usa exclusivamente `apiroms_test` y comprueba metadatos por plataforma, permisos, control de version y conservacion de artefactos y descargas verificadas.

`scripts/test-cross-platform-ui.mjs` ejecuta el flujo de unir y deshacer desde el navegador en un servidor efimero de loopback, con un propietario de prueba y sin acceso a ROMs. Se ejecuta en el Acer con MongoDB en la red Docker privada y Playwright; nunca contra el inventario del usuario. Limpia exclusivamente los registros de su propietario de prueba. Las capturas e informe quedan en el directorio de logs del Acer.

Antes del despliegue se conserva `.local/backups/cross-platform-0.8/source-before.tar` y se compara el inventario protegido. No hay migracion ni uniones nuevas sobre datos reales durante las pruebas. Para revertir la entrega, recuperar esos fuentes en una copia, reconstruir y publicar solo la API cuando no existan transferencias activas. No restaurar una base antigua ni manifests multimedia, para no perder avances de portadas o ediciones legitimas.

Verificacion de esta entrega: 60 pruebas de API aprobadas; flujo de union y deshacer probado con navegador en escritorio y movil, con rechazo de credencial incorrecta y artefactos sin cambios. Las cantidades y huellas del inventario real y sus 21 trabajos de transferencia permanecieron identicas antes y despues de publicar.

La prueba `scripts/test-merge-picker-ui.mjs` usa exclusivamente `apiroms_test`, comprueba que no aparezcan otras consolas, la seleccion y lista previa, busquedas vacias, suma de un tercer juego conservando los enlaces anteriores y deshacer. Genera capturas e informe en los logs del Acer. Respaldo de la interfaz anterior: `.local/backups/merge-picker-0.8.1/source-before.tar`.
