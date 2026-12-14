# Portadas: recuperacion de cobertura Nintendo

## Diagnostico, Acer, 6 de diciembre de 2026

NES no tenia indice local. SNES tenia muchas etiquetas (ESP) que el comparador
estricto dejaba pendientes; GameCube/Wii tenian IDs como [GZWP01]/[RNJE4F]
que tambien se rechazaban. El comparador recorria y normalizaba el indice
completo por cada archivo. No era una pausa por cuota.

## Cambios acotados

Indices propios en /home/dmoir/apiroms-data/provider-indices. Para NES se consultan
el arbol raiz y el subarbol Named_Boxarts de libretro-thumbnails: si GitHub indica
truncated, no se acepta el resultado. Los otros tres indices completos se copiaron
en lectura desde el cache ya existente, sin modificar el worker de Aurora.

El comparador de portadas tiene mapas precalculados por nombre y titulo.
No cambia el comparador de descripciones, el inventario ni las agrupaciones.
Reconoce ESP/Spa como etiquetas de traduccion exclusivamente para elegir una
portada de referencia. Conserva titulos completos, numeros y subtitulos;
no usa distancia aproximada ni elimina etiquetas desconocidas o hacks.
Normaliza The/A/An inicial o al final ("Ant Bully, The").

IDs Nintendo estructuralmente validos solo se interpretan en GC/Wii y sirven
como pistas del nombre, no como verificacion del contenido de la ROM. Codigos
ambiguos X/Y/Z quedan pendientes. La region explicita debe coincidir, salvo
portadas World. Sin region, se elige una portada del mismo titulo con preferencia
World/Europe/USA/Japan y se declara que es de referencia. No se afirma que el
juego este traducido o que una ROM sea identica a otra.

Toda imagen conserva URL fijada a revision del indice, comprobacion Git blob
SHA-1, firma PNG, limite de tamaño/pixeles y SHA-256 de la copia optimizada.
Las portadas ya verificadas no se reemplazan: se conserva el manifiesto y se
escribe con exclusividad. Las cuatro consolas tienen prioridad equilibrada
dentro de las 12 portadas por lote; despues continuan las otras plataformas.
Se mantienen las pausas persistentes, espera de 7 segundos entre consultas,
Retry-After, limite de 512 MiB para portadas y reserva de 2 GiB de disco.

## Auditoria sin leer ROMs

Antes de descargar se detectaron candidatos nuevos:
- NES: 518; existentes: 0.
- SNES: 253; existentes: 131.
- GameCube: 288; existentes: 59.
- Wii: 260; existentes: 48.

Son 1.319 coincidencias potenciales, no imagenes ya descargadas. Los restantes
quedan pendientes; no se fuerzan coincidencias. El reporte incluye ejemplos y
evidencia en logs/cover-matching-audit.json. La prueba real verifica un lote
pequeño antes de reanudar la cola general.

## Fuentes y operacion

- https://github.com/libretro-thumbnails/Nintendo_-_Nintendo_Entertainment_System
- https://docs.github.com/en/rest/git/trees
- https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/DiscIO/Enums.cpp

Preparar indices solo con la cola y worker detenidos:
node scripts/prepare-cover-indices.mjs
Auditar: node scripts/audit-cover-matches.mjs
No borrar cooldowns ni bloqueos de procesos vivos. Los indices nuevos son
propiedad de apiRoms; no se escriben archivos en Aurora ni se abren ROMs.

## Resultado verificado

10 pruebas de comparador/proveedores correctas. Lote real: 12 portadas nuevas,
tres por consola. NES 0->3, SNES 131->134, GameCube 59->62, Wii 48->51.
Las 5.551 entradas previas conservaron todos sus campos; las 5.563 imagenes
actuales pasaron la comprobacion SHA-256. Las 12 nuevas se sirvieron desde la API
y sus bytes coincidieron con el manifiesto. Inventario, alias, ajustes manuales
y transferencias originales conservaron sus huellas. Cola general reanudada.
Evidencia en logs/cover-improvement-verification.json.
