import test from 'node:test';
import assert from 'node:assert/strict';
import {parseConsoleSources,planDriveSources,validateDriveSource,rcloneArgs,enabledDriveSources,verifyDriveStat} from '../src/downloads/drive-sources.js';
import {legacyAlias} from '../src/domain.js';
import {importId} from '../src/adapters/nas-import.js';
const owner='00000000-0000-4000-8000-000000000001';
const root={remote:'cloud',rootFolderId:'folder123',path:'Emulation/Roms/nes',recursive:true};
const consoleConfig={key:'nes',enabled:true,libraryId:'lib1',roots:[root]};
const snapshot=[{library:'NES',libraryId:'lib1',fileId:'file1',path:'Mario.nes',extension:'nes',name:'Mario.nes',bytes:3}];
test('literal colons in Drive filenames are safe without rewriting originals',()=>{
 const name='Mario & Luigi: Paper Jam.3ds';
 const source=validateDriveSource({provider:'gdrive',artifactId:owner,consoleKey:'3ds',remote:'cloud',rootFolderId:'folder123',fileId:'file1',path:name,byteSize:3,md5:'a'.repeat(32)});
 assert.ok(rcloneArgs('cat',source,'/private/config').includes('cloud:'+name));
 assert.equal(planDriveSources(consoleConfig,root,[{ID:'file1',Path:name,Size:3,IsDir:false,Hashes:{md5:'a'.repeat(32)}}],snapshot,owner).sources.length,1);
 assert.throws(()=>validateDriveSource({...source,path:'../bad:game.3ds'}));
});
test('console paths are bounded, multiple roots allowed and disabled consoles are excluded',()=>{
 const config=parseConsoleSources({version:1,consoles:[consoleConfig,{...consoleConfig,key:'snes',enabled:false,libraryId:'lib2',roots:[]}]});
 assert.equal(config.consoles[0].roots[0].path,'Emulation/Roms/nes');
 for(const path of ['../roms','/roms','bad:remote'])assert.throws(()=>parseConsoleSources({version:1,consoles:[{...consoleConfig,roots:[{...root,path}]}]}));
 assert.throws(()=>parseConsoleSources({version:1,consoles:[consoleConfig,consoleConfig]}));
 assert.throws(()=>parseConsoleSources({version:1,consoles:[{...consoleConfig,roots:[root,{path:root.path,recursive:false,rootFolderId:root.rootFolderId,remote:root.remote}]}]}));
 assert.throws(()=>parseConsoleSources({version:1,consoles:[{...consoleConfig,enabled:'yes'}]}));
});
test('Drive indexing retains existing IDs, requires known files and does not guess duplicates',()=>{
 const files=[{ID:'file1',Path:'Mario.nes',Size:3,IsDir:false,Hashes:{md5:'a'.repeat(32)}}];
 const p=planDriveSources(consoleConfig,root,files,snapshot,owner);
 assert.equal(p.sources[0].artifactId,importId(owner,'artifacts',legacyAlias('lib1','file1')));
 assert.equal(p.sources[0].path,'Emulation/Roms/nes/Mario.nes');
 assert.equal(planDriveSources(consoleConfig,root,[...files,{...files[0],ID:'file2'}],snapshot,owner).sources.length,0);
 assert.equal(planDriveSources(consoleConfig,root,[{...files[0],Size:4}],snapshot,owner).sources.length,0);
 assert.equal(planDriveSources(consoleConfig,root,[{...files[0],ID:'unmapped'}],snapshot,owner).sources.length,0);
 assert.equal(planDriveSources({...consoleConfig,enabled:false},root,files,snapshot,owner).sources.length,0);
});
test('rclone receives fixed read-only commands and never client-supplied flags',()=>{
 const source=validateDriveSource({provider:'gdrive',artifactId:owner,consoleKey:'nes',remote:'cloud',rootFolderId:'folder123',fileId:'file1',path:'Mario; test.nes',byteSize:3,md5:'a'.repeat(32)});
 const args=rcloneArgs('cat',source,'/private/rclone/rclone.conf');assert.ok(args.includes('cloud:Mario; test.nes'));assert.ok(args.includes('drive.readonly'));assert.equal(args.includes('sync'),false);
 assert.ok(rcloneArgs('stat',source,'/private/config').includes('--stat'));
 assert.ok(rcloneArgs('list',root,'/private/config').includes('--recursive'));
 assert.throws(()=>rcloneArgs('cat',source,'relative-config'));
 verifyDriveStat({ID:'file1',Size:3,IsDir:false,Hashes:{md5:'a'.repeat(32)}},source);
 assert.throws(()=>verifyDriveStat({ID:'other',Size:3,Hashes:{md5:'a'.repeat(32)}},source));
 const settings=parseConsoleSources({version:1,consoles:[{...consoleConfig,roots:[{...root,path:''}]}]});
 assert.equal(enabledDriveSources([source],settings).length,1);
 assert.equal(enabledDriveSources([{...source,path:'nested/Mario.nes'}],parseConsoleSources({version:1,consoles:[{...consoleConfig,roots:[{...root,path:'',recursive:false}]}]})).length,0);
 assert.equal(enabledDriveSources([source],{...settings,consoles:settings.consoles.map(c=>({...c,enabled:false}))}).length,0);
 assert.equal(enabledDriveSources([source],parseConsoleSources({version:1,consoles:[consoleConfig]})).length,0);
 assert.throws(()=>validateDriveSource({...source,remote:':http'}));assert.throws(()=>validateDriveSource({...source,path:'../x'}));assert.throws(()=>validateDriveSource({...source,token:'not-allowed'}));
});
