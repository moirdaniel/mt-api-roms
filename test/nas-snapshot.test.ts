import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {planNasSnapshot} from '../src/adapters/nas-snapshot.js';
const sample={library:'Game Boy Advance',libraryId:'library',fileId:'file',path:'origen-1/Test.gba',extension:'gba',name:'Test.gba',bytes:'1024'};
test('NAS import dry run preserves the existing native identifier and never invents language',()=>{
  const plan=planNasSnapshot([sample]);assert.equal(plan.databaseWrites,0);assert.equal(plan.romsRead,0);assert.equal(plan.mode,'dry-run');
  assert.equal(plan.candidates[0].legacyId,createHash('sha256').update('library/file').digest('hex'));
  assert.equal(plan.candidates[0].languageEvidence,'unknown');assert.equal(plan.candidates[0].reviewRequired,true);
});
test('identical names in different files remain separate; duplicate source records collapse',()=>{
  const plan=planNasSnapshot([sample,sample,{...sample,fileId:'file2'}]);assert.equal(plan.candidates.length,2);assert.equal(plan.duplicates,1);
  assert.throws(()=>planNasSnapshot([sample,{...sample,bytes:'2048'}]));
});
test('BIOS, saves and images are not published as ROM games',()=>{
  const plan=planNasSnapshot([{...sample,library:'BIOS'},{...sample,extension:'sav'},{...sample,extension:'png'}]);assert.equal(plan.candidates.length,0);assert.equal(plan.skipped,3);
});
test('malformed records and unsafe byte values are rejected before a plan is written',()=>{
  for(const records of [null,[null],[{...sample,bytes:'9999999999999999'}],[{...sample,fileId:'../key'}],[{...sample,name:'bad\nname'}]])assert.throws(()=>planNasSnapshot(records));
});
