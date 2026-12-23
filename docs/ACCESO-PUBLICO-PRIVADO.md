# apiRoms con dominio privado

URL: https://api-roms.moir.cl/catalog/

Cloudflare Access requiere inicio de sesion Google y permite exclusivamente
moirdaniel@gmail.com y daniel@moir.cl. No existen politicas Bypass ni tokens
de servicio para esta aplicacion. Despues se conserva el login propio de
apiRoms con su clave actual. No se incluyen claves en URLs ni en este documento.

## Arquitectura

Internet HTTPS -> Access -> tunel dedicado -> gateway -> API existente.
El tunel valida JWT de Access con el audience de esta aplicacion antes de
pasar trafico. El gateway comprueba adicionalmente el correo exacto autorizado.
El correo por si solo no es una prueba criptografica: se confia en la validacion
JWT obligatoria del conector y en que el gateway no publica puertos.

El nuevo proyecto Docker `apiroms-public` contiene solo gateway y tunnel.
El conector comparte con el gateway una red nueva; solo el gateway se une a
la red privada existente de apiRoms. No hay puertos de host nuevos, ni cambios
de router/firewall. MongoDB, Samba y rclone no tienen rutas en el gateway.
La API y sus tareas no se recrearon para esta publicacion. Las rutas VPN
anteriores y Aurora siguen sin cambios.

Solo se enrutan `/catalog`, `/catalog/…` y `/api/v1/…`. Cada endpoint conserva
su autenticacion y permisos propios. El gateway no sustituye una clave de API.
Las rutas administrativas siguen requiriendo la clave de administrador.
Rutas como `/catalog-media/manifest.json`, `/private/rclone/rclone.conf`,
`/docs` y `/health/ready` no se publican.

El gateway traduce exclusivamente el Origin publico autorizado al Origin
privado que ya esperaba la API; rechaza escrituras desde otros origenes.
Las cookies de apiRoms se publican con Secure, HttpOnly y SameSite=Strict.
No transmite cookies ni JWT de Access a la API. Agrega Referrer-Policy
no-referrer, CORP same-origin, HSTS y nosniff; las imagenes conservan cache
privada y ETag. La URL opaca de una imagen sigue visible en el navegador,
pero no revela el origen Drive ni un archivo del servidor. Los enlaces de
atribucion de Wikipedia/GameTDB no son enlaces a ROMs ni credenciales.

## Archivos y operacion

- Codigo: deploy/public-gateway.mjs y scripts/setup-public-gateway.mjs.
- Publicacion Cloudflare: scripts/publish-cloudflare.ps1; lee el token de
  Doppler sin imprimirlo ni persistirlo en el repositorio.
- Estado privado Acer: /home/dmoir/apiroms-data/public-access/resources.json.
- Compose Acer: /home/dmoir/apiroms-data/public-access/compose.json.
- Token limitado del conector: public-access/tunnel-token, modo 0600.

```sh
docker compose -p apiroms-public -f /home/dmoir/apiroms-data/public-access/compose.json ps
docker compose -p apiroms-public -f /home/dmoir/apiroms-data/public-access/compose.json up -d
docker compose -p apiroms-public -f /home/dmoir/apiroms-data/public-access/compose.json stop
```

Reversion: retirar primero SOLO el CNAME api-roms.moir.cl y detener este
proyecto. Mantener las demas aplicaciones, DNS, tuneles y servicios intactos.
La aplicacion Access y el tunel dedicado pueden retirarse despues usando los
IDs registrados; no retirar proteccion mientras el DNS siga publicado.

## Verificacion

- HTTPS sin sesion: 302 hacia el login de dmoir.cloudflareaccess.com.
- Politica remota: allow solo dos correos, sin bypass, JWT requerido en tunel.
- Pruebas internas simulando trafico ya autenticado por el conector: panel,
  login y WebP 200; cookie Secure; identidad ausente/ajena y CSRF 403;
  ruta de manifiesto privado 404.
- Ficha real comprobada sin referencias Drive, rutas /home, configuracion
  rclone ni identificadores de carpetas del proveedor.
- El acceso completo mediante Google requiere confirmacion del usuario en
  su navegador; la prueba interna no sustituye ese inicio de sesion real.
