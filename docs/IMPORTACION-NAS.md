# Importacion real del NAS (2026-12-05)

Este documento registra la primera importacion. La etapa posterior de descargas
ya esta implementada separadamente: ver DESCARGAS-NAS.md.

## Alcance y resultados

Exportacion PostgreSQL en Acer mediante transaccion REPEATABLE READ READ ONLY.
Solo se consultan nombres, identificadores, rutas, extensiones y tamanos del indice
actual. No se leen archivos ROM, credenciales, partidas ni configuraciones de Aurora.

| Resultado | Cantidad |
| --- | ---: |
| Registros de origen | 12639 |
| Bibliotecas con candidatos | 42 |
| Candidatos importados | 12594 |
| Excluidos por reglas de BIOS/metadatos | 45 |
| Identidades exactas repetidas | 0 |
| Grupos de nombre similar sin extension | 53 |
| Grupos con nombre de archivo igual, incluida extension | 19 |
| Alias anteriores conservados | 12594 |
| Documentos nuevos (primera ejecucion) | 63012 |
| Documentos nuevos (segunda ejecucion) | 0 |
| Referencias inexistentes tras importar | 0 |

Huella del plan canonico:
`acad4a1441652d8502e7361192c5198f7258772711c807765efcde6b13d07de4`.

## Identidad y duplicados

Cada archivo mantiene su alias exacto `SHA256(libraryId + '/' + fileId)` en
`legacyAliases`, vinculado al artefacto. Los UUID internos se derivan de propietario,
tipo de entidad e identidad anterior; no dependen del orden ni del nombre.
La instantanea y el plan privados conservan libraryId y fileId originales.

Un nombre igual NO demuestra contenido igual. Los grupos se conservan separados;
no se eliminan archivos ni se fusionan versiones, idiomas, discos o plataformas.
No se ha realizado deduplicacion binaria: los hashes de ROM permanecen nulos y
verification=unverified. Idioma desconocido y variante kind=unknown. No se inventan
fabricantes, resenas, portadas ni compatibilidad de emulacion; las etiquetas de las
42 bibliotecas se heredan del NAS y aun requieren curacion editorial.

Cada candidato crea su propio game/release/variant/artifact. No es aun un catalogo
editorial de titulos unicos. No se importa la conexion a Google ni se habilitan
descargas: sourceAccounts/sourceLocations y el transporte son una etapa posterior.

## Ejecucion local aislada

Desde C:\Repositorios\apiRoms, con Docker iniciado y acceso SSH autorizado:

```powershell
./scripts/export-nas.ps1
npm run import:plan -- .local/nas-real.json
npm run build
node scripts/migrate-import-schema.mjs
docker compose -p apiroms-lab up -d --build --wait
docker compose -p apiroms-lab run --rm -v C:/Repositorios/apiRoms/.local/nas-real.json:/input/nas.json:ro api node dist/import-cli.js /input/nas.json
```

La migracion amplia solo el enum de variants del laboratorio con unknown; no borra
documentos. No modificar validadores de otros entornos. La API conserva autenticacion
y escucha exclusivamente en 127.0.0.1:18861. Mongo no tiene puerto publicado.

El importador acepta unicamente apiroms_lab/apiroms_test, precomprueba conflictos de
alias y propietario y usa setOnInsert: una repeticion no reemplaza ajustes manuales.
Los padres publicados se insertan despues de sus hijos. No hay transaccion global
en Mongo standalone: un corte puede dejar hijos sin padre publicado hasta repetir
la misma instantanea. La repeticion reanuda sin duplicar. No ejecutar dos imports
simultaneos ni editar el catalogo durante la importacion. No hay borrado ni sincronizacion
destructiva de registros desaparecidos. Cambios de metadatos existentes requieren
una futura reconciliacion explicita; no se aplican silenciosamente.

## Evidencia privada y recuperacion

Archivos ignorados en .local, sin ROMs:
- nas-real.json: instantanea del NAS.
- nas-import-plan.json: identidades originales y propuestas.
- before-real-import.ejson: respaldo del laboratorio antes de importar (vacio).
- variants-validator-before.json: captura del validador de laboratorio.
- duplicate-audit.json: grupos de nombre exacto, no duplicados binarios.
- import-verification.json: segunda ejecucion con inserted=0.
- integrity-verification.json: recuentos y referencias.

Para detener sin borrar el volumen: npm run lab:down. No usar down -v.
No existe rollback destructivo automatico: conservar respaldo e instantanea y
restaurar primero en una instancia separada, nunca sobre un catalogo con ediciones
posteriores sin revisar diferencias. Aurora no consume esta API todavia.

## Pruebas

27 pruebas Mongo/HTTP/unitarias aprobadas, sin omisiones en Docker. Cobertura:
98.97% lineas, 90.10% ramas, 97.62% funciones en modulos cargados por pruebas.
Incluye reanudacion parcial, segunda importacion sin inserciones, conservacion de
edicion manual, conflicto de alias y rechazo de base de produccion.
TypeScript y npm audit aprobados (0 vulnerabilidades reportadas).
Smoke HTTP confirma catalogo real paginado, aislamiento de red y ausencia de montajes
de produccion. No es una prueba de descarga o ejecucion en PS5.
