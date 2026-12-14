# Descarga de portadas: indices ampliados

La cola del Acer sigue con portadas solamente mientras las descripciones permanecen pausadas. No se consulto Wikidata ni se modifico Aurora, sus servicios o las ROMs.

El descargador ahora utiliza los indices Libretro existentes de Amiga, Amstrad CPC, Famicom Disk, Neo Geo, Neo Geo CD, Pokemon Mini, Game and Watch, FBNeo, Atomiswave y 3DO. Los alias se resuelven exclusivamente para portadas: no cambia el comparador de descripciones ni los identificadores del catalogo.

Las coincidencias requieren titulo exacto normalizado en el indice de la misma consola. Una portada generica sin region puede usarse como referencia; una region explicita incompatible sigue rechazada. En CPC, un ano entre parentesis es metadato descartable del nombre de archivo. Las anotaciones desconocidas y hacks siguen pendientes. Se mantienen la comprobacion de blob Git, firma PNG, optimizacion y presupuesto de disco del worker existente.

`node scripts/audit-cover-candidates.mjs` revisa los indices y el inventario en el Acer, sin descargar ni leer ROMs. La revision inicial encontro 170 candidatos nuevos: 90 Amiga, 34 FBNeo, 16 3DO, 15 Lynx, 8 Neo Geo CD, 5 CPC, 1 Game and Watch y 1 Famicom Disk. Son candidatos, no descargas garantizadas: deben superar la validacion de imagen y los limites del proveedor.

Pruebas: `node scripts/test-cover-platforms.mjs`, `node scripts/test-cover-apostrophes.mjs`, y `node --import tsx --test test/enrichment.test.ts`.

Respaldo de codigo, manifest y metadata anteriores: `.local/backups/covers-expanded/`. No restaurar manifests antiguos al revertir codigo, porque se perderian asociaciones descargadas despues. Los originales del catalogo y las transferencias se verifican mediante `scripts/protected-inventory.mjs`.

La cola usa `apiroms-catalog-queue.service`, lotes acotados de 12 portadas, solicitudes espaciadas y cooldown persistente. No reiniciarla repetidamente si ya esta activa. No borrar el cooldown ni la pausa de descripciones para forzar avances.
