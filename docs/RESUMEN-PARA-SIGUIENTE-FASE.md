# apiRoms: resumen para la siguiente fase

## Objetivo

apiRoms es el backend privado de una biblioteca personal de ROMs. Centraliza
catalogo, identidades, versiones, fuentes, metadatos, imagenes y copias
verificadas. Su cliente futuro es Aurora Cloud Gamer; no es un emulador ni
una tienda publica que distribuya juegos de terceros.

Repositorio: https://github.com/moirdaniel/mt-api-roms
Panel Acer: http://100.84.14.87:18861/catalog/
Swagger Acer: http://100.84.14.87:18861/docs/
API: /api/v1. El acceso operativo es privado por VPN.

## Arquitectura operativa

- Acer: /home/dmoir/apiroms-server, codigo; /home/dmoir/apiroms-data, datos.
- TypeScript, Fastify, Node.js 24, MongoDB 8, Docker Compose.
- MongoDB sin puerto publicado; API autenticada y ligada a direccion VPN.
- Workers y timers systemd del usuario en Acer, independientes del PC cliente.
- Datos, caches, imagenes, secretos y rclone quedan fuera de Git.
- NAS Gamer Local es otro servicio; apiRoms reutiliza fuentes e identidades,
  no administra sus montajes, Samba, emuladores ni partidas.

## Catalogo y modelo

Jerarquia: consola -> juego -> edicion -> variante -> archivo -> partes y
ubicaciones. Una ficha puede tener varias ROMs, regiones, idiomas, revisiones,
traducciones o mods. La variante y el archivo conservan identidad propia.

El modelo incluye plataformas, juegos, ediciones, variantes, archivos, partes,
fuentes, ubicaciones, bibliotecas, assets, alias y tareas. Tambien hay entidades
previstas de dispositivos, instalaciones, preparaciones y leases: su presencia
en el esquema NO equivale a un flujo cliente operativo.

Los identificadores legacy del NAS se preservan mediante alias y UUID
deterministas. Importar o agrupar no implica mover ni renombrar archivos reales.
Genesis y Mega Drive tienen una vista combinada sin borrar las fuentes originales.
Hay agrupacion manual reversible; los enlaces entre consolas son una relacion
editorial y no convierten archivos de plataformas distintas en equivalentes.

## Panel administrativo existente

- Consolas con categorias por fabricante/familia, imagen y recuentos.
- Catalogo en cuadricula o lista, busqueda, filtros y paginacion.
- Vista agrupada por juego o vista de todos los archivos/versiones.
- Ficha con descripcion, imagen, plataforma, idioma declarado y tamano.
- Edicion manual de titulo visible, descripcion e imagen; conservacion de ROMs.
- Busqueda externa y seleccion manual de referencias; guardar exige admin.
- Union/separacion manual de fichas con control de version.
- Actividad por consola: coberturas, pendientes y estados de tareas.
- Acceso Sin portada, con recuento y listado por archivo para no ocultar
  versiones pendientes detras de otra version que ya tiene imagen.
- Temas visuales y menu adaptable a escritorio/movil.

## Fuentes e importacion

Google Drive mediante rclone usa autorizacion privada backend y rutas por
consola. Tambien puede copiar desde archivos preparados del NAS. Hay escaneo
periodico de Drive, incorporacion sin duplicar identidades y revision de formatos.
Se filtran elementos que no corresponden a ROMs; los dudosos quedan pendientes.

El modelo admite proveedores futuros (S3, Box, OpenDrive, etc.), pero no todos
tienen un adaptador de descarga operativo. Tampoco hay OAuth multiusuario
de nubes desde este panel ni emparejamiento de consolas implementado.

## Descargas y cache

Puede comprobar disponibilidad de un archivo, encolar una copia al Acer,
publicar progreso persistente, cancelar la copia y verificar integridad antes
de servir el contenido listo. Usa idempotencia y exclusividad del worker.
Los limites de cache, reserva de disco y tamano maximo de archivo son reales.

Estados: queued, downloading, verifying, ready, failed, cancelled.
El contenido verificado puede entregarse por /downloads/:id/content.
Esto NO prueba instalacion ni ejecucion en PS5, reanudacion HTTP por rangos,
streaming de ROMs remotas durante el juego o extraccion universal de archivos.
Descargas grandes y plataformas complejas requieren pruebas especificas.

## Portadas, nombres y descripciones

Son tareas separadas. Las imagenes usan Libretro, GameTDB y flyers MAME
2003/2003+/2010/2015. Se conservan fuente, integridad y atribucion.
Los flyers se identifican como promocionales, no como cajas comerciales.
Las referencias no certifican region, idioma o contenido exacto de una ROM.

Descripciones: Wikidata, Wikipedia y GameTDB. Wikidata exige coincidencia
exacta de titulo y plataforma; Wikipedia depende de esa identidad. GameTDB
contrasta ID, titulo y plataforma con su indice local. No se inventan textos.
Nombres visibles arcade se apoyan en DAT/indices; no se renombra la ROM.

X68000 tiene un informe de candidatos en bloque. Solo se incorporan referencias
aprobadas; las editoras, variantes, secuelas o recopilaciones ambiguas no se
resuelven con fuzzy matching agresivo. GB/GBC/GBA tienen normalizacion acotada
de etiquetas conocidas sin descartar anotaciones de hacks o traducciones.

## Configuracion desde el panel

Proveedores permite elegir consola y tipo: Portadas y flyers o Descripciones.
Cada tipo guarda ajustes y revision independientes. Guardar requiere admin.
Los workers leen una instantanea al comenzar la tanda, sin reinicio de tareas.

- Imagenes: habilitacion, fuentes compatibles, 1-12 imagenes por consola/tanda.
- Descripciones: habilitacion, fuentes compatibles, 1-20 juegos por tanda.
- Espera externa: 7-60 segundos; nunca por debajo del minimo seguro.
- Wikipedia requiere Wikidata; GameTDB puede usar el indice local sin HTTP
  por cada juego. No se gestionan claves de proveedor ni URLs arbitrarias.
- Estados, pausas y configuracion pendiente de aplicar visibles.

## Automatizacion y seguridad

La cola encadena tandas con progreso, descansa un minuto entre ellas y cede
despues de 20 tandas. El timer comprueba admision cada 15 minutos. Cuando no
hay coincidencias nuevas, espera 12 horas. Esto no garantiza completar el 100%.
Respeta Retry-After, maxlag y cooldowns. Los problemas de disco o integridad
no se desbloquean a ciegas. Las tareas se ejecutan sin depender del PC local.

Hay claves distintas de lectura/dispositivo y administrador, sesiones privadas,
control de origen, limites HTTP, esquemas estrictos y control de concurrencia.
Es una instalacion de un propietario, NO un SaaS multiusuario terminado.
La eliminacion de originales tiene previsualizacion, pero permanece bloqueada
por la proteccion de solo lectura; no debe anunciarse como borrado operativo.

## Instantanea, no cifras en vivo

Ultima verificacion de datos en esta conversacion: 17684 archivos, 11715
imagenes y 3653 descripciones. Son archivos, no juegos unicos. Los reintentos
posteriores pueden cambiar los recuentos; consultar Actividad para datos vivos.
La cobertura visual y textual sigue incompleta. Las ultimas tareas ampliadas
incluyen MAME 2003 y coincidencias portatiles; no se cuentan candidatos como
descargas o textos confirmados. Algunos documentos antiguos tienen cifras
y versiones anteriores; no deben usarse como estado actual del servidor.

## Siguiente fase recomendada: contrato cliente Aurora

1. Fijar contrato versionado para consolas, juegos agrupados, variantes,
   detalle, imagenes, disponibilidad y descargas, con pruebas de contrato.
2. Autenticacion y revocacion por dispositivo, sin exponer la clave admin.
3. Integrar una consola piloto (GBA) de extremo a extremo: catalogo, detalle,
   elegir ROM, preparar archivo en servidor, transferir al cliente, verificar,
   ejecutar y volver a biblioteca. Confirmacion fisica en el dispositivo.
4. Mantener distincion: disponible en nube, cache del Acer y descargado en PS5.
5. Diseno de errores, cancelacion, reintento y reanudacion probada, con progreso.
6. Gestion de espacio en cliente y destinos externos; borrado exclusivo de
   copias descargadas sin borrar partidas ni origen.
7. Adaptador de emulador por consola, BIOS aportadas por el usuario cuando
   correspondan, idioma, mando y rutas de guardado separadas de la cache.
8. Pruebas con redes lentas, reinicios, archivos grandes, duplicados y varias
   versiones; limites y permisos verificados antes de ampliar consolas.

Para distribuir o comercializar despues: instalador portable sin rutas Acer
fijas, migraciones, backup/restauracion comprobados, observabilidad, gestion
de secretos, multiusuario si se requiere y revision de licencias de codigo,
dependencias, imagenes y datos. No incluir ROMs ni secretos en distribuciones.

Aurora no esta integrada con esta nueva API por el hecho de que el backend
este operativo. Tampoco se han modificado su app, la cadena PS5 ni partidas.
