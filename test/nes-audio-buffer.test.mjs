import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFile} from 'node:fs/promises';
test('audio waits for a bounded cushion, fades smoothly and requests recovery only once per underrun',async()=>{
 let Processor;const messages=[];
 const context=vm.createContext({sampleRate:48000,Float32Array,Math,Number,AudioWorkletProcessor:class{constructor(){this.port={postMessage:m=>messages.push(m)};}},registerProcessor:(_name,klass)=>{Processor=klass;}});
 vm.runInContext(await readFile(new URL('../web/nes-audio-worklet.js',import.meta.url),'utf8'),context);
 const processor=new Processor(),left=new Float32Array(128),right=new Float32Array(128),step=()=>processor.process([],[[left,right]]);
 step();assert.equal(messages.length,0);assert.ok(left.every(n=>n===0));
 const buffer=new Float32Array(2880).fill(.25);processor.port.onmessage({data:{type:'samples',left:buffer,right:buffer}});step();assert.ok(left[127]>left[0]);assert.ok(left.every(Number.isFinite));
 for(let i=0;i<24;i++)step();assert.equal(messages.length,1);assert.equal(messages[0].type,'underrun');for(let i=0;i<10;i++)step();assert.equal(messages.length,1);
 const tooMany=new Float32Array(20000).fill(.1);processor.port.onmessage({data:{type:'samples',left:tooMany,right:tooMany}});assert.ok(processor.count<=processor.capacity);step();assert.ok(left.every(Number.isFinite));
});
