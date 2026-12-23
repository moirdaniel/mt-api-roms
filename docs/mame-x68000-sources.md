# Fuentes adicionales MAME y Sharp X68000

## MAME

Ampliacion tras agotarse coincidencias seguras en 2003-plus: fuentes
https://github.com/libretro-thumbnails/mame2010-thumbnail-sources
revision b08fe2ec9d4eb45242c0d5c3260bd51c78b1d729, y
https://github.com/libretro-thumbnails/mame2015-thumbnail-sources
revision 95edcec02cdaf78df6ffee2b6664454be6a1b9f2.
Se usa solo Named_Boxarts-FLYERS. Limite 12 combinado entre las tres fuentes,
sin duplicar alias ni reemplazar existentes. DAT, SHA, PNG y pixeles verificados.
La pausa idle por falta de fuentes puede reabrirse al incorporar estas nuevas;
no se elimina ningun cooldown de proveedor ni bloqueo de almacenamiento.

Fuente: https://github.com/libretro-thumbnails/mame2003-plus-thumbnail-sources
Revision fijada: d5ac27895b4ba136eb95c2da6e792d82a7ece7a5.
Solo Named_Boxarts-FLYERS, con DAT MAME obligatorio, coincidencia exacta por
romset o titulo, SHA Git del blob, limite de respuesta y limite de pixeles.
No se infiere equivalencia entre versiones diferentes de los DAT ni clones.
Maximo 12 nuevas referencias por ejecucion, dentro del presupuesto global.
Se conserva el requester con pausas persistentes, Retry-After y cadencia 7s.
Los flyers se identifican en proveedor y atribucion; no son cajas comerciales.
Pruebas: node --test scripts/test-mame-flyers.mjs.

## Sharp X68000

Revision posterior a Mahou Daisakusen/Tetris/Pro Soccer 68: las tres presentes,
X68000 47 cubiertos/1021 pendientes. MAME 213/1106, +24 desde la revision
anterior por dos ejecuciones de 12; ultima ejecucion informa newCovers=12.
Total global 11079. Nueva seleccion: Versnag Senran, Hotel Wars y Leading
Company, rutas exactas del indice X68000 fijado. No se atribuye fecha real a
19xx ni se certifica la edicion del ZIP. MAME conserva limite 12 por ejecucion.

Klax y Cameltry verificadas: +2 X68000, 44 cubiertos/1024 pendientes; MAME
+12, 189 cubiertos/1130 pendientes. Total 11052. Siguiente seleccion explicita:
Mahou Daisakusen, Tetris y Pro Soccer 68 desde Named_Boxarts del indice fijado.
Son referencias de titulo/plataforma, no verificacion del contenido del ZIP.
Choujin permanece pendiente sin ruta equivalente revisada. MAME maximo 12.

Tanda Motos/Bubble Bobble completa: MAME +12 (177 cubiertos/1142 pendientes),
X68000 +2 (42 cubiertos/1026 pendientes), total global 11038. La lectura
intermedia de 11031 no era el resultado final. Nueva tanda: Klax y Cameltry,
con rutas explicitas del indice X68000 fijado, siempre referenceOnly.
MAME mantiene maximo 12 por ejecucion y no se altera la tarea de descripciones.

Tanda Xak verificada: Xak presente, X68000 +1 (40 cubiertos/1028 pendientes);
MAME +12 (165 cubiertos/1154 pendientes), total global 11024. Nueva tanda:
Motos y Bubble Bobble, referencias exactas de Named_Boxarts del indice fijado.
Frog permanece pendiente sin una ruta equivalente revisada. No se aplica arte
de MAME a X68000 aunque compartan titulo. MAME mantiene maximo 12 por lote.

Revision tras tanda Dynamite Duke/Chuka Taisen/Dead of the Brain: las tres
referencias incorporadas, X68000 39 cubiertos/1029 pendientes. MAME 153/1166:
24 nuevos desde la revision anterior (dos ejecuciones, ultima newCovers=12).
Total global 11011. No confundir incremento entre revisiones con ultimo lote.
Nueva referencia: Xak, ruta exacta del indice fijado. No incluye Xak 2.

Tanda Alshark/Star Luster completa: X68000 +2, 36 cubiertos/1032 pendientes;
MAME +12, 129 cubiertos/1190 pendientes. Total global 10984. Nueva tanda:
Dynamite Duke, Chuka Taisen, Dead of the Brain, mediante rutas exactas del
indice X68000 existente. Nemesis sigue pendiente: no inferir alias Gradius.
Se conservan maximo 12 flyers MAME, pausas y presupuestos existentes.

Tanda Columns/Nostalgia/Laplace/Last Armageddon verificada: X68000 +4, 34
cubiertos y 1034 pendientes. MAME +12, 117 cubiertos y 1202 pendientes.
Total global 10970. Nueva tanda: Alshark y Star Luster, rutas exactas del
indice X68000 fijado; MAME conserva maximo 12 flyers por ejecucion.
Sorcerian, Grobda, Toy Pop y Mad Gear no reciben equivalencias inferidas.

Siguiente tanda: referencias exactas Columns, Nostalgia 1907, Laplace No Ma
y Last Armageddon, desde las rutas Named_Boxarts del indice X68000 fijado.
No se certifica edicion del ZIP ni se modifica la identidad de ningun archivo.
Punto de partida verificado: MAME 105 cubiertos/1214 pendientes; X68000 30/1038;
total global 10954. MAME conserva maximo 12 flyers por ejecucion y pausas.
D Return sigue pendiente por falta de ruta exacta revisada.

Tercera tanda verificada: MAME +12 (93 cubiertos, 1226 pendientes), X68000 +2
(27 cubiertos, 1041 pendientes), total global 10939. Ambas referencias previstas
Marble Madness y Thunder Blade estan presentes. Nueva seleccion conservadora:
Bosconian, Image Fight y Syvalion, con rutas exactas del mismo indice X68000.
Undeadline sigue pendiente: no se encontro una ruta equivalente inequivoca.
No se eliminan etiquetas genericas ni se aplican equivalencias entre plataformas.

Segunda tanda verificada: MAME +12 flyers (81/1319 cubiertos), X68000 +5
referencias (25/1068 cubiertos), total global 10925. Se habilitan referencias
exactas adicionales para Marble Madness y Thunder Blade desde Named_Boxarts
del indice X68000 fijado, sin inferir edicion o contenido de los ZIP.
MAME continua con maximo 12 por ejecucion; el timer existente queda intacto.

Revision posterior: el primer lote MAME completo descargo 12 flyers, total
global 10908. Para X68000 se detectaron cinco coincidencias en el indice
existente Sharp_-_X68000, revision d911c62a82468878bf95d99aeb11d74d0d3d0b70:
Genocide, Drakkhen, Dino Land, Star Cruiser y Baraduke. Los nombres de imagen
incluyen anio/editora/disco; se usan reglas exactas por archivo, no se eliminan
esos campos de todos los titulos. Son referencias de plataforma, no prueba del
contenido del ZIP ni de su edicion, ni certificacion de un escaneo original.
Compilaciones y secuelas permanecen pendientes. Se conserva SHA y atribucion.
Catalogo de contraste: https://www.vgdb.co/platforms/sharp-x68000
La fuente nueva MAME mantiene su limite de 12 por ejecucion.

Fuentes encontradas, todavia no integradas automaticamente:
https://www.mobygames.com/platform/sharp-x68000/
https://gamesdb.launchbox-app.com/platforms/games/128-sharp-x68000
https://emumovies.com/files/file/5251-sharp-x68000-custom-2d-covers/

MobyGames requiere revisar acceso permitido/API y correspondencia exacta antes
de incorporar imagenes. LaunchBox habia devuelto 403: no se elude esa barrera.
El paquete EmuMovies es explicitamente custom: no presentarlo como cajas
originales. No se descargan paquetes completos ni se sustituyen cajas por
capturas. Los titulos ambiguos permanecen pendientes.

Solo se escriben metadatos e imagenes adicionales en el Acer; no ROMs, Aurora
ni partidas. No se altera la tarea de descripciones.
