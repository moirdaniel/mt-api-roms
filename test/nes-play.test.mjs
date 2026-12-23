import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import vm from 'node:vm';import {zipSync,unzipSync} from 'fflate';
import {isNes,validateCartridge,validateSave,saveKey,CORE_VERSION} from '../web/play-core.mjs';
const cartridge=()=>{const bytes=new Uint8Array(16+16384);bytes.set([78,69,83,26,1,0]);return bytes;};
test('NES module accepts only supported platform, format, size and complete iNES',()=>{
 assert.equal(isNes({platform:{name:'NES'},format:'nes',byteSize:16400}),true);assert.equal(isNes({platform:{name:'SNES'},format:'nes',byteSize:16400}),false);assert.equal(isNes({platform:{name:'NES'},format:'chd',byteSize:16400}),false);assert.equal(isNes({platform:{name:'NES'},format:'zip',byteSize:9*1024**2}),false);
 assert.equal(validateCartridge(cartridge()).length,16400);assert.throws(()=>validateCartridge(new Uint8Array(16)));assert.throws(()=>validateCartridge(cartridge().slice(0,100)));const newer=cartridge();newer[7]=8;assert.throws(()=>validateCartridge(newer));
});
test('save identity is content-specific, versioned and separated by slot',()=>{
 const sha='a'.repeat(64),value={format:'apiroms-nes-save',version:1,core:CORE_VERSION,romSha256:sha,state:{cpu:{},ppu:{}}};assert.equal(validateSave(value,sha),value);assert.throws(()=>validateSave(value,'b'.repeat(64)));assert.throws(()=>validateSave({...value,core:'0'},sha));assert.notEqual(saveKey(sha,'auto'),saveKey(sha,'1'));assert.throws(()=>saveKey('../path','1'));assert.throws(()=>saveKey(sha,'4'));
});
test('ZIP worker requires exactly one bounded NES member and never extracts on server disk',async()=>{
 const script=await readFile(new URL('../web/play-unpack.js',import.meta.url),'utf8');const run=data=>{let result;const context=vm.createContext({Uint8Array,ArrayBuffer,Error,Object,importScripts:()=>{},fflate:{unzipSync},postMessage:value=>{result=value;}});vm.runInContext(script+'\nonmessage({data: input});',Object.assign(context,{input:data.buffer}));return result;};
 const good=run(zipSync({'game.nes':cartridge(),'readme.txt':new Uint8Array([1])}));assert.equal(new Uint8Array(good.bytes).length,16400);assert.ok(run(zipSync({'a.nes':cartridge(),'b.nes':cartridge()})).error);assert.ok(run(zipSync({'readme.txt':new Uint8Array([1])})).error);assert.ok(run(zipSync({'large.nes':new Uint8Array(5*1024**2)})).error);
});
