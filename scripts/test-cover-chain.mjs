import test from 'node:test';import assert from 'node:assert/strict';import {chainDecision,unchangedWorkerIsBusy} from './lib/cover-chain.mjs';
test('stale worker result means lock contention, not no matches; safety pauses remain authoritative',()=>{
 assert.equal(unchangedWorkerIsBusy('old',{updatedAt:'old',phase:'complete'}),true);
 assert.equal(unchangedWorkerIsBusy('old',{updatedAt:'new',phase:'complete'}),false);
 for(const phase of ['blocked','waiting'])assert.equal(unchangedWorkerIsBusy('old',{updatedAt:'old',phase}),false);
});
test('progress chains bounded batches, not no-match or running workers',()=>{
 assert.equal(chainDecision({phase:'complete',newCovers:12},{now:0}).continue,true);
 assert.equal(chainDecision({phase:'complete',newCovers:0},{now:0}).nextAttemptAt,43200000);
 assert.equal(chainDecision({phase:'complete',newCovers:12},{now:0,pass:20}).continue,false);
 assert.equal(chainDecision({phase:'running',newCovers:5},{now:0}).phase,'busy');
});
test('provider cooldown and manual safety blocks never auto-reset',()=>{
 assert.equal(chainDecision({phase:'waiting',nextAttemptAt:9000000},{now:0}).nextAttemptAt,9000000);
 assert.equal(chainDecision({phase:'blocked',problem:'storage_budget'},{now:0}).phase,'blocked');
});
