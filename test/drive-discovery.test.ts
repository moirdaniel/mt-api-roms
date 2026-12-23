import test from 'node:test';import assert from 'node:assert/strict';
import {discoverDriveRows} from '../src/adapters/drive-discovery.js';
const owner='00000000-0000-4000-8000-000000000001',root={remote:'cloud',rootFolderId:'folder',path:'roms/nes',recursive:true},consoleConfig={key:'nes',enabled:true,libraryId:'library',roots:[root]};
const file=(ID:string,Path:string,Size=12)=>({ID,Path,Size,IsDir:false,Hashes:{md5:'a'.repeat(32)}});
test('C64 and CPC sources retain identities and do not import playlists or saves',()=>{for(const [key,library,extension]of [['c64','Comodore 64','nib'],['amstradcpc','Amstardcpc','dsk']]){const c={key,enabled:true,libraryId:'drive-'+key,roots:[root]},snapshot=[{library,libraryId:c.libraryId,fileId:'known',path:'Known.'+extension,extension,name:'Known.'+extension,bytes:12}],files=[file('known','Known.'+extension),file('playlist','disks.m3u'),file('save','saves/Game.'+extension)],first=discoverDriveRows(c,root,files,snapshot,[],owner,50);assert.equal(first.records.length,0);assert.equal(first.existing,1);assert.equal(first.sources.length,1);assert.deepEqual(discoverDriveRows(c,root,files,snapshot,first.sources,owner,50).sources.map(s=>s.artifactId),first.sources.map(s=>s.artifactId));}});
test('Lynx and Jaguar discovery preserves known ROMs and ignores saves and BIOS',()=>{for(const [key,library,extension]of [['atarilynx','Atari Linx','lnx'],['atarijaguar','Atari Jaguar','j64']]){const c={key,enabled:true,libraryId:'drive-'+key,roots:[root]},snapshot=[{library,libraryId:c.libraryId,fileId:'known',path:'Known.'+extension,extension,name:'Known.'+extension,bytes:12}],files=[file('known','Known.'+extension),file('save','states/Game.'+extension),file('bios','bios/Game.'+extension),file('state','Game.state')],first=discoverDriveRows(c,root,files,snapshot,[],owner,50);assert.equal(first.records.length,0);assert.equal(first.existing,1);assert.equal(first.sources.length,1);assert.deepEqual(discoverDriveRows(c,root,files,snapshot,first.sources,owner,50).sources.map(s=>s.artifactId),first.sources.map(s=>s.artifactId));}});
test('GBC reconnects existing Drive identities without adding duplicate catalog records',()=>{
 const config={key:'gbc',enabled:true,libraryId:'color-library',roots:[root]},snapshot=[{library:'Gameboy Color',libraryId:config.libraryId,fileId:'known-color',path:'origen-1/Game.gbc',extension:'gbc',name:'Game.gbc',bytes:12}],files=[file('known-color','Game.gbc'),file('save','saves/Game.sav')];
 const result=discoverDriveRows(config,root,files,snapshot,[],owner,50);assert.equal(result.records.length,0);assert.equal(result.existing,1);assert.equal(result.sources.length,1);assert.equal(result.sources[0].consoleKey,'gbc');
 const repeated=discoverDriveRows(config,root,files,snapshot,result.sources,owner,50);assert.equal(repeated.records.length,0);assert.deepEqual(repeated.sources.map(s=>s.artifactId),result.sources.map(s=>s.artifactId));
});
test('reviewed consoles exclude saves and accept only their reviewed formats',()=>{
 const c={key:'gamegear',enabled:true,libraryId:'drive-gamegear',roots:[root]};
 const snapshot=[{library:'Game Gear',libraryId:c.libraryId,fileId:'known',path:'Known.gg',extension:'gg',name:'Known.gg',bytes:12}];
 const result=discoverDriveRows(c,root,[file('one','Game.gg'),file('two','Game.srm'),file('three','config/test.gg'),file('four','nvram/test.gg')],snapshot,[],owner,50);
 assert.equal(result.records.length,1);assert.equal(result.records[0].name,'Game.gg');assert.equal(result.skipped,3);
 const mame={...c,key:'mame',libraryId:'drive-mame'};
 const mameSnapshot=[{...snapshot[0],library:'MAME',libraryId:mame.libraryId}];
 const packages=discoverDriveRows(mame,root,[file('bios','neogeo.zip'),file('bios2','neogeo (3).zip'),file('game','berzerk.zip')],mameSnapshot,[],owner,50);
 assert.equal(packages.review,2);assert.equal(packages.records.length,1);
});
test('Master System and FBNeo preserve known identities and leave BIOS and saves out',()=>{
 for(const [key,library,extension]of [['mastersystem','Mastersystem','sms'],['fbneo','FbNEO','zip']]){
  const c={key,enabled:true,libraryId:'drive-'+key,roots:[root]},snapshot=[{library,libraryId:c.libraryId,fileId:'known',path:'Known.'+extension,extension,name:'Known.'+extension,bytes:12}];
  const files=[file('known','Known.'+extension),file('save','save.srm'),file('bios','bios/data.bin')];
  if(key==='fbneo')files.push(file('neogeo','neogeo.zip'));
  const first=discoverDriveRows(c,root,files,snapshot,[],owner,50);assert.equal(first.records.length,0);assert.equal(first.existing,1);assert.equal(first.sources.length,1);
  const second=discoverDriveRows(c,root,files,snapshot,first.sources,owner,50);assert.deepEqual(second.sources.map(s=>s.artifactId),first.sources.map(s=>s.artifactId));
 }
});
test('Atari Drive discovery keeps console identities and excludes states',()=>{for(const [key,library,extension]of [['atari2600','Atari 2600','a26'],['atari5200','Atari 5200','a52'],['atari7800','Atari 7800','a78']]){const c={key,enabled:true,libraryId:'drive-'+key,roots:[root]},snapshot=[{library,libraryId:c.libraryId,fileId:'known',path:'Known.'+extension,extension,name:'Known.'+extension,bytes:12}],files=[file('known','Known.'+extension),file('save','states/Game.'+extension),file('nvram','Game.srm')],first=discoverDriveRows(c,root,files,snapshot,[],owner,50);assert.equal(first.existing,1);assert.equal(first.records.length,0);assert.equal(first.sources.length,1);assert.deepEqual(discoverDriveRows(c,root,files,snapshot,first.sources,owner,50).sources.map(s=>s.artifactId),first.sources.map(s=>s.artifactId));}});
test('Drive discovery is additive and stable across reruns and overlapping roots',()=>{
 const first=discoverDriveRows(consoleConfig,root,[file('one','Game (USA).nes'),file('one','Game (USA).nes'),file('two','Game (Europe).nes')],[],[],owner,50);
 assert.equal(first.records.length,2);assert.equal(first.sources.length,2);assert.notEqual(first.sources[0].artifactId,first.sources[1].artifactId);
 const second=discoverDriveRows(consoleConfig,root,[file('one','Game (USA).nes'),file('two','Game (Europe).nes')],first.records,first.sources,owner,50);
 assert.equal(second.records.length,0);assert.equal(second.existing,2);assert.deepEqual(second.sources.map(s=>s.artifactId),first.sources.map(s=>s.artifactId));
});
test('changed, ambiguous, unsafe and non-ROM files never overwrite existing entries',()=>{
 const first=discoverDriveRows(consoleConfig,root,[file('one','Game.nes')],[],[],owner,50);
 const result=discoverDriveRows(consoleConfig,root,[file('one','Game.nes',99),file('two','same.nes'),file('three','same.nes'),file('four','../escape.nes'),file('five','save.sav'),file('six','bios/data.bin'),file('seven','new.nes')],first.records,first.sources,owner,0);
 assert.equal(result.records.length,0);assert.ok(result.review>=3);assert.equal(result.deferred,1);assert.equal(result.sources.length,0);
 assert.equal(discoverDriveRows({...consoleConfig,enabled:false},root,[file('x','A.nes')],[],[],owner,50).records.length,0);
});
