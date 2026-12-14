import test from 'node:test';import assert from 'node:assert/strict';import {retryTime} from './lib/recovery-policy.mjs';
test('provider retry uses bounded exponential delay and respects Retry-After',()=>{
 assert.equal(retryTime({problem:'provider_unavailable'},0,1000),3601000);
 assert.equal(retryTime({problem:'provider_unavailable'},9,1000),86401000);
 assert.equal(retryTime({problem:'provider_rate_limit',nextAttemptAt:99999999},0,1000),99999999);
});
test('storage, unknown errors and checksum failures never auto resume',()=>{
 for(const problem of ['storage_budget','worker_error','source_checksum_mismatch','other'])assert.equal(retryTime({problem},0,1000),null);
});
