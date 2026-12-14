# Reutilizacion sin migracion del NAS

La base existente permanece en C:/Repositorios/moir-drive-gateway y en el Acer.
apiRoms no monta rutas de originales. Lee por SMB los recursos preparados del NAS
y desde 0.3.0 usa rclone con una copia privada de la autorizacion Google existente.
Los manifiestos locales conservan ubicaciones y checksums. No modifica Aurora,
su API prototipo, la configuracion del NAS ni la PS5.

| Existente | Reutilizado ahora | Integracion posterior |
|---|---|---|
| nas_index_items / nas_index_current | Contrato de snapshot JSON | Adaptador de lectura, con credencial dedicada |
| SHA256(libraryId/fileId) del catalogo Aurora | domain.legacyAlias + legacyAliases | Migracion verificada sin renombrar partidas |
| cache-files.checkBudget | Misma regla pura con pruebas de reserva | Worker de preparacion y cache |
| nas_demand_jobs | Estados separados de preparacion | Adaptador, no segunda cola sobre la misma cache |
| nas_hybrid_copies / leases PS2 | Modelo de copia y reserva | Pinning, heartbeat y recuperacion |
| Conector Google / rclone | Modelo SourceAccount separado | Reutilizar conector, sin copiar tokens a clientes |
| IGDB / portadas existentes | Asset con proveedor y atribucion | Migracion de asociaciones con evidencia |
| Servicio Python de tienda | Referencia de prototipo | No se despliega ni sustituye desde apiRoms |

## Importacion de metadatos

El adaptador acepta una exportacion JSON existente, no recorre discos ni nubes.
No agrupa automaticamente titulos ni infiere tipos de variantes a partir de nombres.
Cada candidato requiere revision; idiomas quedan unknown y no se marca verificado.
Duplicados del mismo identificador se colapsan si coinciden; conflictos se rechazan.
BIOS, partidas e imagenes no se publican como juegos.

```sh
npm run import:plan -- ruta/al/snapshot.json .local/nas-import-plan.json
```

Lee solo el JSON indicado (maximo 32 MiB). Escribe un plan privado dentro de
`.local`, nunca en Mongo. El comando de aplicacion separado y sus limites estan
documentados en [IMPORTACION-NAS.md](IMPORTACION-NAS.md).

El laboratorio contiene 12594 candidatos reales y sus alias anteriores. Las
pruebas usan fixtures desechables exclusivamente en apiroms_test. La exportacion
desde Acer fue de solo lectura; no se han conectado sus servicios al runtime API.
