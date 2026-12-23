# Backlog ejecutable para Hermes

Regla: [x] significa realizado en este traspaso; [ ] significa pendiente.
No marcar como listo por estar documentado. Ver criterios en plan.md.

## Punto de partida

- [x] Revisar codigo, documentacion y estado de Git sin modificar datos.
- [x] Verificar salud del Acer y existencia del ultimo snapshot.
- [x] Registrar respaldo fallido por almacenamiento y reserva de 3 GiB.
- [x] Registrar 28 sistemas Online y ZX81/CPC pendientes.
- [x] Preparar plan, backlog e instrucciones de delegacion.
- [ ] Verificar restauracion de un snapshot nuevo: bloqueado por espacio.
- [ ] Crear segunda copia de datos en destino independiente autorizado.

## Lote 1: diagnostico y continuidad, solo lectura

- [ ] A01: hashes local/Acer y diferencias de codigo/despliegue.
- [ ] A01: inventario de versiones, imagenes, timers, salud y consumo.
- [ ] A02: revisar backup actual y proponer destino/capacidad, sin modificarlo.
- [ ] B01: inventario de rutas/capacidades frente a documentacion.
- [ ] Identificar primeras 1-3 tareas implementables y dependencias.
- [ ] Entregar informe sin secretos y esperar revision del siguiente lote.

## Lote 2: respaldo y laboratorio, requiere aprobacion

- [ ] A02: nuevo destino y segunda copia; permisos privados.
- [ ] A02: snapshot nuevo con integridad y restauracion comprobada.
- [ ] A03: entorno aislado, sin rutas ni credenciales de produccion.
- [ ] A03: reproduccion de vendor fijado y prueba de rollback.

## Lote 3: contratos y estado

- [ ] B01: OpenAPI y documentos reconciliados con implementacion.
- [ ] B02: version de producto/commit/motor y errores coherentes.
- [ ] B02: salud y alertas por componente, incluido respaldo fallido.
- [ ] B03: contadores por consola y ETA sin mezclar archivos con juegos.

## Lote 4: interfaz

- [ ] C01: navegacion, sidebar/rail/drawer, foco y estado persistente.
- [ ] C02: tokens, tipografia, contraste, imagenes y temas.
- [ ] C03: lista/cuadricula, filtros URL y retorno desde ficha.
- [ ] C03: edicion en modal/panel con conflictos y confirmacion.
- [ ] Validar una ruta vertical completa antes de aplicar a todas las vistas.

## Lote 5: catalogo

- [ ] D01: varias ROMs por juego con versiones y descargas independientes.
- [ ] D01: union/separacion reversible dentro de consola; relaciones entre consolas.
- [ ] D02: invalidacion del indice persistente y mediciones frio/caliente.
- [ ] D03: ficha durable, disponibilidad correcta y revinculacion.

## Lote 6: fuentes y descargas

- [ ] E01: varias raices backend por consola, sin exponer rutas a lectores.
- [ ] E02: escaneo incremental sin duplicados ni falsas bajas por fallos del proveedor.
- [ ] E02: partes/discos/actualizaciones diferenciados de juegos nuevos.
- [ ] E03: reserva, presupuesto, leases y politica de copias regenerables.
- [ ] E04: progreso/cancelacion/reintento, nombres legibles e integridad.
- [ ] E04: evaluar Range y validar 206/416 antes de anunciarlo.

## Lote 7: metadatos e imagenes

- [ ] F01: portadas/descripciones/nombres independientes y recuperacion.
- [ ] F01: pendientes/dudosos/cuotas sin bucles infinitos.
- [ ] F02: coincidencia tipo Plex con preview, confirmar y deshacer.
- [ ] F03: WebP, fallback, cache privada, atribucion e integridad.

## Lote 8: Jugar

- [ ] G01: unificar registro de capacidades sin cambiar claves de partidas.
- [ ] G02: descargar/jugar/guardar/cambiar ROM sin recursos residuales.
- [ ] G03: audio, aspecto original, remapeo y roundtrip de guardados.
- [ ] G03: mando fisico y audio confirmados por dispositivo, aparte de tests virtuales.
- [ ] G04: compilacion aislada y prueba real ZX81; mantener pendiente si falla.
- [ ] G04: compilacion aislada y prueba real CPC; mantener pendiente si falla.
- [ ] G04: matriz de viabilidad del resto, sin prometer emulacion universal.

## Lote 9: endurecimiento y entrega

- [ ] H01: permisos, sesion expirada, acceso privado y respuestas sin secretos.
- [ ] H02: auditoria y separacion de acciones; original delete sigue deshabilitado.
- [ ] P8: instalacion portable, licencias y actualizaciones reversibles.
- [ ] Suite TS + MJS + integracion aislada + E2E + restauracion.
- [ ] Revision final y autorizacion antes de desplegar/publicar.

## Checklist de cada entrega

- [ ] Rama/commit y archivos cambiados identificados.
- [ ] Pruebas ejecutadas, resultado real y pruebas no ejecutadas.
- [ ] Evidencia visual/funcional cuando corresponda.
- [ ] Riesgos, metricas, limites y asuntos dudosos explicitos.
- [ ] No se tocaron recursos protegidos; sin secretos/ROMs en Git.
- [ ] Reversion y documentacion actualizadas.
- [ ] Revision independiente antes de iniciar otro lote.
