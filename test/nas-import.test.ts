import test from 'node:test';
import assert from 'node:assert/strict';
import {importPlan,importId,applyImport} from '../src/adapters/nas-import.js';
const owner='00000000-0000-4000-8000-000000000001';
const row={library:'NES',libraryId:'lib1',fileId:'one',path:'a.nes',extension:'nes',name:'a.nes',bytes:12};
test('stable import IDs and legacy aliases; identical names do not merge',()=>{
 const plan=importPlan([row,{...row,fileId:'two'}],owner);
 assert.equal(plan.docs.get('games')!.size,2);assert.equal(plan.similarNames.length,1);
 assert.equal(plan.docs.get('variants')!.values().next().value!.kind,'unknown');
 assert.equal(importId(owner,'games','a'),importId(owner,'games','a'));
 assert.notEqual(importId(owner,'games','a'),importId(owner,'artifacts','a'));
 assert.equal(plan.docs.get('legacyAliases')!.size,2);
});
test('duplicate identity collapses; conflicts and invalid owners fail before writes',()=>{
 assert.equal(importPlan([row,row],owner).snapshot.duplicates,1);
 assert.throws(()=>importPlan([row,{...row,bytes:13}],owner));
 assert.throws(()=>importPlan([row],'bad'));
});
test('production database is refused',async()=>{
 await assert.rejects(applyImport({databaseName:'production'} as never,[row],owner));
});
