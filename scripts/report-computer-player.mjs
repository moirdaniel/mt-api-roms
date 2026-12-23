import {readFile,writeFile} from 'node:fs/promises';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='/home/dmoir/apiroms-data',proofs=[];
for(const key of ['zxspectrum','c64','gx4000']){
 const p=JSON.parse(await readFile(root+'/reviews/retro-player/'+key+'/result.json','utf8'));
 if(p.diagnostic)throw Error('Diagnostic mode cannot approve publication: '+key);
 if(!['nonblank','moving','coreContentMatchesRom','sustainedVideo','keyboardReachedCore','virtualPadReachedCore','saveLoad','imported','otherSavesPreserved','otherRetroSavesPreserved','reloadedSavePlayed','nativeSaveDatabaseIsolated'].every(f=>p[f])||p.errors.length||p.mobileOverflow||p.saveMode!=='quick-state')throw Error('Incomplete proof: '+key);
 if(key==='gx4000'&&p.machineModel!=='6128+ (experimental)')throw Error('GX4000 Plus model not verified');
 if(key==='c64'&&!p.legacyContentPathAvailable)throw Error('Legacy content path missing');
 if(key==='amstradcpc'&&p.autorun!=='enabled')throw Error('CPC autorun not verified');
 if(key!=='gx4000'&&(!p.nativeKeyboardEnabled||!p.nativeKeyboardDisabled))throw Error('Keyboard mode not verified: '+key);
 proofs.push(p);
}
// Retain early boot-only reports, but prevent them being mistaken for a passing game test.
for(const [key,reason]of [['zx81','P original verificado; 3D Monster Maze muestra introduccion pero no supera controles en modo normal'],['amstradcpc','DSK original; Caprice32 WASM aborta con RuntimeError: unreachable; CrocoDS no supera prueba aislada']]){
 const path=root+'/reviews/retro-player/'+key+'/result.json';let previous;
 try{previous=JSON.parse(await readFile(path,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(previous&&!previous.blocked)await writeFile(path+'.before-review-'+Date.now(),JSON.stringify(previous,null,2),{mode:0o600,flag:'wx'});
 await writeFile(path,JSON.stringify({system:key,blocked:true,reviewedAt:new Date().toISOString(),engine:'emulatorjs-4.2.3',nonblank:false,moving:false,errors:[reason],originalRomsChanged:false,physicalControllerTested:false},null,2),{mode:0o600});
}
const rows=[
 '# Jugar: ordenadores clasicos y GX4000','',`Validacion del Acer: ${new Date().toISOString()}`,'',
 'Revision adicional de ZX81 y CPC: [diagnostico](DIAGNOSTICO-ZX81-CPC.md). Continuan pendientes.','',
 '## Habilitados','',
 '| Sistema | Nucleo | Archivo probado |',
 '| --- | --- | --- |',
 ...proofs.map(p=>`| ${p.system} | ${{zxspectrum:'Fuse',c64:'VICE x64sc',amstradcpc:'Caprice32',gx4000:'Caprice32 Plus'}[p.system]} | ${p.filename} |`),'',
 'Pruebas: contenido entregado al nucleo con la extension original y SHA-256 identico a la copia verificada, imagen no vacia/en movimiento, teclado y mando virtual, guardar/cargar, exportar/importar, recuperacion al recargar, aislamiento de otras familias y viewport de 390 px sin desbordamiento horizontal.',
 'Se comprueba el modo Teclado directo con llamadas de activacion/desactivacion al motor. No sustituye probar todos los comandos o teclas de cada programa. Mando fisico, audio y rendimiento real siguen pendientes de confirmacion del usuario.','',
 '## Teclado y controles','',
 '- Teclado directo: casilla con icono para escribir en el ordenador emulado. Al desactivarla vuelven las asignaciones de flechas/Z/X del joystick. El mando sigue independiente de ese modo.',
 '- Los juegos de ordenador pueden pedir teclas numericas, espacio, Enter o elegir el tipo de joystick desde su propio menu. No se garantiza una asignacion unica para todos.',
 '- GX4000 usa el modelo 6128+ y 128 KiB solo en su propio perfil. Los ajustes experimentales de CPC no se aplican a los otros reproductores.',
 '- Los estados usan retro:SISTEMA:SHA256:ranura y tres ranuras mas autoguardado. Las bases IDBFS son independientes por sistema y ROM, tambien entre CPC y GX4000.',
 '- Partidas locales a este navegador/origen; exportar antes de borrar los datos del sitio.','',
 '## Formatos y fuentes','',
 '- ZX Spectrum: Z80, TAP, TZX, RZX, SCL, TRD, ZIP; hasta 4 MiB. Las cintas pueden tardar mas que los snapshots.',
 '- C64: D64, D71, D81, G64, NIB, NBZ, T64, PRG, P00, CRT, TAP, ZIP; hasta 16 MiB. M3U queda fuera hasta resolver sus discos asociados.',
 '- CPC: perfil experimental DSK/SNA/TAP/CDT/VOC/ZIP, deshabilitado hasta corregir el arranque. Las fuentes de descarga y las fichas se mantienen disponibles.',
 '- GX4000: CPR o ZIP; hasta 2 MiB.',
 '- Se vincularon 925 NIB de C64 y 355 DSK de CPC contra identidades, tamanos y MD5 del inventario existente, con lectura de Drive solamente. No hubo reimportacion de fichas ni cambios de identificadores.',
 '- Respaldos y plan privados: /home/dmoir/apiroms-data/reviews/computer-sources/. Los otros recursos y las fuentes existentes se conservaron.',
 '- Se mantienen los nombres historicos Comodore 64 y Amstardcpc como alias; el panel Online usa nombres corregidos sin renombrar archivos.','',
 '## Pendientes, no habilitados','',
 'ZX81: Frogger.p permanecio en BASIC 0/0. En la revision posterior, 3D Monster Maze.p si muestra su introduccion usando el P original con extension y SHA-256 correctos, pero no supera la prueba de controles en modo normal. Una prueba de diagnostico dio un falso positivo por cambios de presentacion y fue rechazada mediante revision visual.',
 'Se probaron carga rapida y dispositivos de teclado/joystick en un navegador aislado. No se declara que las ROMs esten danadas ni que ZX81 sea inviable en navegador. Hace falta una compilacion corregida y validar controles dentro del juego; ver DIAGNOSTICO-ZX81-CPC.md.',
 'CPC con Caprice32: al entregar discos DSK reales (Emilio Butragueno y Renegade 3) el WASM aborta con RuntimeError: unreachable. La pantalla BASIC inicial no se acepta como prueba de que el juego funciona. Evaluar otro nucleo o corregir esa compilacion en un entorno separado, sin sustituir el formato de guardados existente.',
 'Ambos perfiles quedan deshabilitados en retroForFile y fuera de Online. Se conservan su catalogo, archivos, fuentes y cualquier guardado anterior. No se modificaron las ROMs para forzar el arranque. Los informes preliminares de arranque se archivan y result.json queda marcado blocked para no confundir BASIC con un juego validado.','',
 '## Operacion','',
 'Se mantiene EmulatorJS 4.2.3 y su archivo oficial verificado; nuevos paquetes fuse, 81, vice_x64sc y cap32, normales y legacy, servidos localmente. Sin CDN ni cambios en las politicas de los reproductores anteriores.',
 'Se corrige la autodeteccion de discos: los ordenadores y GX4000 no generan un CUE de CD para archivos P/Z80/DSK/CPR. Se conserva la extension del contenido virtual y el identificador aislado de los guardados. C64 mantiene ademas su antigua ruta de contenido en memoria para ayudar a recuperar estados previos.',
 'Aurora, cadena PS5, partidas, Samba y ROMs originales no se tocaron. Solo se prepararon copias privadas verificadas para las pruebas.',
 'Las pruebas de arranque no certifican compatibilidad universal ni una partida completa; algunos programas requieren terminar su carga de disco o usar su menu original.','',
 '```sh','cd /home/dmoir/apiroms-server',
 'node scripts/inspect-retro-samples.mjs zxspectrum c64 gx4000',
 'APIROMS_TEST_DEPLOYED=1 node scripts/smoke-retro-batch.mjs zxspectrum c64 gx4000',
 'node scripts/smoke-retro-online.mjs','node scripts/report-computer-player.mjs','node scripts/report-online-systems.mjs','```','',
 'Informes y capturas: /home/dmoir/apiroms-data/reviews/retro-player/ y computers-batch.json.',
 'Fuentes: [Fuse](https://docs.libretro.com/library/fuse/), [EightyOne](https://github.com/EmulatorJS/81-libretro), [VICE](https://emulatorjs.org/docs/systems/commodore-64/) y [Caprice32](https://docs.libretro.com/library/caprice32/).',''
];
await writeFile('docs/JUGAR-ORDENADORES-GX4000.md',rows.join('\n'));
console.log(JSON.stringify({passed:proofs.length,pending:['ZX81','Amstrad CPC'],document:'docs/JUGAR-ORDENADORES-GX4000.md'}));
