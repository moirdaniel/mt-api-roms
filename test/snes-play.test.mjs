import test from 'node:test';import assert from 'node:assert/strict';import {isSnes,validateRom,validateSave,slotKey,SNES_CORE_VERSION} from '../web/snes-core.mjs';import {saveKey} from '../web/play-core.mjs';
test('SNES files and saves are bounded and cannot overwrite or import NES saves',()=>{
 assert.equal(isSnes({platform:{name:'SNES'},format:'sfc',byteSize:524288}),true);assert.equal(isSnes({platform:{name:'NES'},format:'sfc',byteSize:524288}),false);assert.equal(isSnes({platform:{name:'SNES'},format:'chd',byteSize:524288}),false);
 assert.equal(validateRom(new Uint8Array(32768)).length,32768);assert.equal(validateRom(new Uint8Array(32768+512)).length,33280);assert.throws(()=>validateRom(new Uint8Array(17)));
 const sha='a'.repeat(64),saved={format:'apiroms-snes-save',version:1,core:SNES_CORE_VERSION,romSha256:sha,data:new Uint8Array([1])};assert.equal(validateSave(saved,sha),saved);assert.throws(()=>validateSave(saved,'b'.repeat(64)));assert.throws(()=>validateSave({...saved,format:'apiroms-nes-save'},sha));assert.notEqual(slotKey(sha,'1'),saveKey(sha,'1'));assert.throws(()=>slotKey('../','1'));
});
