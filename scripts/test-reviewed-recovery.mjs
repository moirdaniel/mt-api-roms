import test from 'node:test';import assert from 'node:assert/strict';
import {recoveredTask} from './lib/recover-reviewed-queue.mjs';
import {queuePlan} from './lib/queue-policy.mjs';
test('confirmed recovery clears stale global provider block, not other task pauses',()=>{
 const m={progress:{phase:'paused',problem:'provider_unavailable'},taskPauses:{descriptions:{problem:'provider_unavailable'}}};
 assert.equal(queuePlan(recoveredTask(m,'descriptions')).blocked,false);
 const n={progress:{phase:'paused',problem:'provider_unavailable'},taskPauses:{covers:{problem:'provider_unavailable'},descriptions:{problem:'provider_unavailable'}}};
 const p=queuePlan(recoveredTask(n,'descriptions'));assert.equal(p.coverLimit,0);assert.equal(p.descriptionLimit,100);
});
test('storage and unknown failures remain blocked after provider recovery',()=>{
 for(const problem of ['storage_budget','worker_error'])assert.equal(queuePlan(recoveredTask({progress:{phase:'paused',problem}},'descriptions')).blocked,true);
});
