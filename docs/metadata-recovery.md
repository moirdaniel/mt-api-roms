# Recuperacion de metadatos en Acer

El servicio de usuario apiroms-recovery.service revisa las tareas sin modificar
ROMs, partidas, configuraciones de Aurora o credenciales. El temporizador
apiroms-recovery.timer comprueba cada 30 minutos despues de terminar una revision.
Linger permite funcionar sin una conexion SSH o el PC del administrador.

Los workers existentes conservan sus locks. Si hay uno activo, no se duplica.
Las pausas transitorias tienen esperas de 1, 2, 4, 8, 16 y hasta 24 horas;
una fecha Retry-After mas lejana siempre prevalece. La comprobacion de Wikidata
usa su buscador, maxlag=5 y el requester compartido con sus limites persistentes.
No basta con que responda siteinfo para considerar recuperado el buscador.

Los problemas de espacio, integridad o errores desconocidos no se reintentan:
quedan bloqueados para revision manual. No se borran locks automaticamente,
ya que un lock antiguo requiere comprobar antes si el proceso sigue vivo.

El estado se guarda atomicamente en catalog-media/recovery.json y se expone
en metadataProgress.recovery de la API autenticada del catalogo.
Actividad muestra el motivo, codigo de proveedor, proximo intento y progreso.
Los filtros Sin portada y Sin descripcion conservan la lista de pendientes.

Los indices de portadas aceptan solo repositorios explicitamente permitidos;
el parametro diario refresh tiene un formato restringido, no admite URLs libres.
Las portadas se revisan cada 12 horas con apiroms-covers.timer.

Comandos de solo lectura:

    systemctl --user list-timers apiroms-recovery.timer apiroms-covers.timer
    journalctl --user -u apiroms-recovery.service

Detener futuras recuperaciones sin eliminar datos:

    systemctl --user disable --now apiroms-recovery.timer

No detener un worker activo para instalar la mejora. Cambios de scripts se
aplican al siguiente proceso. El respaldo de codigo anterior esta en
/home/dmoir/apiroms-data/backups/recovery-20261213/.

Validacion: tests de politica de espera, limites de URL y referencias PSX;
typecheck y suite unitaria. Las pruebas de Mongo requieren la base de pruebas
separada y no deben apuntar a las colecciones del catalogo real.
