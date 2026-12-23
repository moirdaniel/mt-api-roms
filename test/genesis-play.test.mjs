import {test} from 'node:test';import assert from 'node:assert/strict';
import {isGenesis,validateRom,slotKey,validateSave,GENESIS_CORE_VERSION} from '../web/genesis-core.mjs';
test('Genesis supports its own cartridge formats, bounds and save identity',()=>{
 const file={platform:{name:'Sega Mega Drive'},format:'bin',byteSize:1024};assert.equal(isGenesis(file),true);assert.equal(isGenesis({...file,platform:{name:'Sega CD'}}),false);assert.equal(isGenesis({...file,byteSize:20*1024*1024}),false);
 const bytes=new Uint8Array(1024);assert.throws(()=>validateRom(bytes));bytes.set(new TextEncoder().encode('SEGA'),0x100);assert.equal(validateRom(bytes),bytes);
 const sha='a'.repeat(64),value={format:'apiroms-genesis-save',version:1,core:GENESIS_CORE_VERSION,romSha256:sha,data:bytes};assert.equal(validateSave(value,sha),value);assert.throws(()=>validateSave({...value,format:'apiroms-snes-save'},sha));assert.throws(()=>validateSave(value,'b'.repeat(64)));assert.equal(slotKey(sha,1),'genesis:'+sha+':1');assert.throws(()=>slotKey(sha,'../../nes'));
});
