# Portadas automaticas en el Acer

El temporizador de usuario `apiroms-covers.timer` revisa los indices confiables
cada 12 horas. `Persistent=true` recupera una ejecucion perdida al arrancar.
El usuario dmoir tiene Linger habilitado: no requiere este PC ni una sesion SSH.

No ejecuta descargas de ROMs ni modifica Aurora, partidas o fuentes de nube.
Utiliza solo el worker existente de portadas con descripciones deshabilitadas.
Si otro worker esta activo omite la ejecucion hasta la siguiente ventana.
Preserva los limites de proveedores, 2 GiB de presupuesto y 2 GiB de reserva.
Las coincidencias ambiguas quedan pendientes, no se fuerzan.

En el panel `/catalog/`, Actividad muestra progreso por consola; Catalogo permite
filtrar Sin portada. El informe detallado para administradores reside en
`/home/dmoir/apiroms-data/catalog-media/scheduled-covers.json`.
Los recuentos son por archivo ROM, no por juego agrupado.

Estado: `systemctl --user list-timers apiroms-covers.timer`.
Registro: `journalctl --user -u apiroms-covers.service`.
Ejecutar: `systemctl --user start apiroms-covers.service`.
Detener futuras revisiones: `systemctl --user disable --now apiroms-covers.timer`.
No detener el servicio a mitad de una escritura; esperar al final del lote.
Quitar el temporizador no elimina ningun dato.
