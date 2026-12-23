import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {inspectDriveListing,sourceInsideRoot,readRomLinks,saveRomLink,saveRomLinkBatch,validateRomLinks} from '../src/catalog/rom-links.js';
import {discoverDriveRows} from '../src/adapters/drive-discovery.js';import {legacyAlias} from '../src/domain.js';import {importId} from '../src/adapters/nas-import.js';
const owner='00000000-0000-4000-8000-000000000001',root={remote:'cloud',rootFolderId:'folder',path:'roms/nes',recursive:true},id=importId(owner,'artifacts',legacyAlias('library','old'));
const source={provider:'gdrive' as const,artifactId:id,consoleKey:'nes',...{remote:root.remote,rootFolderId:root.rootFolderId},fileId:'old',path:'roms/nes/Game.nes',byteSize:12,md5:'a'.repeat(32)};
const file=(ID:string,md5='a'.repeat(32),Path='Game.nes',Size=12)=>({ID,Path,Size,IsDir:false,Hashes:{md5}});
test('absence needs a complete valid matching-root listing; changed content stays unknown',()=>{
 assert.equal(inspectDriveListing(source,root,[],'nes').state,'missing');
 assert.equal(inspectDriveListing(source,{...root,path:'other'},[],'nes').state,'unknown');
 assert.equal(inspectDriveListing(source,root,[file('old','b'.repeat(32))],'nes').state,'unknown');
 assert.throws(()=>inspectDriveListing(source,root,[{}],'nes'));
 assert.equal(sourceInsideRoot(source,{...root,path:'roms/ne'}),false);
});
test('candidates require same root, format, size and checksum; identifiers stay unchanged',()=>{
 const result=inspectDriveListing(source,root,[file('new'),file('wrong','b'.repeat(32)),file('wrongSize',source.md5,'Game.nes',13),file('otherConsole',source.md5,'Game.sfc')],'nes');
 assert.equal(result.candidates.length,1);assert.equal(result.candidates[0].artifactId,id);assert.equal(result.candidates[0].fileId,'new');
 assert.equal(inspectDriveListing(source,root,[file('old',source.md5,'renamed.nes')],'nes').source?.artifactId,id);
});
test('observations persist without deleting catalog data and stale scans cannot overwrite manual relinks',async()=>{
 const folder=await mkdtemp(join(tmpdir(),'apiroms-links-'));try{assert.equal((await readRomLinks(folder)).revision,0);const item={state:'missing' as const,checkedAt:new Date().toISOString(),reason:'complete_scan',source};await saveRomLink(folder,id,item);assert.equal(await saveRomLinkBatch(folder,{[id]:item},0),null);await saveRomLink(folder,id,{...item,state:'available',source:{...source,fileId:'new'}});const d=await readRomLinks(folder);assert.equal(d.items[id].source?.artifactId,id);assert.equal(d.items[id].history?.[0].state,'missing');assert.throws(()=>validateRomLinks({...d,items:{[id]:{...item,source:{...source,artifactId:owner}}}}));}finally{await rm(folder,{recursive:true,force:true});}
});
test('a confirmed rebound file does not import a duplicate artifact on discovery',()=>{
 const snapshot=[{library:'NES',libraryId:'library',fileId:'old',path:source.path,extension:'nes',name:'Game.nes',bytes:12}],config={key:'nes',enabled:true,libraryId:'library',roots:[root]},linked={...source,fileId:'new'};
 const result=discoverDriveRows(config,root,[file('new')],snapshot,[linked],owner);assert.equal(result.records.length,0);assert.equal(result.sources[0].artifactId,id);assert.equal(result.existing,1);
});
