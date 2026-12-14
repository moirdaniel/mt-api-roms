# Coincidencias de descripciones Nintendo en Acer

## Causas

Los nombres con ESP o codigos de disco quedaban excluidos por la limpieza
generica. Ademas, la busqueda por nombre de NES/SNES devolvia varios elementos
homonimos (incluyendo accesorios) y se rechazaba la plataforma completa.

Se usan los identificadores canonicos comprobados de Wikidata:
NES Q172742, SNES Q183259, GameCube Q182172 y Wii Q8079. Antes de usarlos se
valida tambien su etiqueta en la respuesta, no solo el ID configurado.

## Reglas

- ESP/Spa se interpretan como pistas de una traduccion para describir el juego
  base. No se afirma haber verificado el idioma o contenido de la ROM.
- Los IDs de disco solo se retiran de nombres GC/Wii con estructura reconocida.
- The/A/An al final del titulo se normalizan sin eliminar el articulo.
- Se consultan nombres y alias en ingles y español. Los resultados se unen
  antes de comprobar unicidad, evitando resolver falsamente una ambiguedad.
- Se exige titulo o alias exacto normalizado y plataforma P400 coincidente.
- No se usan coincidencias difusas; hacks, anotaciones desconocidas y titulos
  con subtitulos distintos permanecen pendientes.
- Se prefiere Wikipedia en español cuando existe y pertenece al mismo item
  Wikidata. Si falta el resumen (404/410), se conserva la descripcion de
  Wikidata, con su fuente y licencia. Un 403/429/503 sigue pausando el worker;
  errores de red o respuestas inesperadas no se ocultan con ese fallback.

## Conservacion y limites

Las descripciones existentes no se reemplazan. Solo se reinician una vez los
resultados negativos afectados, versionados como nintendo-base-v1. Se elimino
tambien un reinicio repetido de negativos por extension que volvia a revisar
los mismos archivos en cada lote. Las portadas no cambian por estas reglas.
Se mantiene un solo worker, cache persistente y solicitudes seriadas cada
7 segundos con Retry-After y las pausas actuales. Los demas emuladores,
Aurora, las ROMs y los identificadores no se modifican.

La prueba acotada usa --cover-limit=0 --description-limit=12
--description-platforms=nes,snes,gc,wii. La cola normal conserva sus 12 portadas
y hasta 100 archivos revisados por lote, con prioridad para estas plataformas
en el recorrido. No se instalan dependencias ni procesan datos en Windows.

## Auditoria de nombres

Archivos que pasan la validacion de nombre, no coincidencias ya confirmadas:
NES 4->619; SNES 1->454; GameCube 1->432; Wii 0->356.
Reporte: /home/dmoir/apiroms-data/logs/description-title-audit.json.
Respaldos: backups/metadata-before-description-improvement.json y
backups/covers-before-description-improvement.json en el mismo directorio.

## Fuentes

https://www.wikidata.org/wiki/Q172742
https://www.wikidata.org/wiki/Q183259
https://www.wikidata.org/wiki/Q182172
https://www.wikidata.org/wiki/Q8079

## Validacion real

15 pruebas especificas y la prueba anterior de exclusiones correctas en Acer.
Lote de 12 archivos: 10 descripciones nuevas. NES 0->3, SNES 0->2,
GameCube 1->4 y Wii 0->2. El panel/API sirvio las nuevas descripciones con
el mismo entityId y texto del manifiesto. Las 5.611 portadas y las 916
descripciones del respaldo previo se conservaron exactamente; las imagenes
actuales pasaron la verificacion SHA-256. Inventario y transferencias originales
mantuvieron sus huellas. Cola general reanudada despues de las comprobaciones.
Evidencia: logs/description-improvement-verification.json.
