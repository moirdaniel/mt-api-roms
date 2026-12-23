const MiB=1024*1024;
export const RETRO_SYSTEMS=Object.freeze([
 {key:'zxspectrum',name:'ZX Spectrum',pattern:/^(?:Sinclair\s+)?ZX\s*Spectrum$/i,core:'fuse',formats:['z80','tap','tzx','rzx','scl','trd','zip'],maxBytes:4*MiB,computer:true},
 {key:'zx81',name:'ZX81',pattern:/^(?:Sinclair\s+)?ZX[ -]?81$/i,core:'81',formats:['p','tzx','t81','zip'],maxBytes:MiB,computer:true,enabled:false},
 {key:'c64',name:'Commodore 64',pattern:/^(?:(?:Commodore|Comodore)\s*64|C64)$/i,core:'vice_x64sc',formats:['d64','d71','d81','g64','nib','nbz','t64','prg','p00','crt','tap','zip'],maxBytes:16*MiB,computer:true},
 {key:'amstradcpc',name:'Amstrad CPC',pattern:/^(?:Amstrad|Amstard)\s*CPC$/i,core:'cap32',formats:['dsk','sna','tap','cdt','voc','zip'],maxBytes:16*MiB,computer:true,enabled:false,startupOptions:Object.freeze({cap32_autorun:'enabled',cap32_model:'6128',cap32_ram:'128'})},
 {key:'gx4000',name:'GX4000',pattern:/^(?:Amstrad\s+)?GX[ -]?4000$/i,core:'cap32',formats:['cpr','zip'],maxBytes:2*MiB,startupOptions:Object.freeze({cap32_model:'6128+ (experimental)',cap32_ram:'128'})},
 {key:'virtualboy',name:'Virtual Boy',pattern:/^(?:Nintendo\s+)?Virtual\s*Boy$/i,core:'beetle_vb',formats:['vb','zip'],maxBytes:8*MiB},
 {key:'sg1000',name:'SG-1000',pattern:/^(?:Sega\s+)?SG[ -]?1000$/i,core:'genesis_plus_gx',formats:['sg','zip'],maxBytes:2*MiB},
 {key:'supergrafx',name:'SuperGrafx',pattern:/^(?:NEC\s+)?Super\s*Grafx$/i,core:'mednafen_pce',formats:['pce','sgx','zip'],maxBytes:4*MiB},
 {key:'atarilynx',name:'Atari Lynx',pattern:/^(?:Atari\s*)?L[yi]nx$/i,core:'handy',formats:['lnx','zip'],maxBytes:4*MiB},
 {key:'atarijaguar',name:'Atari Jaguar',pattern:/^(?:Atari\s*)?Jaguar$/i,core:'virtualjaguar',formats:['j64','jag','rom','abs','cof','bin','prg','zip'],maxBytes:8*MiB,states:false,nativeSaves:true},
 {key:'atari2600',name:'Atari 2600',pattern:/^Atari\s*2600$/i,core:'stella2014',formats:['a26','bin','zip'],maxBytes:2*MiB},
 {key:'atari5200',name:'Atari 5200',pattern:/^Atari\s*5200$/i,core:'a5200',formats:['a52','bin','zip'],maxBytes:2*MiB},
 {key:'atari7800',name:'Atari 7800',pattern:/^Atari\s*7800$/i,core:'prosystem',formats:['a78','bin','zip'],maxBytes:4*MiB},
 {key:'sms',name:'Master System',pattern:/^(?:Sega\s+)?Master\s*System$/i,core:'smsplus',formats:['sms','zip'],maxBytes:8*MiB},
 {key:'gg',name:'Game Gear',pattern:/^(?:Sega\s+)?Game\s*Gear$/i,core:'genesis_plus_gx',formats:['gg','zip'],maxBytes:8*MiB},
 {key:'pce',name:'PC Engine / TurboGrafx-16',pattern:/^(?:PC\s*Engine|TurboGrafx[ -]?16)$/i,core:'mednafen_pce',formats:['pce','zip'],maxBytes:16*MiB},
 {key:'ngp',name:'Neo Geo Pocket / Color',pattern:/^(?:Neo[ -]?Geo\s*Pocket)(?:\s*Color)?$/i,core:'mednafen_ngp',formats:['ngp','ngc','zip'],maxBytes:16*MiB},
 {key:'ws',name:'WonderSwan / Color',pattern:/^WonderSwan(?:\s*Color)?$/i,core:'mednafen_wswan',formats:['ws','wsc','zip'],maxBytes:16*MiB},
 {key:'fbneo',name:'FBNeo',pattern:/^FbNeo$/i,core:'fbneo',formats:['zip'],maxBytes:128*MiB,archive:true},
 {key:'mame',name:'MAME',pattern:/^MAME$/i,core:'mame2003_plus',formats:['zip'],maxBytes:128*MiB,archive:true},
 {key:'psx',name:'PlayStation',pattern:/^(?:PlayStation|PSX|PS1)$/i,core:'pcsx_rearmed',formats:['chd','pbp','iso','zip'],maxBytes:256*MiB,disc:true}
].map(s=>Object.freeze({...s,formats:Object.freeze(s.formats)})));
export function retroForFile(file){if(/(?:^|[\/\s\[])BIOS(?:[\]\s._-]|$)/i.test(file.filename??''))return null;return RETRO_SYSTEMS.find(s=>s.enabled!==false&&s.pattern.test(file.platform?.name??'')&&s.formats.includes(file.format)&&file.byteSize>0&&file.byteSize<=s.maxBytes)??null;}
export function retroSlotKey(system,sha,slot){if(!RETRO_SYSTEMS.some(s=>s.key===system)||!/^[a-f0-9]{64}$/.test(sha)||!['1','2','3','auto'].includes(String(slot)))throw Error('Guardado no valido');return 'retro:'+system+':'+sha+':'+slot;}
export function validateRetroSave(value,system,sha){const native=RETRO_SYSTEMS.find(s=>s.key===system)?.nativeSaves===true;if(value?.format!==(native?'apiroms-retro-native-save':'apiroms-retro-save')||value.version!==1||value.engine!=='emulatorjs-4.2.3'||value.system!==system||value.romSha256!==sha||!(value.data instanceof Uint8Array)||!value.data.length||value.data.length>(native?MiB:64*MiB))throw Error('Partida incompatible con esta consola o ROM');return value;}
