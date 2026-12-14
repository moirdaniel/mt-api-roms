import test from 'node:test';import assert from 'node:assert/strict';import {deletionPreview} from '../src/catalog/deletion-preview.js';
test('deletion preview scopes a single Drive file and preserves alternative ROMs',()=>{
 const file={id:'one',filename:'Game (USA).chd',byteSize:12};const source={artifactId:'one',provider:'gdrive',fileId:'drive-one',path:'Game.chd',rootFolderId:'folder'};
 const p=deletionPreview(file,[source,{...source,artifactId:'two',fileId:'drive-two'}],[{id:'one',filename:file.filename},{id:'two',filename:'Game (Europe).chd'}]);assert.equal(p.locations.length,1);assert.equal(p.otherVersions.length,1);assert.equal(p.otherVersions[0].id,'two');assert.equal(p.executable,false);assert.equal(p.dryRun,true);assert.equal(p.preserveSaves,true);assert.equal(p.blockedReason,'drive_read_only');assert.equal(p.fingerprint,deletionPreview(file,[source],[{id:'two',filename:'Game (Europe).chd'}]).fingerprint);
 assert.equal(deletionPreview(file,[],[]).blockedReason,'no_drive_source');assert.equal(deletionPreview(file,[source,source],[]).blockedReason,'ambiguous_source');
});
