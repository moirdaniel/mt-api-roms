# Encargo para Hermes: consolidar apiRoms

## Contexto

Trabajas sobre https://github.com/moirdaniel/mt-api-roms, no sobre Aurora.
Lee primero docs/ESTADO-GUARDADO.md, tasks/plan.md y tasks/todo.md.
El usuario quiere una biblioteca personal moderna, ordenada y fiable: multiples
ROMs por juego, portadas y fichas, descargas verificadas y Jugar web donde sea viable.
No rehagas el proyecto ni sustituyas su framework o base de datos.

## Primera tarea autorizada en este encargo

Ejecuta SOLO el Lote 1 de tasks/todo.md: diagnostico de solo lectura.
No implementes todas las fases de una vez. Devuelve el estado, las diferencias
reales y un siguiente lote de 1-3 tareas para revision independiente.
Si no dispones de acceso al Acer, no simules resultados: entrega lo comprobado
en el checkout y lista exactamente lo que falta verificar.

## Datos operativos privados

- Checkout Windows: C:\Repositorios\apiRoms
- SSH por Tailscale: dmoir@100.84.14.87
- Codigo Acer: /home/dmoir/apiroms-server
- Datos Acer: /home/dmoir/apiroms-data
- API VPN: http://100.84.14.87:18861
- Panel: https://api-roms.moir.cl/catalog/
- Compose operativo: compose.server.yml
- El checkout Acer no tiene .git; no asumas que equivale al ultimo commit.
- No leas ni imprimas secretos. Usa solo los mecanismos ya autorizados y pide
  renovacion de SSH al usuario si el servicio la exige. Nunca eludas autenticacion.

Estado observado: API saludable; 28 sistemas Online beta; ZX81/CPC pendientes;
respaldo automatico fallido por backup_storage_budget y solo unos 2,7 GiB libres.
Existe snapshot anterior, pero no se ha repetido su restauracion en este traspaso.
Verificar de nuevo: estos datos cambian. Un timer activo no demuestra exito.

## Reglas de ejecucion posteriores

1. Preserva UUID/alias, agrupaciones, todas las versiones y descargas existentes.
2. No toques Aurora, cadena PS5, emuladores ajenos, partidas, Samba ni montajes.
3. No escribas, renombres ni borres ROMs originales; Drive permanece de lectura.
4. No detengas colas operativas ni cambies proveedores/cuotas para hacer pruebas.
5. No borres datos para liberar espacio, no hagas prune y no rebajes la reserva.
6. Prueba en laboratorio con volumen, base, credenciales y puertos exclusivos.
7. Antes de despliegues: respaldo nuevo y restauracion aislada, con capacidad.
8. Un juego puede tener varias ROMs de la misma consola. Agrupar no elimina
   variantes. Entre consolas conserva releases/relaciones, no mezcles archivos.
9. Portadas, descripciones y nombres son tareas separadas, con procedencia,
   limites y pendientes dudosos. No inventes coincidencias ni textos.
10. No habilites Jugar por ver BASIC, una introduccion o frames en aumento.
    Exige controles dentro del juego, guardado/recarga, revision visual y pruebas
    desplegadas. Mando virtual no equivale a confirmacion de mando fisico.
11. En UI prioriza un administrador claro: menu compacto, busqueda, filtros,
    multiples versiones visibles y estados comprensibles. No una landing/tienda.
12. No incluyas claves, datos, imagenes descargadas, ROMs, BIOS ni backups en Git.
13. Usa bibliotecas establecidas para autenticacion y verificacion funcional.
    No investigues ni alteres protecciones criptograficas de consolas o juegos.
14. Cada lote posterior requiere alcance aprobado; commits pequenos por cambio.
    No pushes, PR, despliegues, gastos ni cambios de credenciales sin permiso.

## Entrega esperada del Lote 1

- Version/commit, salud por componente, espacio y estado real del respaldo.
- Diferencias local/Acer sin sobrescribirlas, incluyendo vendor generado.
- Mapa de rutas, capacidades, tests y documentacion obsoleta.
- Riesgos P0/P1 y propuesta concreta del primer lote implementable.
- Comandos de solo lectura ejecutados y evidencia sin credenciales.
- Lista de verificaciones pendientes. No presentar memoria o historial como prueba.

Para los lotes de implementacion aprobados: archivos cambiados, commit, pruebas,
metricas/capturas, riesgos y rollback. Nosotros revisamos antes de ampliar alcance.
