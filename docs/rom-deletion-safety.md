# Revision de eliminacion por archivo (bloqueada)

En cada version de una ficha existe un boton de papelera para revisar exclusivamente ese archivo. Requiere la clave administrativa y muestra nombre, tamano, ruta e ID de Drive, junto con las versiones que se conservaran. No elimina ROMs al abrir el dialogo.

Esta entrega es una previsualizacion: la ejecucion destructiva NO esta habilitada. Drive conserva su permiso de solo lectura. No se cambiaron credenciales ni scopes OAuth. El endpoint de confirmacion siempre rechaza el borrado; no ejecuta eliminaciones en Drive ni en Mongo.

GET /api/v1/admin/rom-deletions/:id/preview calcula el alcance desde un artefacto del propietario y el manifiesto de Drive, no desde una URL enviada por el navegador. POST /api/v1/admin/rom-deletions/:id/confirm exige nombre y fingerprint actuales y rechaza el intento con 409. Fuentes multiples o ausentes quedan bloqueadas adicionalmente.

Pendiente antes de activar: autorizar una credencial de escritura separada, implementar y probar el ejecutor por ID de Drive con comprobacion de identidad y un registro recuperable de la operacion, definir papelera frente a borrado irreversible y retirar solo las referencias exclusivas del artefacto. Tambien se debe impedir que el escaner lo reincorpore. No debe activarse simplemente quitando disabled del boton.

No se incluyen partidas ni otras versiones en el alcance. No se han ejecutado pruebas destructivas. Pruebas: 65 aprobadas; Chromium verifica la previsualizacion de un archivo real y el boton de borrado deshabilitado, sin enviar confirmaciones de borrado.
