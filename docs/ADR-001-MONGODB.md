# ADR 001: MongoDB para apiRoms

Estado: aceptado para laboratorio aislado, 2026-12-05.

apiRoms es un monolito modular TypeScript/Fastify con MongoDB Community.
No migra ni sustituye PostgreSQL de moir-drive-gateway. No se conecta a Acer,
Aurora, ROMs, partidas ni volumenes existentes. Mongo guarda solo metadatos.

Colecciones relacionadas por UUID estables; sin arrays ilimitados de juegos o
archivos dentro de una consola. Validacion JSON Schema tanto HTTP como Mongo,
indices unicos con ownerId, verificacion de referencias en la aplicacion.
En esta base no hay borrado de entidades, para evitar referencias colgantes.

Las escrituras iniciales son atomicas de un documento. No se simulan transacciones
entre documentos. Publicacion masiva, reservas y trabajos requeriran transacciones
en replica set o un protocolo versionado antes de habilitar esas operaciones.

Mongo Community tiene costo de licencia de software de USD 0; infraestructura,
almacenamiento, respaldo y operacion siguen teniendo costo. No se contrata Atlas.
Revisar SSPL antes de ofrecer alojamiento/servicio comercial: no se afirma que
MongoDB sea software con licencia OSI ni que todo modelo SaaS este cubierto.

Fuentes oficiales consultadas:
- https://www.mongodb.com/products/self-managed/community-edition
- https://www.mongodb.com/legal/licensing/server-side-public-license/faq
- https://www.mongodb.com/docs/drivers/node/current/crud/transactions/
