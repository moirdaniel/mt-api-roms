# Ampliacion conservadora de fuentes y coincidencias

MAME 2003 (no Plus) anadido como cuarta fuente de flyers:
https://github.com/libretro-thumbnails/mame2003-thumbnail-sources
revision 596e5467e0047ace87fc8fee0289e31fbae9dbf3, subarbol
4c638e672681c783e630cc0e32ba1cd00122b726. Sigue controlado por mame2003 en
Proveedores (etiqueta 2003/2003+), con limite combinado 12 y pausas persistentes.
Solo flyers, no capturas ni marquesinas. DAT e integridad siguen obligatorios.

Descripciones: normalizacion acotada para GB/GBC/GBA de etiquetas [U/E/J/W],
SGB Enhanced y GB Compatible; articulo final pasa al inicio. No se descartan
anotaciones desconocidas, hacks, traducciones ni prototipos. La coincidencia
Wikidata sigue exigiendo titulo exacto y plataforma unica. Wikipedia usa esa
identidad. No se borran textos existentes ni se reintentan todos los descartes:
solo no-unique-match cuyo titulo cambia con la regla portable-tags-v1.

Analisis inicial: 171 nombres GB, 5 GBC y 16 GBA cambian su titulo de consulta;
son candidatos, no fichas nuevas confirmadas. Algunos ya tienen descripcion.
Los ajustes por consola, intervalos y cuotas permanecen vigentes. Colas
separadas: no se reinician portadas para ejecutar descripciones ni viceversa.

Coordinacion: la cadena comprueba updatedAt del resultado del worker. Si no
cambia por bloqueo exclusivo ocupado, espera 15 minutos como busy, no declara
que no quedan coincidencias. Los estados blocked/waiting mantienen prioridad.
Tras iniciar el nuevo matcher de texto, Wikidata respondio
cirrussearch-too-busy-error; la tarea respeto provider_unavailable y el backoff
automatico. No se desactivo ese limite ni se perdieron descripciones previas.
