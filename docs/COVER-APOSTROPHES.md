# Portadas: apostrofes exportados como guion bajo

El comparador conserva primero la coincidencia original. Si falla, permite restaurar un guion bajo entre letras como apostrofe y vuelve a exigir una coincidencia exacta de titulo en el indice de la misma consola, conservando las restricciones regionales y el rechazo de anotaciones desconocidas/mods.

La portada se marca como referencia mediante `exact-title-restored-apostrophe`; no se cambia el nombre de la ROM ni se deduce su idioma. No se reemplazan portadas existentes.

Prueba independiente en Acer: `node scripts/test-cover-apostrophes.mjs` (seis aserciones, incluidas region incompatible, hack y titulo diferente).

El 8 de diciembre se comprobo Wikidata mediante el solicitador existente con `maxlag=5`. Devolvio `maxlag`: la pausa de descripciones se conserva y no se borra el cooldown. La cola puede continuar exclusivamente con portadas, manteniendo sus limites actuales. No reanudar descripciones hasta una comprobacion satisfactoria autorizada.

Respaldo previo en Acer: `.local/backups/cover-apostrophes/` (comparador, manifest y metadata). Para revertir el codigo, esperar a que el worker termine y restaurar solo el comparador; no sustituir los manifiestos con copias antiguas ni perder nuevos resultados.
