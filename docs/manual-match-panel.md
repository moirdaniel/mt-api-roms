# Coincidencias manuales: primera etapa

Desde una ficha: Editar ficha > Buscar coincidencia en el catalogo. La busqueda usa fichas reales de apiRoms de la misma consola, no proveedores externos. Elegir un resultado prepara nombre, descripcion y portada disponibles; los cambios solo se aplican al confirmar Guardar cambios con autorizacion administrativa.

No une juegos ni cambia ROMs, rutas o descargas. Los ajustes usan catalog-edits, tienen precedencia sobre el enriquecimiento automatico y pueden restaurarse con Restaurar automatico. La ausencia de descripcion en el resultado deja el campo vacio: revisar siempre antes de guardar.

Se corrigieron alias de imagen para las nuevas plataformas y se incorporaron 11 recursos disponibles del mismo origen y revision ya utilizados en sources.json. SG-1000 queda pendiente porque la URL comprobada devolvio 404; no se sustituye por una consola distinta.

Verificacion: sintaxis JavaScript y build aprobados; API saludable; inventario protegido antes/despues identico; cola de portadas activa durante el despliegue. La validacion visual automatizada quedo pendiente porque el Acer no tiene el ejecutable Chromium de Playwright instalado. No se descargaron navegadores para esta tarea.

La busqueda externa esta disponible mediante Buscar en Wikidata: hasta ocho candidatos, cuatro consultas manuales por minuto, cache persistente compartida con el worker y respeto de maxlag y pausas de proveedor. Permite previsualizar titulo y descripcion; no confirma la plataforma ni cambia portadas. Si el proveedor esta en pausa se conserva la ficha actual. Sigue pendiente seleccionar o subir portadas externas manualmente.

Se completo SG-1000 usando el recurso sg-1000.png de la misma revision del tema; se publica como sg1000.png para conservar las rutas del panel.
