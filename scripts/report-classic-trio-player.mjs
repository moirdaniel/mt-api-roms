import {readFile,writeFile} from 'node:fs/promises';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='/home/dmoir/apiroms-data',proofs=[];
const profiles=[
 ['virtualboy','Virtual Boy','Beetle VB','VB / ZIP','8 MiB'],
 ['sg1000','SG-1000','Genesis Plus GX','SG / ZIP','2 MiB'],
 ['supergrafx','SuperGrafx','Beetle PCE','PCE / SGX / ZIP','4 MiB']
];
for(const [key,name,engine,formats,limit]of profiles){
 const proof=JSON.parse(await readFile(root+'/reviews/retro-player/'+key+'/result.json','utf8'));
 if(!['nonblank','moving','sustainedVideo','keyboardReachedCore','virtualPadReachedCore','saveLoad','imported','otherSavesPreserved','otherRetroSavesPreserved','reloadedSavePlayed','nativeSaveDatabaseIsolated'].every(f=>proof[f])||proof.errors.length||proof.mobileOverflow||proof.saveMode!=='quick-state')throw Error('Incomplete proof: '+key);
 if(key==='virtualboy'&&(!proof.rightStickReachedCore||!proof.rightKeyboardReachedCore||proof.virtualBoyRightStickBinding!=='RIGHT_STICK_X:+1'))throw Error('Virtual Boy second directional control not verified');
 proofs.push({name,engine,formats,limit,...proof});
}
const rows=[
 '# Jugar: Virtual Boy, SG-1000 y SuperGrafx','',
 `Validacion del Acer: ${new Date().toISOString()}`,'',
 '## Sistemas habilitados','',
 '| Consola | Nucleo | ROM real probada | Formatos | Limite |',
 '| --- | --- | --- | --- | --- |',
 ...proofs.map(p=>`| ${p.name} | ${p.engine} | ${p.filename} | ${p.formats} | ${p.limit} |`),'',
 'Las tres pruebas verifican imagen no vacia/en movimiento, teclado, mando virtual, guardar/cargar, exportacion/importacion JSON, recuperacion tras recargar y vista de 390 px sin desbordamiento horizontal.',
 'No prueban compatibilidad universal ni sustituyen confirmar mando fisico, audio y rendimiento en el dispositivo del usuario.','',
 '## Controles y partidas','',
 '- Teclado: flechas, Z/X, Enter y Shift. El icono del mando abre el remapeo nativo.',
 '- Virtual Boy: segunda cruceta en el stick derecho; I/J/K/L en teclado para arriba/izquierda/abajo/derecha. El perfil asigna las entradas 16-19 de EmulatorJS 4.2.3, segun su menu nativo; no modifica los otros perfiles.',
 '- Se verificaron las entradas del stick derecho virtual y del segundo control de teclado llegando al nucleo. Virtual Boy mantiene su presentacion roja por defecto.',
 '- SG-1000: dos botones y cruceta. Start puede representar Pause segun el juego; para comenzar puede hacer falta el boton de accion.',
 '- Tres ranuras y autoguardado. Claves retro:virtualboy:SHA:ranura, retro:sg1000:SHA:ranura y retro:supergrafx:SHA:ranura.',
 '- Aunque compartan motores con Game Gear o PC Engine, cada consola y SHA-256 conserva bases IDBFS y claves distintas. Se comprobaron centinelas de todas las otras familias.',
 '- Guardados locales a este navegador y origen. Exportar antes de borrar sus datos; no hay sincronizacion entre dispositivos.','',
 '## Fuentes y limites','',
 'Se reutilizaron sin cambios las fuentes Drive en solo lectura existentes: 25 archivos Virtual Boy, 65 SG-1000 y 5 SuperGrafx. No se reimportaron fichas ni se cambiaron identificadores. Las pruebas preparan solo copias verificadas de tres juegos en la cache privada del Acer.',
 'No se agregaron BIOS externas. La interfaz esta en espanol; el idioma del juego depende de la ROM y no se aplicaron traducciones.',
 'SuperGrafx sigue separado de PC Engine: esto no habilita PC Engine CD. SG-1000 no habilita SC-3000 ni Sega 32X.','',
 '## Version y operacion','',
 'Se mantiene EmulatorJS 4.2.3 y el SHA-256 del paquete oficial. Se agregan solo los dos paquetes beetle_vb (normal/legacy); los otros motores ya estaban disponibles. No hay CDN de ejecucion.',
 'Aurora, cadena PS5, partidas existentes, configuracion Drive, Samba y montajes permanecen sin cambios. Se conservan las politicas de los reproductores anteriores.',
 'Informes e imagenes: /home/dmoir/apiroms-data/reviews/retro-player/virtualboy/, sg1000/, supergrafx/ y vb-sg1000-supergrafx-batch.json.','',
 '```sh','cd /home/dmoir/apiroms-server',
 'node scripts/inspect-retro-catalog.mjs virtualboy sg1000 supergrafx',
 'APIROMS_TEST_DEPLOYED=1 node scripts/smoke-retro-batch.mjs virtualboy sg1000 supergrafx',
 'node scripts/smoke-retro-online.mjs',
 'node scripts/report-classic-trio-player.mjs',
 'node scripts/report-online-systems.mjs','```','',
 'Fuentes: [Virtual Boy](https://docs.libretro.com/library/beetle_vb/), [Genesis Plus GX](https://docs.libretro.com/library/genesis_plus_gx/) y [Beetle PCE](https://docs.libretro.com/library/mednafen_pce/).',
 'Para distribucion futura revisar las licencias de cada motor: Genesis Plus GX declara restricciones no comerciales. Esta integracion privada no concede derechos sobre ROMs o BIOS.',
 'Listado: [ONLINE-ESTADO.md](ONLINE-ESTADO.md).',''
];
await writeFile('docs/JUGAR-VIRTUALBOY-SG1000-SUPERGRAFX.md',rows.join('\n'));
console.log(JSON.stringify({passed:proofs.length,document:'docs/JUGAR-VIRTUALBOY-SG1000-SUPERGRAFX.md'}));
