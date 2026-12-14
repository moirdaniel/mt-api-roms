import test from 'node:test';import assert from 'node:assert/strict';
import {discoverDriveRows} from '../src/adapters/drive-discovery.js';
const owner='00000000-0000-4000-8000-000000000001',root={remote:'cloud',rootFolderId:'folder',path:'roms/nes',recursive:true},consoleConfig={key:'nes',enabled:true,libraryId:'library',roots:[root]};
const file=(ID:string,Path:string,Size=12)=>({ID,Path,Size,IsDir:false,Hashes:{md5:'a'.repeat(32)}});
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
