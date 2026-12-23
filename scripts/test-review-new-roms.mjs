import test from 'node:test';import assert from 'node:assert/strict';import {reviewPsxDuplicates} from './lib/review-new-roms.mjs';
test('PSX checksum duplicates stay pending, different revisions and missing hashes remain distinct',()=>{
 const records=['a','b','c','d'].map(fileId=>({fileId,name:fileId})),sources=records.map((r,i)=>({fileId:r.fileId,artifactId:r.fileId,consoleKey:'ps1',byteSize:100,md5:i<2?'a'.repeat(32):i===2?'b'.repeat(32):undefined}));
 const before=JSON.stringify(records),result=reviewPsxDuplicates(records,sources,[]);
 assert.deepEqual(result.accepted.map(r=>r.fileId),['a','c','d']);assert.equal(result.pending[0].fileId,'b');assert.equal(JSON.stringify(records),before);
 assert.equal(reviewPsxDuplicates([records[0]],[sources[0]],[sources[0]]).pending.length,1);
});
