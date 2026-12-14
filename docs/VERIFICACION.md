# Verificacion

## Ampliacion multiconsola (2026-12-05)

Habilitadas 17 bibliotecas nuevas; con las tres conservadas hay 20 en Drive y
5735 ubicaciones. Diez transferencias completas verificadas con progreso, MD5,
tamaño y SHA-256 hasta el cliente. Siete pruebas bloqueadas correctamente con
HTTP 413 por superar 256 MiB; no son pruebas completas aprobadas. PS4/PS5 sin
origen encontrado en las rutas revisadas. Ver CONSOLAS-DRIVE.md y los reportes.

42 pruebas aprobadas sin omisiones, incluidos nombres Drive con dos puntos y
planificacion segura segun formato, cache y tamaño. Cobertura instrumentada:
99.14% lineas, 86.77% ramas y 95.38% funciones. TypeScript aprobado; npm audit sin
vulnerabilidades npm reportadas. Los procesos reales de rclone se probaron en vivo.

Se compararon completas NES/SNES/Genesis, se conservo el manifiesto NAS byte a
byte y se verificaron otra vez sus copias anteriores. Los 12594 identificadores
y destinos estan intactos. Aurora, originales, partidas y cadena sin cambios.

## Genesis en Google Drive (2026-12-05)

Activada solo la entrada Genesis, conservando NES y SNES. Indice total de Drive:
923 NES + 471 SNES + 918 Genesis = 2312 ubicaciones. Genesis contiene 925 archivos
listados; los 7 omitidos son 3 metadatos y 4 partidas, no ROMs. Solo se leyeron
sus metadatos: no se descargaron ni modificaron las partidas. Auditoria privada:
.local/genesis-omitted-audit.json.

Las entradas completas NES y SNES coinciden con el respaldo previo. El manifiesto
NAS conserva su SHA-256. Los 12594 alias y destinos mantienen la huella conjunta
`2492104733e8f29c1344054456556a9859504f3a01a935eddf9eea5672e21c53`.
Tambien se comprobaron nuevamente por HTTP las copias anteriores de NES, SNES y
NAS, con sus SHA-256 originales: .local/genesis-preservation-check.json.

Descarga real nueva: Sonic The Hedgehog III.zip (1283480 bytes), sourceProvider
gdrive, con progreso queued -> downloading -> ready. Tamaño y MD5 coinciden con
Drive; SHA-256 verificado entre cache y cliente HTTP. Ver
.local/gdrive-download-smoke-genesis.json. No se afirma compatibilidad jugable.

TypeScript, sintaxis del smoke y 38 pruebas aprobados, sin omisiones. Cobertura:
99.12% lineas, 86.73% ramas, 95.81% funciones en modulos instrumentados. npm audit:
cero vulnerabilidades npm reportadas. API y Mongo saludables; API solo localhost,
Mongo sin puerto publicado. No se cambiaron Aurora ni los originales o partidas.

Respaldos: .local/console-sources-before-genesis.json y
.local/gdrive-sources-before-genesis.json. Para revertir solo el conector Genesis,
desactivar su enabled y recrear api sin eliminar datos ni cambiar NES/SNES/NAS.

## SNES en Google Drive (2026-12-05)

Habilitado unicamente SNES junto al NES existente. El nuevo indice contiene 923
ubicaciones NES y 471 SNES (1394 en total), con cero omitidas. Se compararon las
923 entradas NES completas contra el respaldo anterior y no cambiaron; el
manifiesto NAS mantiene exactamente su SHA-256 previo. Genesis sigue deshabilitado
para Drive. No se modificaron los recursos ni el servidor NAS.
Tambien se volvieron a entregar por HTTP una copia NES y una copia NAS anteriores:
sus SHA-256 siguen coincidiendo; ver .local/snes-preservation-check.json.

Prueba nueva por rclone: Super Mario Kart (ESP-CHIP).sfc, 786432 bytes, con progreso
persistente y sourceProvider=gdrive. MD5 y tamaño coincidentes con Drive; SHA-256
coincidente entre cache y cliente HTTP. Evidencia en
.local/gdrive-download-smoke-snes.json. No es prueba de idioma ni ejecucion en PS5.

TypeScript aprobado; 38 pruebas Mongo/unitarias aprobadas sin omisiones, con
99.12% lineas, 86.53% ramas y 95.81% funciones de modulos instrumentados. npm audit
reporta cero vulnerabilidades npm. Smoke confirma localhost y Mongo sin puerto
publicado. Los 12594 alias y sus destinos conservan la huella conjunta anterior.

Respaldos privados: console-sources-before-snes.json y
gdrive-sources-before-snes.json. Para revertir solo SNES, cambiar su enabled a false
y recrear api; no eliminar cache, fuentes NES, volumen Mongo ni manifiesto NAS.
Aurora, partidas y ROMs originales no se modificaron.

## Google Drive 0.3.0 (2026-12-05)

38 pruebas aprobadas, sin omisiones, sobre Mongo real y fixtures locales. Se
probaron rutas por consola, deshabilitacion de fuentes, multiples raices, ambiguedad,
IDs, checksums y conservacion de tareas NAS al dar prioridad a Drive. Una version
distinta del contenido no reutiliza una copia anterior solo por nombre, ID o tamaño.
Los errores de los procesos no revelan tokens ni credenciales.
Cobertura instrumentada: 99.12% lineas, 86.53% ramas, 95.81% funciones. Los
adaptadores de procesos rclone/SMB y el arranque se comprueban ademas en vivo,
no se presentan como modulos instrumentados por estas pruebas.

Conexion real: NES, 923 fuentes, cero omitidas. Se verifico una descarga nueva de
Super Mario Bros. 3 (ESP-Wave).nes desde Google Drive, no desde SMB ni una cache
anterior de apiRoms. Progreso queued -> downloading -> ready y checksum coincidente
tras servir HTTP. Ver GOOGLE-DRIVE-RCLONE.md y .local/gdrive-download-smoke.json.

SNES y Genesis siguen deshabilitados en el conector Google; el NAS se conserva.
La configuracion privada tiene scope drive.readonly y ACL Windows comprobada.
No se cambiaron juegos, configuracion o partidas de Aurora ni el catalogo de IDs.
Comprobacion final: 12594 alias y destinos sin cambios; ademas se hicieron nuevas
copias reales por NAS de SNES (294912 bytes) y Genesis (4779 bytes), y otra NES
por Drive (24592 bytes), todas verificadas tras entrega HTTP. Ambas fuentes
siguen operativas. API solo localhost, Mongo sin puerto publicado, npm audit sin
vulnerabilidades reportadas. Consumo API observado tras las pruebas: 47.96 MiB
(medicion puntual, no una garantia de carga).

## Descargas 0.2.0 (2026-12-05)

La importacion real permanece en el laboratorio, con 12594 candidatos y sus alias.
Las descargas del NAS preparado funcionan con cola, cancelacion, progreso, reserva
de disco y verificacion. Se hicieron cuatro transferencias SMB -> cache -> HTTP
con checksums coincidentes: NES, SNES, Genesis y un archivo Nintendo 64.
Ver DESCARGAS-NAS.md para alcance, limites y evidencia privada reproducible.

34 pruebas aprobadas con Mongo real, sin omisiones. Incluyen corrupcion, corte,
cancelacion durante copia, lease exclusivo, heartbeat, aislamiento, cuotas e
idempotencia de solicitudes reutilizadas. TypeScript aprobado; npm audit reporta
cero vulnerabilidades de dependencias npm. No es un analisis de paquetes del SO.
El adaptador SMB y server.ts se verifican en el servicio real; no estan incluidos
en el porcentaje instrumentado de las pruebas unitarias/Mongo.
Cobertura de modulos instrumentados: 99.18% lineas, 87.26% ramas y 95% funciones.
OpenAPI actual: 42 rutas y 20 modelos. Tras recrear api las cuatro copias listas
siguen disponibles y sus checksums HTTP coinciden. Los 12594 alias anteriores
conservan exactamente sus valores y destinos, verificados por huella conjunta.

Las pruebas reales no ejecutan emuladores ni conectan con la PS5. Aurora, ROMs
originales y partidas permanecen sin modificaciones. No hay nuevos puertos publicos.

## Historico: base 0.1.0

Fecha local: 2026-12-05. Solo Docker Desktop en este PC.

- `npm run check`: aprobado.
- `npm audit`: cero vulnerabilidades reportadas en las dependencias instaladas.
- `npm run lab:test`: 23 pruebas aprobadas, cero omitidas o fallidas; Mongo real.
- Cobertura de modulos probados: 98.79% lineas, 89.64% ramas, 97.44% funciones.
  No incluye server.ts como modulo instrumentado; arranque probado por smoke.
- `npm run smoke`: API loopback, Mongo sin puerto publicado y sin montajes de
  produccion. Catalogo vacio, cero juegos de prueba en apiroms_lab.
- OpenAPI generado: 36 rutas y 57 operaciones, solo funciones implementadas.
- 17 colecciones con validadores y referencias documentadas.
- Swagger real renderizado por Playwright en Edge a 390 y 1280 px, sin errores
  JavaScript. Capturas privadas en .local/docs-390.png y .local/docs-1280.png.
- Servicios apiroms-lab-api-1 y apiroms-lab-mongo-1 saludables.
- Consumo observado en reposo: API 42.48 MiB, Mongo 239.5 MiB. No es un benchmark
  ni una garantia de consumo bajo carga.

No se ejecuto una importacion de datos reales, no se leyeron ROMs ni partidas,
no se conecto al Acer y no se modifico Aurora durante este trabajo.
No hay pruebas de descarga, OAuth o emulacion: esas funciones no estan incluidas.

La primera limpieza de tests intento dropDatabase y fue rechazada por el rol
limitado. Se corrigio la prueba para eliminar solo colecciones de apiroms_test,
sin ampliar permisos. Los tests liberan conexiones aun cuando falla un hook.
