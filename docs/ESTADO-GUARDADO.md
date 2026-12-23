# apiRoms: punto de continuidad

Comprobacion del Acer: 2026-12-23, aproximadamente 18:24 UTC.
Este documento registra el estado de partida, no promete que todas las funciones
del historial esten verificadas ni que exista un respaldo reciente de los datos.

## Ubicacion y codigo

- Repositorio: https://github.com/moirdaniel/mt-api-roms
- Checkout local: C:\Repositorios\apiRoms
- Codigo Acer: /home/dmoir/apiroms-server
- Datos Acer: /home/dmoir/apiroms-data
- Commit anterior al punto de continuidad: 690e852.
- El commit de este documento guarda el codigo y la documentacion acumulados.
- El checkout operativo del Acer no es un repositorio Git. No confundir su
  contenido con un despliegue trazable por commit; esto debe corregirse en laboratorio.
- Guardar codigo en Git no respalda MongoDB, imagenes, configuracion privada,
  vendor binario, ROMs ni partidas. Estos recursos estan excluidos de Git.

## Estado comprobado

- GET /health/ready por VPN: {"ok":true}.
- Jugar online: 28 sistemas beta habilitados y 37 plataformas sin modulo web.
- ZX81 y Amstrad CPC permanecen deshabilitados. Ver DIAGNOSTICO-ZX81-CPC.md.
- Los timers de portadas, recuperacion, optimizacion y respaldo permanecen
  activos; activo no significa que su ultima ejecucion haya terminado bien.
- El panel privado publicado esta en https://api-roms.moir.cl/catalog/.
  Su autenticacion publica no fue repetida desde un navegador en este checkpoint.
- No se modificaron Aurora, cadena PS5, Samba, ROMs originales ni partidas.

## Alerta de respaldo y espacio

- Volumen raiz Acer: 98 GiB; aproximadamente 2,7 GiB libres, 98% ocupado.
- Ultimo intento automatico: failed, RuntimeError:backup_storage_budget.
- Existe snapshot-20261222T205148032180Z.json, del 22 de diciembre de 2026.
- La documentacion del respaldo anterior registra una restauracion verificada;
  en esta revision se comprobo su existencia, no se repitio la restauracion.
- El respaldo automatico tiene una reserva de 3 GiB. No se rebajo ese limite,
  no se borraron datos para forzarlo y no se genero una copia completa nueva.
- No afirmar que los cambios de datos posteriores al snapshot estan respaldados.
- Prioridad P0 para Hermes: destino de respaldo con capacidad, segunda copia
  independiente y restauracion aislada comprobada antes de desplegar cambios.
- No utilizar /boot ni la particion EFI como destino de datos.

## Lo implementado que debe conservarse

Catalogo MongoDB con identificadores persistentes; juegos y multiples versiones;
agrupacion reversible; disponibilidad sin perder fichas; lectura Drive/rclone y
NAS; transferencias verificadas; colas separadas de portadas, descripciones y
nombres; proveedores por consola; WebP y originales; panel privado; Jugar web.
Las licencias, los limites por juego y las limitaciones de motores siguen vigentes.

## Documentos de traspaso

1. ../tasks/plan.md: alcance completo, fases, criterios y riesgos.
2. ../tasks/todo.md: backlog y puertas de aprobacion.
3. HERMES-ENCARGO.md: instrucciones listas para entregar a Hermes.
4. ONLINE-ESTADO.md: matriz actual; no implica compatibilidad de todas las ROMs.
5. RESPALDOS-Y-OPTIMIZACION.md: formato y limites de los respaldos.

## Validacion del checkpoint

En el Acer: npm run check aprobado; 14 pruebas enfocadas de retro-play, gba-play
y retro-archive aprobadas; npm audit --omit=dev sin vulnerabilidades reportadas.
Esto no equivale a ejecutar toda la integracion Mongo, todos los reproductores o
una auditoria de los binarios WebAssembly. git diff --check paso en el checkout.
Una busqueda basica de patrones de claves privadas/tokens no encontro coincidencias
en el codigo no ignorado; no sustituye una auditoria completa de secretos.

README, MODELO, ENDPOINTS y OPERACION contienen secciones historicas que ya no
reflejan todos los cambios. Se conservan como antecedentes, no como prueba del
estado actual. Hermes debe reconciliar contratos, capacidades y documentacion.
