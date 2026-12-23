# Revision por menor numero de portadas pendientes

La cola independiente ordena las plataformas por sus pendientes antes de buscar.
Se conserva la comprobacion de checksum Git, imagen y limites de proveedores.
Los pares revisados requieren plataforma y nombre de archivo exactos; no son
reglas aproximadas ni modifican nombres, ROMs, grupos o identificadores.

Revision 16-12-2026:

- SuperGrafx: Dai-Makaimura corresponde a Daimakaimura en el indice.
- WonderSwan: Digimon Ver. WonderSwan tiene una referencia Hong Kong en ingles.
- Handheld: Cessate il Fuoco coincide con VTech Mini Time & Fun; el sufijo 2a
  queda como variante de archivo no verificada, sin renombrarlo.
- PSP: Soulcalibur Broken Destiny tiene referencia europea; Mega Man Powered Up
  tiene referencia estadounidense. Esta ultima NO verifica la region de la ROM.

Todas se almacenan como referenceOnly con procedencia; la seleccion de imagen
no verifica region, idioma ni identidad del volcado. No se afirman ediciones.

Fuentes contrastadas:

- https://gameventory.app/supergrafx/daimakaimura
- https://gamesdb.launchbox-app.com/games/details/27818-digital-monster-ver-wonderswan
- https://handheldempire.com/game.jsp?game=2047
- https://www.igdb.com/games/cessate-il-fuoco--1

Las imagenes descargadas se obtienen del indice Libretro fijado por commit,
no mediante raspado masivo de estos sitios ni saltando limites o autenticacion.

Segunda tanda revisada:

- WonderSwan Color: dos variantes ortograficas IIsei/II-Sei y la referencia
  Anode/Cathode Tamer de Hong Kong, contrastada con
  https://wikimon.net/Digimon_Adventure%3A_Anode/Cathode_Tamer_Veedramon_Version .
- Neo Geo CD: Art of Fighting y sus secuelas bajo sus titulos bilingues Ryuuko
  no Ken; Double Dragon se conserva como referencia de la edicion Export.
- PC Engine CD: Gate of Thunder, Double Dragon II, Crest of Wolf y God Panic.
  Ranma queda pendiente por existir varias entregas con nombres semejantes.
- 3DO: Quarantine usa referencia del mismo titulo sin verificar el prensado RE3.
  Las demos Olympic Games y Phoenix 3 no se sustituyen por cajas comerciales.
- Saturn: cuatro rutas exactas resuelven colisiones de puntuacion en el indice.
  Pad Nifty y Virtua Fighter CG Portrait Collection permanecen pendientes.
- PS3: se agregaron tres referencias GameTDB de Ascension, Collection y
  Collection Volume II. SerialStation documenta Volume II como Origins Collection:
  https://serialstation.com/titles/BCES/01278 . La imagen no verifica el serial
  del ISO. Las rutas JPG fueron observadas en las fichas GameTDB correspondientes.
  https://www.gametdb.com/PS3/Downloads es la fuente de referencia adicional.

GameTDB comparte su cadencia y pausas con las otras consultas del proveedor.
Se permiten solo covers JPG en el host art.gametdb.com con IDs PS3 acotados;
no se descargan paquetes, juegos ni archivos ejecutables.

Tercera tanda:

- Pokemon Mini: cinco productos comerciales con etiquetas US/EU/JP normalizadas.
  Los minijuegos extraidos de Party Mini quedan pendientes, sin usar una caja
  de compilacion como si fuera su caja propia.
- SG-1000: cinco referencias del mismo titulo; Alt y el ano no verifican la
  revision del volcado. Los cuatro archivos OM siguen pendientes de revision
  especifica Othello Multivision.
- Master System: Golvellius, Fantasy Zone II, Street Fighter II y Shooting Gallery.
  Los hacks, prototipos y casos no identificados no reciben cajas de juegos base.
- Atari Lynx: siete referencias comerciales; BIOS, test de produccion, demo y
  prototipos conservan su estado pendiente. No se borra ni reclasifica ningun archivo.
- Wii/GameCube: cinco referencias exactas a partir de ID, titulo y plataforma
  en el XML GameTDB. Se incluyen los IDs GameCube D/P que la regla anterior
  descartaba. Las portadas ES y EN se consideran referencias, no una prueba
  del idioma del juego. Los mods no reciben cajas del juego original.

La prioridad ahora se aplica por plataforma entre todos los proveedores, no
solo dentro de Libretro. Se mantiene el maximo de 120 nuevas imagenes por tanda.
Fuentes de contraste: https://ares-emu.net/compatibility/sega-sg-1000 y
https://www.vgdb.com.br/master-system/jogos/golvellius/ .

Pendientes deliberados:

- Pit Fighter Atari 7800: prototipo sin caja comercial documentada en
  https://atariage.com/software_page.php?SoftwareLabelID=1035&SystemID=7800 .
  LaunchBox ofrece fanart; requiere una decision explicita sobre recreaciones.
- Virtual Boy Bound High y Space Pinball: prototipos; no se sustituyen por
  caratulas comerciales de otros juegos ni se presentan reproducciones como oficiales.
- El archivo .nup de Switch 2 no puede identificarse con fiabilidad por su nombre.

Pruebas: scripts/test-small-gaps.mjs. Estas referencias no se aplican al
mantenedor de nombres: son exclusivamente para portadas.

## Naomi: siguiente tanda conservadora

Ultima tanda GBA: cinco referencias descargadas, total 10894 de 17684 archivos;
6790 pendientes. complete indica fin de revision, no cobertura del 100%.
El informe pending-all-covers.json ahora incluye todas las plataformas,
ordenadas por pendientes, sin el corte de 20 del informe abreviado.
Nueva tanda GBA: Glory Days y Zidane Football Generation, referencias de la
misma plataforma con titulo alternativo documentado:
https://en.wikipedia.org/wiki/Super_Army_War
https://www.mobygames.com/game/224161/zidane-football-generation-2002/

Mejoras siguientes: inventario de capacidad por proveedor/plataforma; historial
persistente por tanda; cola manual con motivo y evidencia; contraste arcade
por DAT y metadatos disponibles; candidatos de otras fuentes con confirmacion
previa. No aumentar fuzzy matching ni sustituir prototipos por cajas comerciales.

Hopper e Invasion Force: tanda completada con dos portadas; ZX81 13/20,
total acumulado 10889. Siguiente grupo con referencias seguras: GBA, cinco
variantes de titulo (Ninja Five-O, Ripping Friends, Alex Ferguson, Island Xtreme
Stunts, Shifting Gears). Se contrastan con las rutas exactas del indice GBA
de Libretro, sin fuzzy matching ni sustituciones entre plataformas. Bonus ROMs
y prototipos siguen pendientes. Estas reglas solo modifican arte de referencia.

Revision 2026-12-19: la tanda de tres referencias ZX81 termino, quedan 9 de
20 pendientes; total global observado 10887. Los otros dos incrementos del
total global desde 10882 no se atribuyen a esta tanda sin evidencia por alias.
Se admiten dos referencias adicionales: Hopper (PSS), cuya otra caja se
documenta como otra edicion del mismo titulo, e Invasion Force (Artic), cuya
publicacion IPS se identifica como reedicion del original. No certifican dump.
https://zx81stuff.org.uk/zx81/tape/Hopper
https://zx81stuff.org.uk/zx81/tape/InvasionForce%28IPS%29

Tanda adicional ZX81: 3D Monster Maze, 3D Defender y Night Gunner.
Las editoras alternativas se documentan como reediciones del mismo titulo;
se permite arte de referencia sin certificar la edicion del dump:
https://www.zx81stuff.org.uk/zx81/tape/3DMonsterMaze
https://www.zx81stuff.org.uk/zx81/tape/3DDefender
https://zx81stuff.org.uk/zx81/tape/NightGunner%28Softsync%29
Saturn Pad Nifty y Virtua Fighter CG Portrait Collection tienen fichas externas,
pero no imagenes equivalentes en el indice actual; quedan en revision.
Excellent Dizzy Collection de Master System fue cancelado: no usar la caja
comercial de Game Gear. Ranma PC Engine CD conserva ambiguedad de titulo.

Panel: acceso directo Sin portada en el catalogo, con contador por consola;
Actividad permite abrir los archivos pendientes de cada plataforma. Se usa la
vista de archivos para no ocultar una ROM pendiente por otra version cubierta.
Resolver desde la ficha con la busqueda externa y confirmar manualmente antes
de guardar. Sin portada significa pendiente, no necesariamente inexistente.
Nueva referencia conservadora ZX81: Alien (PSS), contrastada en
https://www.zx81stuff.org.uk/zx81/tapefull.html . No se asigna Hopper por la
ambiguedad entre variantes. Los prototipos, demos y mods siguen en revision.

Revision 2026-12-17: ZX81 incorporo las cuatro referencias de la tanda anterior;
quedan 16 pendientes. Total global observado: 10878 (el incremento global de
seis no se atribuye entero a ZX81). Nueva tanda: Flight Simulation, Forty Niner
y Lunar Rescue, siempre como referencias y sin certificar la edicion del dump.
Fuentes de contraste:
https://www.zx81stuff.org.uk/zx81/tape/FlightSimulation
https://www.zx81stuff.org.uk/zx81/tape/FortyNiner
https://www.zx81stuff.org.uk/zx81/tapefull.html

Resultado verificado: 18 nuevas portadas, 2 pendientes (hmgeo y puyoda).
Total acumulado tras la tanda: 10872. La ultima ejecucion automatica sin
coincidencias nuevas puede mostrar newCovers=0; el acumulado no se pierde.

Siguiente tanda ZX81: cuatro referencias de titulo y plataforma para Namtir
Raiders, Rocket Man, City Patrol y Sabotage. Son imagenes de referencia, no
certificacion de la edicion del archivo. Contraste documental:
https://www.zx81stuff.org.uk/zx81/tape/CityPatrol
https://www.zx81stuff.org.uk/zx81/tape/Sabotage
https://en.wikipedia.org/wiki/List_of_ZX81_games
Frogger, Asteroids, Invaders y Krazy Kong siguen pendientes por editor ambiguo.

Se incorporan 18 referencias explicitas, contrastadas con el DAT MAME y el
indice Sega - Naomi de Libretro. La coincidencia requiere plataforma y nombre
de archivo exactos; no cambia identificadores, nombres originales ni ROMs.
Las imagenes se marcan referenceOnly: no certifican region o revision del dump.
Puyo Puyo Da queda pendiente por falta de imagen equivalente; Heavy Metal
Geomatrix queda pendiente porque la imagen encontrada corresponde a otra revision.

Xbox 360 conserva 14 pendientes: LaunchBox devolvio HTTP 403 y no se insiste
ni se cambia de metodo para eludirlo. ZX81 conserva sus casos ambiguos entre
editoras hasta disponer de una identificacion mas precisa.
La tarea independiente sigue en el Acer con limites y presupuesto existentes;
no interrumpe las descripciones ni modifica Aurora.
