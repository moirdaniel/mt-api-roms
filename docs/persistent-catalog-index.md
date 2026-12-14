# Indice persistente para juegos agrupados

El catalogo sigue mostrando juegos agrupados por defecto. Una ficha puede contener varias ROMs regionales, revisiones o formatos; cada artefacto y descarga conserva su ID. Las coincidencias dudosas siguen separadas hasta una correccion manual. El indice no deduplica ni renombra archivos originales.

## Datos derivados

catalogReadRows conserva las filas de lectura ya relacionadas por propietario y generacion, y catalogReadHeads publica la generacion completa. No sustituyen games, releases, variants, artifacts, catalogEdits ni transferJobs. Una generacion incompleta se descarta por recuento y digest; la anterior no se reemplaza hasta finalizar la nueva.

Al cargar se comprueba la huella de las colecciones fuente (recuento, ultima actualizacion y version maxima). Si cambia el catalogo se reconstruye la base de lectura. El uso normal de la API mantiene esas versiones y fechas; cambios directos a Mongo que no actualicen fechas/versiones requieren invalidacion explicita.

Las uniones, separaciones, nombres y portadas manuales se leen de catalogEdits en cada consulta. Por eso agrupar un juego actualiza su presentacion sin perder ROMs y sin reconstruir todas las relaciones. Las mutaciones administrativas invalidan la cache de memoria. Las importaciones fuera de la API se reflejan al vencer la cache de 60 segundos.

Portadas, descripciones y disponibilidad de descarga conservan sus fuentes actuales y no se congelan dentro del indice.

## Verificacion

- 64 pruebas aprobadas, incluyendo persistencia entre llamadores, aislamiento por propietario, cambio de fuentes y reparacion de generacion incompleta.
- Construccion inicial en Acer: 9.365 ms, realizada antes de publicar el nuevo servicio.
- Primera pagina despues de recrear el contenedor, leyendo el indice persistente: 1.684 ms frente a unos 7.924 ms sin indice.
- Paginas siguientes: 103 y 101 ms, 24 fichas por pagina.
- Resultado conservado: 16.287 fichas agrupadas y 16.927 ROMs. Las fichas no implican titulos unicos perfectamente curados.
- Ejemplos reales: 007 - The World Is Not Enough (2 ROMs), 3 Ninjas Kick Back (2), 4D Sports Boxing (3).
- Inventario protegido antes/despues: identico para fichas, variantes, artefactos, ediciones manuales y descargas contempladas en protected-inventory.mjs.

## Recuperacion

El indice es reconstruible; no se deben borrar colecciones fuente para repararlo. Para desactivar la optimizacion se restaura el servicio anterior, conservando las colecciones derivadas. Su limpieza futura debe limitarse expresamente a catalogReadRows y catalogReadHeads, con servicios cerrados y respaldo, nunca a ROMs o catalogo original.
