# Navegacion y paginacion

Menu principal plegable con boton accesible, estado aria-expanded y preferencia local persistente. Se inicia plegado en pantallas pequenas salvo preferencia guardada.

El listado agrupado consulta los estados de las tarjetas en un solo lote, en lugar de una consulta por tarjeta. Se omiten campos internos innecesarios de la agregacion y se reutiliza la agrupacion mientras no cambien sus filas o ajustes editoriales.

Cache de filas: 60 segundos. Las mutaciones administrativas correctas por API invalidan inmediatamente esa cache y el resumen. Una importacion directa en Mongo puede tardar hasta 60 segundos en reflejarse. Portadas y descripciones mantienen su recarga independiente existente.

Medicion local en Acer, 24 tarjetas, 16.927 archivos: antes paginas calientes de 366 y 509 ms; despues 100 y 123 ms. La carga fria sigue alta: 7.924 ms en esta medicion frente a 7.386 ms antes. No se afirma una mejora de la carga inicial.

Validacion: 63 pruebas aprobadas, Chromium con menu plegable y avance a pagina 2 correcto, sin errores JavaScript ni desbordamiento a 390 px.

Siguiente mejora recomendada: indice persistente de juegos agrupados y paginacion sobre ese indice para no reconstruir el catalogo completo en cada carga fria. Requiere invalidacion de altas, cambios editoriales y uniones, y pruebas de integridad antes de activarlo.
