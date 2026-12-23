'use strict';
globalThis.apiRomsOnline=(()=>{
 const systems=[
  {key:'nes',name:'NES',pattern:/(?:\bNES\b|Nintendo Entertainment System)/i,formats:['nes','zip'],maxBytes:8*1024*1024,path:'/catalog/play',engine:'JSNES'},
  {key:'snes',name:'Super Nintendo',pattern:/(?:\bSNES\b|Super Nintendo|Super Famicom)/i,formats:['sfc','smc','fig','swc','zip'],maxBytes:16*1024*1024,path:'/catalog/play-snes',engine:'Snes9x'},
  {key:'genesis',name:'Mega Drive / Genesis',pattern:/(?:Genesis|Mega[ -]?Drive)/i,formats:['bin','gen','md','smd','zip'],maxBytes:16*1024*1024,path:'/catalog/play-genesis',engine:'BlastEm'},
  {key:'n64',name:'Nintendo 64',pattern:/(?:\bN64\b|Nintendo[ -]?64)/i,formats:['z64','n64','v64','zip'],maxBytes:80*1024*1024,path:'/catalog/play-n64',engine:'N64Wasm'},
  {key:'gba',name:'Game Boy Advance',pattern:/(?:\bGBA\b|Game[ -]?Boy Advance)/i,formats:['gba','zip'],maxBytes:40*1024*1024,path:'/catalog/play-gba',engine:'mGBA'},
  {key:'gb',name:'Game Boy',pattern:/^(?:Nintendo\s+)?(?:Game\s?Boy|GB)$/i,formats:['gb','sgb','zip'],maxBytes:10*1024*1024,path:'/catalog/play-gb',engine:'mGBA · DMG'},
  {key:'gbc',name:'Game Boy Color',pattern:/^(?:Nintendo\s+)?(?:Game\s?Boy\s+Color|GBC)$/i,formats:['gbc','gb','zip'],maxBytes:10*1024*1024,path:'/catalog/play-gbc',engine:'mGBA · CGB'},
  {key:'nds',name:'Nintendo DS',pattern:/^(?:Nintendo\s+DS|NDS|DS)$/i,formats:['nds','zip'],maxBytes:128*1024*1024,path:'/catalog/play-nds',engine:'melonDS'},
  {key:'sms',name:'Master System',hardware:'mastersystem',pattern:/^(?:Sega\s+)?Master\s*System$/i,formats:['sms','zip'],maxBytes:8*1024*1024,path:'/catalog/play-retro',engine:'SMS Plus'},
  {key:'gg',name:'Game Gear',hardware:'gamegear',pattern:/^(?:Sega\s+)?Game\s*Gear$/i,formats:['gg','zip'],maxBytes:8*1024*1024,path:'/catalog/play-retro',engine:'Genesis Plus GX'},
  {key:'pce',name:'PC Engine / TurboGrafx-16',hardware:'pcengine',pattern:/^(?:PC\s*Engine|TurboGrafx[ -]?16)$/i,formats:['pce','zip'],maxBytes:16*1024*1024,path:'/catalog/play-retro',engine:'Beetle PCE'},
  {key:'ngp',name:'Neo Geo Pocket / Color',hardware:'ngpc',pattern:/^(?:Neo[ -]?Geo\s*Pocket)(?:\s*Color)?$/i,formats:['ngp','ngc','zip'],maxBytes:16*1024*1024,path:'/catalog/play-retro',engine:'Beetle NeoPop'},
  {key:'ws',name:'WonderSwan',hardware:'wonderswan',pattern:/^WonderSwan$/i,formats:['ws','zip'],maxBytes:16*1024*1024,path:'/catalog/play-retro',engine:'Beetle WonderSwan'},
  {key:'wsc',name:'WonderSwan Color',hardware:'wonderswancolor',pattern:/^WonderSwan\s*Color$/i,formats:['wsc','zip'],maxBytes:16*1024*1024,path:'/catalog/play-retro',engine:'Beetle WonderSwan'},
  {key:'fbneo',name:'FBNeo',pattern:/^FbNeo$/i,formats:['zip'],maxBytes:128*1024*1024,path:'/catalog/play-retro',engine:'FinalBurn Neo'},
  {key:'mame',name:'MAME',hardware:'arcade',pattern:/^MAME$/i,formats:['zip'],maxBytes:128*1024*1024,path:'/catalog/play-retro',engine:'MAME 2003-Plus'},
  {key:'psx',name:'PlayStation',pattern:/^(?:PlayStation|PSX|PS1)$/i,formats:['chd','pbp','iso','zip'],maxBytes:256*1024*1024,path:'/catalog/play-retro',engine:'PCSX ReARMed'},
  {key:'atari2600',name:'Atari 2600',pattern:/^Atari\s*2600$/i,formats:['a26','bin','zip'],maxBytes:2*1024*1024,path:'/catalog/play-retro',engine:'Stella 2014'},
  {key:'atari5200',name:'Atari 5200',pattern:/^Atari\s*5200$/i,formats:['a52','bin','zip'],maxBytes:2*1024*1024,path:'/catalog/play-retro',engine:'a5200'},
  {key:'atari7800',name:'Atari 7800',pattern:/^Atari\s*7800$/i,formats:['a78','bin','zip'],maxBytes:4*1024*1024,path:'/catalog/play-retro',engine:'ProSystem'},
  {key:'atarilynx',name:'Atari Lynx',pattern:/^(?:Atari\s*)?L[yi]nx$/i,formats:['lnx','zip'],maxBytes:4*1024*1024,path:'/catalog/play-retro',engine:'Handy'},
  {key:'atarijaguar',name:'Atari Jaguar',pattern:/^(?:Atari\s*)?Jaguar$/i,formats:['j64','jag','rom','abs','cof','bin','prg','zip'],maxBytes:8*1024*1024,path:'/catalog/play-retro',engine:'Virtual Jaguar · EEPROM'},
  {key:'virtualboy',name:'Virtual Boy',pattern:/^(?:Nintendo\s+)?Virtual\s*Boy$/i,formats:['vb','zip'],maxBytes:8*1024*1024,path:'/catalog/play-retro',engine:'Beetle VB'},
  {key:'sg1000',name:'SG-1000',pattern:/^(?:Sega\s+)?SG[ -]?1000$/i,formats:['sg','zip'],maxBytes:2*1024*1024,path:'/catalog/play-retro',engine:'Genesis Plus GX'},
  {key:'supergrafx',name:'SuperGrafx',pattern:/^(?:NEC\s+)?Super\s*Grafx$/i,formats:['pce','sgx','zip'],maxBytes:4*1024*1024,path:'/catalog/play-retro',engine:'Beetle PCE'},
  {key:'zxspectrum',name:'ZX Spectrum',pattern:/^(?:Sinclair\s+)?ZX\s*Spectrum$/i,formats:['z80','tap','tzx','rzx','scl','trd','zip'],maxBytes:4*1024*1024,path:'/catalog/play-retro',engine:'Fuse'},
  {key:'c64',name:'Commodore 64',pattern:/^(?:(?:Commodore|Comodore)\s*64|C64)$/i,formats:['d64','d71','d81','g64','nib','nbz','t64','prg','p00','crt','tap','zip'],maxBytes:16*1024*1024,path:'/catalog/play-retro',engine:'VICE x64sc'},
  {key:'gx4000',name:'GX4000',pattern:/^(?:Amstrad\s+)?GX[ -]?4000$/i,formats:['cpr','zip'],maxBytes:2*1024*1024,path:'/catalog/play-retro',engine:'Caprice32 · Plus'}
 ].map(s=>Object.freeze({...s,formats:Object.freeze(s.formats)}));
 const forPlatform=name=>systems.find(s=>s.pattern.test(name??''))??null;
 const forFile=file=>{if(/(?:^|[\/\s\[])BIOS(?:[\]\s._-]|$)/i.test(file.filename??''))return null;const system=forPlatform(file.platform?.name);return system&&system.formats.includes(file.format)&&file.byteSize>0&&file.byteSize<=system.maxBytes?system:null;};
 return Object.freeze({systems:Object.freeze(systems),forPlatform,forFile});
})();
