# Operacion y verificacion del laboratorio

## Aislamiento

Docker project apiroms-lab; bases apiroms_lab y apiroms_test. El arranque rechaza
otros nombres de base. Volumen exclusivo lab-mongo y cache propia lab-downloads,
sin montajes de originales del NAS, Aurora o partidas. Mongo no publica puertos;
API solo 127.0.0.1:18861. Solo se leen recursos SMB ya preparados en el Acer.
Desde 0.3.0 tambien hay lectura directa de Drive mediante rclone, inicialmente NES.
Sus rutas y credenciales privadas se describen en GOOGLE-DRIVE-RCLONE.md. El
directorio .local/rclone se monta writable solo para renovar la copia local del
token; no se montan configuraciones ni originales del NAS.
No usar estas claves de laboratorio en produccion ni publicar ese puerto.

El usuario Mongo apiroms_app tiene readWrite solo en estas dos bases. No tiene
root, collMod ni dropDatabase. La inicializacion compara validadores existentes;
si cambian, requiere migracion administrativa explicita. No los relaja al iniciar.

## Comandos

```sh
npm run lab:init
npm run lab:up
npm run lab:test
npm run smoke
npm run docs:export
npm run lab:down
```

`lab:down` conserva el volumen. No usar comandos globales prune ni down -v sobre
otros proyectos. Las claves en .local se generan una vez y no salen por consola.
Si se pierde .local y se conserva Mongo, no regenerar claves a ciegas: hay que
restaurar credenciales o hacer una recuperacion explicita del laboratorio.

## Pruebas

`npm test` corre las pruebas unitarias; las de Mongo se omiten si MONGO_DB no es
apiroms_test. La prueba completa es `npm run lab:test`, dentro de Docker, con
Mongo autenticado real. Solo limpia colecciones de apiroms_test, nunca apiroms_lab.
El cierre libera conexiones incluso si una prueba falla. No necesita privilegio
dropDatabase. Fixtures no incluyen bytes de ROMs ni secretos reales.

Cobertura minima exigida: 80% lineas, ramas y funciones de los modulos cargados.
El arranque server.ts y su cierre real se verifican ademas con smoke/health;
no presentar el porcentaje de modulos como cobertura total de despliegue.

Se prueban jerarquia, referencias, ownerId, rol de dispositivo, campos desconocidos,
NoSQL injection, rutas relativas, limites, cursor ligado a filtro, If-Match,
indices unicos, validadores directos de Mongo y errores sin detalles privados.

OpenAPI se exporta desde la API real y los validadores desde el modelo fuente.
No hay credenciales embebidas en Swagger. Authorize no persiste en localStorage.
El catalogo del laboratorio contiene la importacion real documentada en
IMPORTACION-NAS.md. Descargas y pruebas reales estan en DESCARGAS-NAS.md.

## Limites antes de produccion

- Evaluar SSPL para distribucion/servicio comercial y licencias de imagenes.
- Separar usuarios Mongo de runtime, migraciones y pruebas.
- Autenticacion de administradores, claves por dispositivo y auditoria persistente.
- TLS, rotacion de secretos, pruebas de carga y estrategia de busqueda indexada.
- Replica set/transacciones para flujos de varios documentos y publicacion masiva.
- Respaldos y restauracion ensayados; no hay automatizacion de backups instalada.
- Pendientes: login OAuth en panel, Range, limpieza administrativa de cache
  y claves/tickets individuales por dispositivo; las transferencias NAS ya existen.

No se ha desplegado fuera de este PC ni se ha modificado la cadena de PS5.
