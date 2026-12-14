# Catálogo visual local

Entrada: http://127.0.0.1:18861/catalog/

Para abrir una sesión sin copiar la clave privada:

```powershell
node scripts/open-catalog.mjs
```

La sesión del navegador dura una hora. El enlace de entrada es de un solo uso y vence a los 30 segundos. No concede permisos de administración. No se publican puertos adicionales.

## Consolas y archivos

La cuadrícula usa `/api/v1/catalog/summary`, con nombre, imagen y recuento por plataforma habilitada. Cada tarjeta abre `/api/v1/catalog?platformId=...` con paginación de 24 archivos, búsqueda literal y filtros de estado. La ficha muestra los metadatos disponibles, sin inventar reseñas, idiomas ni compatibilidad.

Los recuentos indican **archivos catalogados**, no títulos únicos: una región, revisión o formato distinto puede representar otro archivo del mismo juego. Disponible no equivale a descargado ni a probado en un emulador. Esta versión visual no inicia transferencias.

## Imágenes

Hardware: `web/hardware/`, procedente de https://github.com/fabricecaruso/es-theme-carbon, con revisión inmutable, URL y SHA-256 en `web/hardware/sources.json`. El contenido se sirve localmente y no hace peticiones a terceros desde el navegador. Las plataformas sin una imagen identificada usan un icono neutro, no una foto incorrecta. Revisar derechos del arte y marcas antes de una redistribución comercial.

Portadas: asociaciones ya verificadas del inventario, conservadas en `.local/catalog-media`. No se alteran las ROMs ni sus identificadores. No se modifica Aurora, el NAS, los guardados ni la cadena de la PS5.

## Verificación

`node scripts/test-catalog-ui.mjs` comprueba recuentos reales, selección de consola, ficha, búsqueda, autenticación y desbordamiento móvil con Edge/Playwright. Guarda evidencia en `.local/catalog-ui-test.json` y capturas de escritorio y móvil.

Para detener el laboratorio: `docker compose -p apiroms-lab stop`. No utilizar `down -v`: eliminaría los datos del laboratorio.

Validación del 5 de diciembre de 2026: 45 pruebas automatizadas aprobadas; navegador en 1440 px y 390 px sin desbordamiento, con selección, búsqueda y ficha verificadas. Inventario conservado: 42 plataformas, 12.594 archivos y los mismos identificadores. 38 plataformas tienen imagen asociada; las restantes usan un icono neutro. Dependencias de producción: `npm audit --omit=dev` sin vulnerabilidades reportadas.

## Fichas y consolas completas

Revisión posterior del 5 de diciembre: 47 pruebas aprobadas. Ahora hay 44 plataformas, todas con imagen. PS Vita y Virtual Boy se añadieron como plataformas habilitadas sin archivos (contador cero); no existían en la instantánea importada. Se conservaron los 12.594 juegos/archivos y el resumen SHA-256 de sus identificadores: `2492104733e8f29c1344054456556a9859504f3a01a935eddf9eea5672e21c53`.

Se corrigieron las asociaciones de Amstardcpc, Comodore 64 y Atari Linx sin renombrar registros del inventario. Switch 2 usa una fotografía propia de esa consola, de AOMAF2024 en Wikimedia Commons (CC0), con procedencia y hash en el manifiesto de imágenes.

El catálogo dispone de cuadrícula y lista, estados, portada completa sin recorte y ficha con descripción, géneros, región, revisión, desarrollador, distribuidor, fecha, nombre de archivo, tamaño exacto y SHA-256 cuando hay una copia verificada. Solo se presentan valores registrados; no se fabricaron descripciones ni datos editoriales. La instantánea original no contiene descripciones, por lo que seguirán pendientes hasta incorporar metadatos verificados a apiRoms.

Los idiomas explícitos del nombre, por ejemplo `(En,Fr,De,Es)` o `[ESP]`, se muestran como **según nombre**, no como verificados. Un país, un número M5 o palabras del título no bastan para afirmar un idioma. La inferencia es de lectura: no modifica la variante almacenada, las ROMs ni sus identificadores.

Evidencia adicional: `.local/catalog-covers-desktop.png`, `.local/catalog-cover-detail.png`, `.local/game-detail-mobile.png`, `.local/games-list-mobile.png`. No se han activado descargas desde esta interfaz ni conexiones con Aurora.

## Genesis / Mega Drive, Switch y temas

Genesis es el nombre norteamericano de Mega Drive (fuente oficial: https://www.sega.jp/history/hard/megadrive/index.html). La cuadrícula y el selector muestran una entrada **Sega Mega Drive / Genesis**. Consulta conjunta: `GET /api/v1/catalog?platformGroup=sega16`. Los dos registros de plataforma, sus fuentes y todos los archivos conservan su identidad. En la ficha aparecen alternativas de ambas colecciones cuando el título coincide exactamente (sin distinguir mayúsculas); eso no confirma un duplicado binario. Solo se muestra coincidencia SHA-256 cuando ambos valores existen e igualan. No se unen automáticamente regiones, hacks, traducciones o revisiones diferentes.

Para Switch 1 se conserva la agrupación por carpeta mediante un índice derivado de la instantánea de metadatos, sin leer NSP/XCI. `npm run build` y `node scripts/prepare-catalog-layout.mjs` regeneran `.local/catalog-media/layout.json`; se carga al iniciar la API. La ficha permite seleccionar los archivos de la misma carpeta. Un nombre con Update/Patch o V1.0.2 se marca **posible actualización**, DLC como **posible DLC** y el resto **tipo sin confirmar**. No se confirma juego base, title ID, versión, compatibilidad o integridad a partir del nombre; no se descargan ni instalan acompañantes automáticamente. En el inventario actual hay una carpeta Mario Strikers Battle League con dos NSP. Nunca se publican rutas absolutas, IDs de cuenta o credenciales.

El selector **Tema visual** del encabezado ofrece Negro (predeterminado), Retro, Futurista y Blanco. La elección se guarda solo en el navegador mediante `apiroms-theme`; no afecta a otros equipos ni guarda credenciales. El fondo de las consolas deja de ser blanco en los tres temas oscuros. Las imágenes originales no se recolorean ni modifican. La preferencia Blanco es explícita.

`node scripts/verify-catalog-organization.mjs` comprueba la suma de las dos fuentes y los archivos Switch de la instantánea real. Las capturas `.local/theme-black.png`, `theme-retro.png`, `theme-future.png` y `theme-light.png` muestran cada variante.
