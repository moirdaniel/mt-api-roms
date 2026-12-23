# Plan maestro de apiRoms para Hermes

Estado: propuesto; no autoriza ejecutar todas las fases ni desplegar cambios.
Base comprobada: docs/ESTADO-GUARDADO.md. Repo: moirdaniel/mt-api-roms.

## 1. Objetivo y limites

Consolidar apiRoms como biblioteca personal de ROMs con administracion clara,
catalogo rapido, metadatos verificables, descargas fiables y Jugar web para los
sistemas realmente compatibles. Aurora sera un consumidor futuro de la API,
pero no se modifica durante este plan.

Completo significa que los flujos soportados funcionan de extremo a extremo y
que las limitaciones se ven claramente. NO significa emular todas las consolas,
encontrar todas las portadas o convertir el catalogo en distribucion publica.
La presencia de una ROM no equivale a compatibilidad de su emulador.

Reglas no negociables:

- Conservar UUID, alias legacy, fichas, versiones, fuentes, descargas y portadas.
- Conservar partidas, claves y espacios de guardado de todos los motores.
- No tocar Aurora, cadena PS5, otros emuladores ni recursos Samba/montajes.
- Drive y NAS se leen; no mover, renombrar ni borrar originales durante el plan.
- No bajar limites de seguridad, reserva de disco ni validaciones para pasar tests.
- No descargar ROMs externas ni incluir ROMs, BIOS, claves o tokens en Git.
- No actualizar herramientas, motores o dependencias sin un cambio acotado y probado.
- Una relacion entre plataformas no hace equivalentes sus archivos.
- Un sistema solo se habilita tras pruebas reales del flujo y revision visual.
- Los casos de metadatos dudosos quedan pendientes; no sustituirlos por inventados.

## 2. Arquitectura a conservar

Node.js 24 + TypeScript + Fastify + MongoDB 8; frontend web existente; Compose;
workers/timers systemd del usuario; rclone backend; assets privados en disco.
No migrar a otro framework o base de datos como parte del redisenio.

Separar responsabilidades de forma incremental:

1. Dominio: identidad, juego, plataforma, edicion, variante, archivo y ubicacion.
2. Catalogo: agrupacion, busqueda, disponibilidad y proyecciones persistentes.
3. Fuentes: conectores y rutas por consola, siempre internas.
4. Trabajos: descubrimiento, portadas, descripciones, nombres y descargas.
5. Media: originales, variantes, referencias, licencia y entrega autenticada.
6. Reproduccion: capacidades y adaptadores de motores, controles y guardados.
7. Presentacion: administracion, exploracion, actividad y reproductor.

Usar los modulos actuales; dividir src/app.ts o web/app.js solo cuando una tarea
concreta lo necesite. No hacer una reescritura transversal para empezar.

## 3. Inventario inicial y verdad operativa

La base incluye catalogo real, multiples ROMs por juego, agrupacion reversible,
fuentes por consola, lectura rclone/NAS, cache y descargas verificadas, colas de
enriquecimiento, WebP y panel privado por HTTPS. Hay 28 sistemas web beta.
ZX81/CPC no estan resueltos; 3DS sigue pendiente. El resto de sistemas pendientes
no se debe presentar como una simple lista de emuladores por instalar.

Problemas ya identificados:

- Disco Acer con aproximadamente 2,7 GiB libres: menor que la reserva de respaldos.
- Respaldo automatico activo pero ultima ejecucion fallida por presupuesto.
- Codigo operativo fuera de un checkout Git trazable.
- Versiones divergentes entre package.json, panel, API y betas de reproductor.
- Documentacion antigua afirma que no hay funciones que ahora si existen.
- npm test actual solo selecciona test/*.test.ts; hay pruebas .mjs separadas.
- Una prueba automatica de cambio de pixeles puede confundir UI con gameplay.
- Mando virtual no demuestra que un mando fisico funciona en un dispositivo.

Hermes debe verificar y fechar estos puntos antes de cambiar comportamiento.

## 4. Orden de trabajo y puertas

P0 Seguridad y continuidad -> P1 contratos y observabilidad -> P2 UI base ->
P3 catalogo -> P4 fuentes/cache/descargas -> P5 metadatos -> P6 Jugar ->
P7 seguridad ampliada -> P8 distribucion y publicacion.

Cada fase se entrega en lotes pequenos con pruebas, evidencia y un commit propio.
No encadenar todo el proyecto sin revision. Primero una ruta vertical completa:
consola -> juego -> version -> descarga -> jugar -> guardar -> volver al catalogo.
Despues ampliar sin romper lo anterior. Las metricas se comparan con un checkpoint.

## 5. Fase P0: proteger antes de modificar

### A01. Captura y trazabilidad

Inventariar codigo local y Acer sin leer secretos a consola. Comparar hashes de
src, web, scripts y deploy; distinguir diferencias de despliegue y archivos
generados. Capturar versiones, imagenes Docker, timers, salud y limites.

Aceptacion: estado fechado, archivos discrepantes listados sin sobrescritura;
commit de base identificable y recursos protegidos enumerados. No hacer git clean.

### A02. Espacio, respaldo y restauracion

Verificar espacio, ultimo backup y su manifiesto. Proponer destino independiente
con capacidad y pedir aprobacion para configurarlo. No usar /boot, EFI ni otro
servicio como almacen improvisado. No podar Docker ni caches ajenas.
Reutilizar scripts/backup-apiroms.py y su verificacion por objetos/hash.

Aceptacion: nuevo snapshot con Mongo restaurado en entorno aislado, assets
verificados, reporte de faltantes y segunda copia fuera del mismo disco. Custodia
de credenciales separada y documentada. Si no hay capacidad, bloquear despliegues.

### A03. Laboratorio reproducible

Crear proyecto/red/volumen/puertos exclusivos en destino aprobado. Datos de
prueba sinteticos para unitarias; muestra real autorizada y de solo lectura para
integracion. Credenciales de laboratorio distintas; nunca apiroms_lab operativa.
Congelar vendor por version y checksum con sus scripts de preparacion existentes.

Aceptacion: instalar, probar, detener y restaurar laboratorio sin acceder a las
rutas de datos operativas. Compose no expone Mongo ni usa volumen de produccion.

## 6. Fase P1: contratos, version y observabilidad

### B01. Contrato verificable de la API

Inventariar rutas reales y su autorizacion desde src/app.ts; exportar OpenAPI del
laboratorio. Reconciliar docs/MODELO.md, ENDPOINTS, OPERACION y README sin borrar
las limitaciones. Registrar operacion soportada, condicion, respuesta y error.

Aceptacion: test que compara rutas documentadas y capacidades con runtime;
validacion de DTO, cursores, If-Match, limites y permisos. No endpoints ficticios.

### B02. Version unificada y salud por componente

Definir version de producto, commit de build y version de motor por separado.
Mostrarlos en footer/Ayuda y diagnostico. Salud de API, Mongo, worker, proveedor,
almacenamiento y respaldo; activo, pausado y fallido son estados distintos.

Aceptacion: el mismo build es identificable en UI y API; errores con requestId,
codigo estable, mensaje util y accion segura, sin rutas o tokens al cliente.

### B03. Indicadores medibles

Por consola: juegos agrupados, archivos/versiones, disponibles/ausentes/desconocidos,
portadas y descripciones cubiertas/pendientes/dudosas. Contadores no mezclan juegos
con archivos. Colas separadas, ultimo avance, motivo, proximo intento y rendimiento.

Aceptacion: cifras derivadas del mismo conjunto que abre el filtro. ETA solo con
avance y muestras suficientes; pausas/cuotas muestran estimacion no disponible.

## 7. Fase P2: UI moderna de administracion

### C01. Estructura y navegacion

Diseñar un shell con Consolas, Catalogo, Jugar, Descargas, Actividad y Configuracion.
Separar opciones administrativas de acciones cotidianas. Sidebar expandida o rail
de iconos con tooltip; preferencia persistente. Movil: drawer que no tapa contenido
tras navegar, cierre por Escape, foco controlado y fondo inerte.

Aceptacion: menu sin saltos, foco visible y aria-expanded correcto; URL conserva
filtros, pagina y retorno desde fichas. Cerrar sesion no queda flotando sobre enlaces.

### C02. Sistema visual

Mantener HTML/CSS/JS actuales. Tokens para superficies, contraste, tipografia,
espaciado, foco, estado y densidad. Base oscura neutra con acentos limitados; temas
retro, claro y oscuro opcionales. Fotos reales de consolas con licencia/referencia;
portadas respetan proporcion mediante contain, sin marcos que recorten la imagen.
Iconos de la libreria existente, sin emojis como controles ni fondos decorativos
que compitan con el trabajo. No convertir el administrador en una tienda de ofertas.

Aceptacion: layouts a 390, 768, 1280 y 1920 px; zoom 200%; sin solapamientos.
Contraste WCAG AA y objetivos tactiles adecuados. Estados vacio/error/carga claros,
sin datos ficticios presentados como reales. Prototipo revisado antes de extender.

### C03. Listados y edicion

Cuadricula y lista con preferencia; filtros por familia, consola, estado Online,
idioma, region, disponibilidad, metadatos y versiones. Busqueda accesible con
cancelacion de respuestas antiguas. Edicion en modal o panel lateral coherente,
validacion junto al campo, resumen antes de confirmar y conflicto de version visible.

Aceptacion: abrir/cerrar ficha conserva scroll y seleccion; filtros se pueden
limpiar; no hay acciones destructivas ambiguas ni operaciones al seleccionar.

## 8. Fase P3: catalogo y mantenedor tipo Plex

### D01. Identidad y agrupacion

Conservar Game -> Release -> Variant -> Artifact y las ubicaciones. Un juego de
la misma consola muestra una tarjeta con sus ROMs, no una tarjeta por region.
Versiones explicitas: Europa/USA, idioma y evidencia, revision, traduccion/mod,
formato, partes, tamano y disponibilidad. Genesis/Mega Drive comparten exploracion
sin perder origen. Relaciones entre consolas mantienen releases e identificadores.

Aceptacion: fusion/separacion manual reversible, preview del resultado, historial
y control de concurrencia. Sin fusiones automaticas por parecido o solo por hash.
Cada version mantiene su descarga. Los archivos originales nunca se renombran.

### D02. Indice persistente y rendimiento

Revisar el indice de agrupacion existente, no crear otro sin medir. Invalidar por
importacion, edicion, union/separacion y cambios de disponibilidad. Indexar filtros
y orden estable; proyecciones limitadas y carga de versiones solo al abrir ficha.

Aceptacion propuesta, medida sobre inventario real actual: p95 de paginas calientes
menor de 500 ms en red local; primera respuesta fria menor de 2 s. Registrar hardware,
tamano del catalogo y consultas. Ajustar metas con evidencia, no ocultar resultados.
Pruebas de cursor sin saltos/duplicados y crecimiento al doble del inventario en lab.

### D03. Ficha y disponibilidad duradera

Titulo visible editable distinto del nombre original; portada, descripcion, autor,
fecha, genero, region/idioma con origen, archivos y estado. Ficha/arte persisten si
falta una ROM. Estados desconocido, comprobando, disponible, ausente y error de
proveedor; un fallo OAuth/cuota no debe marcar todos los archivos como eliminados.

Aceptacion: revinculacion con candidatos y confirmacion por archivo, preservando
IDs y metadatos. Un borrado local de cache no afecta disponibilidad del original.

## 9. Fase P4: fuentes, cache y descargas

### E01. Fuentes por consola

Administrar multiples raices por consola en backend. Drive/rclone primero y NAS
existente como fuente conservada; adaptadores futuros bajo contrato comun. Activar/
desactivar fuente no borra su ficha ni archivos. Credenciales fuera de respuestas.
No agregar OAuth publico multiusuario como efecto lateral de esta pantalla.

Aceptacion: estado/capacidad del proveedor, permisos y ruta seleccionada visibles
solo a admin; explorador paginado con IDs internos, sin aceptar rutas arbitrarias
del cliente. Rclone con permisos de lectura, filtros por formato y pruebas de limites.

### E02. Descubrimiento y reconciliacion

Escaneo incremental, ultimo resultado valido, checkpoints y bloqueo por biblioteca.
Filtrar saves, configs, BIOS y ejecutables de instalador. Modelar juegos con varias
partes, discos y dependencias; actualizaciones/DLC de una carpeta no son juegos nuevos.

Aceptacion: repetir escaneo no duplica IDs; interrupcion reanudable; delta a revisar
antes de altas dudosas; sin baja masiva por indisponibilidad temporal del proveedor.

### E03. Cache controlada

Reutilizar copia verificada por identidad/contenido, con limites globales y por
consola, reserva libre y prioridades. Diseñar LRU solo para copias regenerables;
pin/lease para juego activo o descarga en entrega. No aplicar limpieza automatica
hasta identificar todas las clases de datos y recibir aprobacion de politica.

Aceptacion: presupuesto respetado concurrentemente, no se expulsa contenido en uso,
descargas parciales separadas y retomadas solo si fuente/version coinciden; sin
renombrar un parcial como listo. Metadatos e imagenes no dependen de tener la ROM.

### E04. Centro de descargas completo

Encolar, progreso bytes/total, velocidad suavizada, ETA cuando proceda, verificar,
listo, fallo, cancelar y reintentar con idempotencia. Nombres de archivo legibles
mediante Content-Disposition seguro, Unicode normalizado y extension correcta.
Evaluar HTTP Range/If-Range en copias completas antes de anunciar reanudacion.

Aceptacion: checksums coinciden, permisos se revalidan al entregar, archivo truncado
no se sirve como listo, 206/416 y desconexion cubiertos si Range se implementa.
Error de autenticacion no genera una descarga HTML con extension de ROM.

## 10. Fase P5: enriquecimiento y medios

### F01. Tres tareas independientes

Portadas, descripciones y nombres tienen presupuestos y estados separados por
consola. Respetar Retry-After/maxlag, backoff con jitter, exclusividad y checkpoints.
No reintentar indefinidamente candidatos agotados; reabrir por fuente nueva o
revision manual. Una cola pausada no bloquea las otras.

Aceptacion: un reinicio no pierde trabajo ni duplica assets; progreso acumulado y
delta desde checkpoint separados; alerta util cuando no existen coincidencias seguras.

### F02. Coincidencias manuales claras

Accion Buscar coincidencia en ficha: texto editable, plataforma preseleccionada,
resultados con imagen, fuente, titulo, region/edicion y motivo de coincidencia.
Seleccion separada para portada y descripcion; preview, confirmar y deshacer.

Aceptacion: no reemplaza manuales por automaticos; conflictos 412 se resuelven sin
pisar datos; XSS/URLs no permitidas rechazados; el usuario sabe que esta eligiendo.

### F03. Imagenes rapidas y protegidas

Conservar PNG originales y derivados WebP por contenido; miniatura/ficha con fallback,
carga diferida, dimensiones estables y decodificacion asincrona. ETag/cache privada;
no URLs directas Drive ni rutas internas. Validar MIME, dimensiones y tamano.

Aceptacion: originales intactos por hash, derivados menores cuando convenga, 200/304,
401 sin sesion, sin recortes ni deformaciones; sin transformar durante cada peticion.
Fuentes/licencias y atribuciones conservadas. Optimizar solo si hay presupuesto.

## 11. Fase P6: Jugar web fiable

### G01. Registro unico de capacidades

Consolidar capacidades duplicadas de Online, perfiles y backend: sistema, motor,
version/checksum, formatos, limites, BIOS, guardado, teclado/mando, estado y motivo.
Migrar por adaptadores sin cambiar URLs ni claves de partidas ya utilizadas.

Aceptacion: las 28 entradas actuales y sus limites no desaparecen; una plataforma
pendiente no muestra Jugar. El catalogo no promete compatibilidad por extension sola.

### G02. Flujo vertical comun

Elegir version -> preparar copia -> verificar -> iniciar por gesto del usuario ->
jugar -> guardar -> volver/cambiar ROM. Mantener seleccion/filtros. Progreso inline
no bloqueante; permitir cancelar. Pausa explicita al perder foco y antes de cambiar.

Aceptacion: error accionable y recuperable, sin descarga duplicada ni hilos/audio
residuales; cambiar ROM libera recursos y no aplica la partida de otra ROM.
Probar mando estandar, desconectar/reconectar, teclado remapeable y tactil si soportado.

### G03. Video, audio y guardados

Proporcion original, pixel-perfect opcional, fullscreen, volumen y buffers medidos.
Guardar/cargar, exportar/importar y recuperacion tras recarga con version de motor.
Distinguir SRAM/EEPROM de save-state. Jaguar no debe prometer estados que no tiene.
Mantener guardados locales actuales; sincronizacion servidor es una fase opcional,
no migracion implicita. Nunca subir partidas sin consentimiento.

Aceptacion: frames utilmente cambiantes dentro del juego, no cambio de DOM/escala;
captura visual y prueba manual de controles/audio en el dispositivo objetivo.
Importar una partida de sistema/ROM/motor incorrecto se rechaza sin perder la existente.

### G04. ZX81/CPC y ampliaciones

Usar docs/DIAGNOSTICO-ZX81-CPC.md. Laboratorio con suficiente disco, fuente oficial
revisada, compilacion fijada y adaptador acotado. No parchear bytes de ROMs ni
activar un sistema porque llegue a BASIC, a la introduccion o porque aumenten frames.
Al cambiar nucleo, separar formato/namespace del guardado y ofrecer compatibilidad
explicita; conservar los archivos antiguos aunque no puedan importarse.

Aceptacion: ROM pequena existente, pantalla de juego, acciones reales de teclado y
mando, roundtrip de guardado, recarga, ausencia de regresiones y modo desplegado.
Si no cumple, mantener pendiente con causa y evidencia. No prometer 3DS/PS2/PS3/Wii/
Switch ni otras plataformas web sin evaluar motor, formatos, hardware y requisitos.

## 12. Fase P7: seguridad y acciones sensibles

### H01. Acceso y aislamiento

Conservar HTTPS, Cloudflare Access y autenticacion propia sin abrir Mongo, Samba,
rclone o paneles internos. Verificar rol admin/lector, ownerId, CSRF/Origin, cookies,
CSP y permisos en cada recurso. Nunca incluir claves en URLs, DOM o logs.

Aceptacion: pruebas anonimas, identidad equivocada, sesion expirada durante descarga,
NoSQL injection, traversal, SSRF y archivos comprimidos maliciosos, sin ataques
contra servicios de terceros. Usar bibliotecas establecidas para autenticacion.

### H02. Borrados y auditoria

Separar quitar copia de cache, ocultar ficha, desvincular origen y borrar original.
Las acciones sobre originales quedan deshabilitadas en este plan; su revision
posterior requiere autorizacion, cuenta de escritura separada, preview por archivo,
confirmacion fuerte y auditoria. No ampliar permisos del rclone de lectura.

Aceptacion: ninguna tarea automatica elimina ROMs, variantes, partidas ni backups;
auditoria de cambios editoriales reversible y logs con redaccion de secretos.

## 13. Fase P8: entrega mantenible

Instalacion Linux documentada, Compose parametrizado, diagnostico previo de puertos,
memoria y disco, .env.example sin secretos, generacion segura y actualizaciones
reversibles. Separar runtime/migraciones/pruebas y preparar despliegue por commit.
Evaluar licencias de MongoDB, motores, assets y proveedores antes de ofrecerlo a
terceros. No convertir una revision tecnica en una garantia legal/comercial.

Aceptacion: instalacion vacia reproducible en servidor de prueba, importacion con
IDs conservados, respaldo/restauracion, upgrade y rollback ensayados; ninguna ROM,
BIOS o credencial real dentro de la distribucion. Acceso publico nunca por defecto.

## 14. Estrategia de pruebas y regresion

- Unitarias TS y MJS: incluir ambas en CI; medir cobertura de modulos realmente
  cargados, objetivo >=80% en dominio/colas/cache/autorizacion, no un numero ficticio.
- Integracion: Mongo autenticado en base exclusiva de pruebas; dos propietarios,
  roles, If-Match, duplicados, joins, invalidacion, reinicios y fallos de proveedores.
- Proveedores: fakes para errores/cuotas en CI y una muestra real autorizada por
  consola, sin escanear o descargar masivamente como parte de cada build.
- E2E Playwright: login, menu, filtros, paginar, ficha, coincidencia, versiones,
  descarga/cancelacion, disponibilidad, Jugar y recuperacion de guardado.
- Visual: capturas desktop/movil, zoom y contraste; assets no vacios, proporcion
  correcta y ausencia de overlap; no aceptar como gameplay cambios de presentacion.
- Emulacion: navegador temporal aislado por test, checksums de ROM y controles
  virtuales; registrar aparte mando fisico, audio y dispositivo confirmado por usuario.
- Resiliencia: falta de espacio, token expirado, maxlag/429, red cortada, archivo
  cambiado en origen, proceso caido, lock ocupado y copia parcial/corrupta.
- Operacion: restauracion de backup, prueba de upgrade/rollback y reserva minima.
- Seguridad: npm audit, revision de diff/secretos y licencias. No analisis de ruptura
  criptografica, payloads ni modificacion de protecciones de consolas.

Comandos de partida, siempre leyendo primero sus precondiciones:

```sh
npm run check
npm run build
node --test test/retro-play.test.mjs test/gba-play.test.mjs test/retro-archive.test.mjs
npm audit --omit=dev
```

El npm test actual no cubre los MJS y puede omitir integracion Mongo. No ejecutar
lab:init, lab:test ni una limpieza de fixtures con variables/volumenes operativos.
Los smoke Acer existentes contienen IP/rutas de instalacion: revisarlos y adaptar
al lab antes de usarlos. No ejecutar todos los smoke contra produccion por defecto.

## 15. Condicion de cierre

Una fase se considera lista solo con: codigo revisable, pruebas y evidencia,
documentacion actualizada, impacto/rollback definido y aprobacion para desplegar.
Un resultado parcial debe indicar que funciona, que no, por que y como reproducir.

Producto beta consolidado: recorrido vertical completo, UI coherente, contratos
reconciliados, tareas recuperables y visibles, metadatos conservados ante fuentes
ausentes, descargas verificadas, sistemas Online honestos y restauracion ensayada.
No se exige completar datos no encontrados ni plataformas tecnicamente inviables.

## 16. Estimacion y delegacion

Estimar cada lote despues de medir su base. No comprometer una fecha global sin
resolver espacio, respaldo y laboratorio. Limitar cada lote a una responsabilidad,
preferentemente 1-3 tareas pequenas y un commit verificable por correccion.
Hermes implementa en rama de trabajo; nosotros revisamos antes de ampliar alcance.
Push, PR, despliegue, cambios de credenciales o servicios y nuevos gastos requieren
autorizacion explicita para el lote correspondiente.
