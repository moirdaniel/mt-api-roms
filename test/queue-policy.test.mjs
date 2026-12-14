import test from 'node:test';import assert from 'node:assert/strict';import {queuePlan} from '../scripts/lib/queue-policy.mjs';
test('a Wikidata pause keeps covers moving without another description request',()=>{
 const plan=queuePlan({progress:{phase:'paused',problem:'provider_rate_limit'},taskPauses:{descriptions:{problem:'provider_rate_limit',nextAttemptAt:1}}});assert.equal(plan.blocked,false);assert.equal(plan.coverLimit,12);assert.equal(plan.descriptionLimit,0);
});
test('expired cooldowns never silently clear a task pause',()=>{assert.equal(queuePlan({taskPauses:{descriptions:{problem:'provider_rate_limit',nextAttemptAt:0}}}).descriptionLimit,0);});
test('cover pauses are isolated but storage and unknown failures stop all work',()=>{
 assert.equal(queuePlan({taskPauses:{covers:{problem:'provider_unavailable'}}}).descriptionLimit,100);
 assert.equal(queuePlan({progress:{phase:'paused',problem:'storage_budget'},taskPauses:{descriptions:{problem:'provider_rate_limit'}}}).blocked,true);
 assert.equal(queuePlan({progress:{phase:'paused',problem:'provider_unavailable'}}).blocked,true);
 assert.equal(queuePlan({taskPauses:{covers:{problem:'provider_unavailable'},descriptions:{problem:'provider_rate_limit'}}}).blocked,true);
});
