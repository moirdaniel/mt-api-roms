import test from 'node:test';import assert from 'node:assert/strict';import {platformProviderSettings} from './lib/provider-settings.mjs';
test('defaults preserve safety; invalid or too aggressive limits fail closed',()=>{
 assert.equal(platformProviderSettings({},'MAME').intervalSeconds,7);
 const settings={enabled:false,maxPerBatch:3,intervalSeconds:20,providers:{mame2010:false}};assert.deepEqual(platformProviderSettings({platforms:{MAME:settings}},'MAME'),settings);
 for(const change of [{intervalSeconds:1},{maxPerBatch:0},{maxPerBatch:13},{enabled:'false'}])assert.throws(()=>platformProviderSettings({platforms:{MAME:{...settings,...change}}},'MAME'));
});
