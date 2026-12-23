# Evaluacion web de Nintendo 3DS

Finalizacion: 2026-12-23T05:43:03.360Z
Revision examinada: 935a6bc003ad8fa9487261ad20acb0203c816db4

Resultado: Prueba no aprobada para produccion; 3DS permanece pendiente.

## Prueba real

ROM: Bust-A-Move Universe.3ds. Copia verificada: si.

| Motor | Memoria WASM inicial | Rendimiento al terminar | Guardado | Recuperacion | Resultado |
| --- | ---: | --- | --- | --- | --- |
| software | 768 MiB | 3 game FPS / 5 display FPS / 5% speed | Saved slot 1 - 3.4 MiB. | Loaded slot 1 - 3.4 MiB. | No aprobado |
| webgl2 | 768 MiB | 31 game FPS / 14 display FPS / 53% speed | Saved slot 1 - 3.3 MiB. | Loaded slot 1 - 3.3 MiB. | No aprobado |

## Bloqueos

- software: Rendimiento sostenido insuficiente o sin medir.
- webgl2: Rendimiento sostenido insuficiente o sin medir.

## Alcance y limites

- Chromium headless sobre Acer con SwiftShader: no representa una prueba de GPU fisica ni garantiza el comportamiento de otros clientes.
- Pantallas y solicitudes externas se probaron en un puerto efimero de 127.0.0.1, con aislamiento de origen solo en ese servidor.
- Contextos de navegador temporales y separados de apiRoms; no se accedio a los guardados existentes.
- La ROM original no se modifica; solo una copia verificada del catalogo en el directorio privado del laboratorio. No se convierten ni descifran archivos.
- No se publican bibliotecas, descargas externas, IA, servicios LAN ni puertos nuevos. El servidor y el navegador terminan al finalizar.
- No se cambian Aurora, MongoDB, Samba, la configuracion de Jugar ni sus ocho sistemas habilitados.
- Se exige imagen valida, seis muestras consecutivas con al menos 24 FPS y 85% de velocidad, controles y guardar/cargar antes de considerar una integracion.
- El reenvio de teclado y mando virtual no sustituye jugar con un mando fisico.

## Repetir

En el Acer: `node scripts/evaluate-3ds-web.mjs --game` y luego `node scripts/report-3ds-evaluation.mjs`.
Informe privado y capturas: `/home/dmoir/apiroms-data/reviews/3ds-web-lab/`.
Fuentes: [Azahar Web](https://github.com/Shubin123/azahar_web) y su revision fijada.

La siguiente evaluacion debe usar un cliente con aceleracion grafica real y repetir las pruebas antes de habilitar 3DS.
