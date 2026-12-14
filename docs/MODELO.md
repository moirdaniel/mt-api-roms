# Modelo MongoDB 0.2.0

## Identidad y aislamiento

Cada documento contiene `_id` UUID, `ownerId`, `createdAt`, `updatedAt` y `version`.
La API publica `id`, nunca `_id` u ownerId. Estos campos no son aceptados en cuerpos
de creacion/edicion. No se reutilizan ObjectId como identidad publica.

Las referencias se validan en la aplicacion dentro del mismo propietario.
MongoDB valida tipos/formato y restricciones unicas, no claves foraneas. No hay
DELETE de entidades ni cambio de referencias padre por PATCH en esta base.
La escritura de cada documento y la comprobacion de version son atomicas.
No hay transacciones multidocumento ni promesas de integridad frente a un DBA
que modifique la base manualmente. La cola local usa lease y recuperacion de
interrupciones; no promete atomicidad Mongo/sistema de archivos. Para publicacion
masiva o escalado distribuido se evaluara replica set y transacciones.

## Jerarquia

Game -> Release (juego + plataforma) -> Variant -> Artifact -> ArtifactPart.
SourceLocation relaciona Artifact con una o mas SourceAccount. Library agrupa
raices de fuentes para una plataforma. Los arrays de regiones/idiomas/raices son
acotados; los juegos y archivos no se embeben en un documento gigante.

| Coleccion | Campos de negocio principales | Uso en esta base |
|---|---|---|
| transferJobs | artifactId, idempotencyKey, state, bytesDone, totalBytes, sha256, sourceFingerprint, errorCode, cancelRequested | Cola persistente activa; solo endpoints de descarga |
| transferRequests | key, artifactId, jobId | Idempotencia persistente incluso al reutilizar copias |
| downloadWorkers | leaseToken, expiresAt | Exclusion y renovacion de un worker por propietario |
| platforms | slug, name, manufacturer, extensions, enabled, iconAssetId | CRUD sin DELETE |
| games | title, originalTitle, description, genres, published, coverAssetId | CRUD sin DELETE |
| releases | gameId, platformId, edition, publisher, developer, releaseDate, published | CRUD sin DELETE |
| variants | releaseId, label, kind, baseVariantId, regions, languages, languageEvidence, revision | CRUD sin DELETE |
| artifacts | variantId, format, byteSize, sha256, label, verification | Metadatos; siempre unverified |
| artifactParts | artifactId, position, filename, byteSize, sha256 | Manifesto multidisco/archivo futuro |
| sourceAccounts | provider, label, enabled, secretRef | Referencia de configuracion, sin OAuth |
| sourceLocations | artifactId, accountId, providerFileId, sourceVersion, relativePath, available | Ubicaciones privadas |
| libraries | name, platformId, enabled, roots | Configuracion de indexacion futura |
| assets | kind, storageKey, mimeType, byteSize, sha256, provider, attribution, licenseNote | Metadatos, no bytes |
| legacyAliases | namespace, value, entityType, entityId | Compatibilidad de identidades existentes |
| scanJobs | libraryId, state, filesSeen, message | Reservada, sin worker ni endpoint de creacion |
| preparationJobs | artifactId, deviceId, state, bytesDone, idempotencyKey | Reservada |
| cacheEntries | artifactId, storageKey, byteSize, sha256, state, lastAccessedAt | Reservada |
| leases | cacheEntryId, deviceId, expiresAt | Reservada; no TTL/expulsion activa |
| devices | name, kind, tokenHash, enabled | Reservada; no emparejamiento activo |
| installations | deviceId, artifactId, state, byteSize, sha256, reportedAt | Reservada; no dice que algo esta instalado |

## Reglas

- Juegos distintos, ediciones, regiones y mods no se fusionan por nombre parecido.
- Una traduccion o mod requiere base original de la misma edicion; no se permiten
  cadenas/ciclos de variantes por PATCH de referencias.
- Idioma `unknown` por defecto en importacion. `verified` es una declaracion
  administrativa con lista de idiomas, no prueba automatica de una ROM.
- SHA256 informado en artifacts no implica verificacion fisica. La API base
  solo admite `verification=unverified`; se necesita un worker para verificar.
- Un mismo hash no fusiona automaticamente variantes. Indice de contenidos
  compartidos y verificacion se resolveran en la siguiente fase.
- Bytes enteros seguros JSON; Mongo admite int/long/double integral con multipleOf 1.
- Assets/ubicaciones solo aceptan rutas relativas sin traversal. No se abren rutas.
- `secretRef` solo acepta `secret://apiroms/...`; nunca contrasenas o tokens.

## Indices

Todas las colecciones: ownerId + _id para cursor. Referencias: ownerId + FK + _id.
Unicos por propietario: platforms.slug; artifactParts(artifactId, position);
sourceLocations(accountId, providerFileId, sourceVersion); assets.storageKey;
legacyAliases(namespace, value); preparationJobs(deviceId, idempotencyKey);
cacheEntries.storageKey; installations(deviceId, artifactId).
Juegos publicados y plataformas activas tienen indices de publicacion/cursor.
La busqueda literal contiene usa regex escapada y maxTimeMS: requiere medir y
evolucionar hacia indice de busqueda antes de un catalogo grande en produccion.

Validadores completos generados en mongo-models.json. Cambios de esquema exigen
migracion explicita: el arranque no amplia validadores existentes silenciosamente.
