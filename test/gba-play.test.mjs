import {test} from 'node:test';import assert from 'node:assert/strict';import {isGba,validateRom,slotKey,validateSave,GBA_CORE_VERSION} from '../web/gba-core.mjs';import '../web/online.js';
test('GBA validates cartridge bounds and separates states from all existing players',()=>{const bytes=new Uint8Array(1024);assert.throws(()=>validateRom(bytes));bytes[0xb2]=0x96;assert.equal(validateRom(bytes),bytes);const sha='a'.repeat(64),saved={format:'apiroms-gba-save',version:1,core:GBA_CORE_VERSION,romSha256:sha,data:bytes};assert.equal(validateSave(saved,sha),saved);for(const name of ['nes','snes','genesis','n64']){assert.throws(()=>validateSave({...saved,format:'apiroms-'+name+'-save'},sha));assert.notEqual(slotKey(sha,1),name+':'+sha+':1');}assert.throws(()=>validateSave(saved,'b'.repeat(64)));assert.equal(isGba({platform:{name:'Game Boy Advance'},format:'gba',byteSize:1024}),true);assert.equal(isGba({platform:{name:'Game Boy Color'},format:'gbc',byteSize:1024}),false);});
test('online capability registry exposes only implemented platforms and bounded formats',()=>{
 const registry=globalThis.apiRomsOnline;
 assert.deepEqual(registry.systems.map(s=>s.key),['nes','snes','genesis','n64','gba','gb','gbc','nds','sms','gg','pce','ngp','ws','wsc','fbneo','mame','psx','atari2600','atari5200','atari7800','atarilynx','atarijaguar','virtualboy','sg1000','supergrafx','zxspectrum','c64','gx4000']);
 for(const name of ['GameCube','Wii','PS2','ZX81','Amstardcpc'])assert.equal(registry.forPlatform(name),null);
 for(const [name,key]of [['Virtual Boy','virtualboy'],['SG-1000','sg1000'],['SuperGrafx','supergrafx'],['ZX Spectrum','zxspectrum'],['Comodore 64','c64'],['GX4000','gx4000']])assert.equal(registry.forPlatform(name).key,key);
 assert.equal(registry.forPlatform('Atari Linx').key,'atarilynx');assert.equal(registry.forPlatform('Atari Jaguar').key,'atarijaguar');
 assert.equal(registry.forFile({platform:{name:'Atari Linx'},filename:'[BIOS] Lynx.lnx',format:'lnx',byteSize:512}),null);
 assert.equal(registry.forPlatform('Sega Mega Drive / Genesis').key,'genesis');assert.equal(registry.forPlatform('SNES').key,'snes');
 assert.equal(registry.forFile({platform:{name:'GBA'},format:'gba',byteSize:1234}).path,'/catalog/play-gba');
 assert.equal(registry.forFile({platform:{name:'GBA'},format:'exe',byteSize:1234}),null);assert.equal(registry.forFile({platform:{name:'GBA'},format:'gba',byteSize:41*1024*1024}),null);
});
