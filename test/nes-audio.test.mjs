import test from 'node:test';import assert from 'node:assert/strict';
import {alignSampleRate,connectAudio} from '../web/play-audio.mjs';
import {NES} from 'jsnes';
test('a real JSNES 44.1 kHz save restores on 48 kHz without losing CPU memory',()=>{
 const rom=new Uint8Array(16+16384);rom.set([78,69,83,26,1,0]);
 const previous=new NES({sampleRate:44100});previous.loadROM(rom);previous.cpu.mem[768]=77;const state=previous.toJSON();
 const current=new NES({sampleRate:48000});current.loadROM(rom);current.fromJSON(state);assert.equal(current.papu.sampleRate,44100);alignSampleRate(current,48000);assert.equal(current.papu.sampleRate,48000);assert.equal(current.cpu.mem[768],77);
});
test('sample rate follows actual output, including restoring an older 44.1 kHz state',()=>{
 const cpu={marker:123};let recalculations=0;const nes={cpu,opts:{sampleRate:44100},papu:{sampleRate:44100},setFramerate:r=>{assert.equal(r,60);recalculations++;}};
 assert.equal(alignSampleRate(nes,48000),true);assert.equal(nes.papu.sampleRate,48000);assert.equal(nes.opts.sampleRate,48000);assert.equal(nes.cpu,cpu);assert.equal(alignSampleRate(nes,48000),false);
 nes.papu.sampleRate=44100;assert.equal(alignSampleRate(nes,48000),true);assert.equal(recalculations,2);assert.equal(alignSampleRate(nes,NaN),false);assert.equal(alignSampleRate(nes,0),false);
});
test('audio configures before async worklet readiness and queued underruns cannot advance a paused game',async()=>{
 let active=true,fills=0;const messages=[],speaker={audioCtx:null,start(){this.audioCtx={sampleRate:48000,state:'running'};return Promise.resolve();},onBufferUnderrun(){fills++;}};
 const nes={opts:{sampleRate:44100},papu:{sampleRate:44100},setFramerate:()=>{}},oldStart=speaker.start,oldUnderrun=speaker.onBufferUnderrun;
 const environment={AudioContext:class{constructor(){this.sampleRate=48000;this.state='running';this.destination={};this.audioWorklet={addModule:async()=>{}};}},AudioWorkletNode:class{constructor(){this.port={};}connect(){}}};
 const cleanup=connectAudio({_speakers:speaker,nes},()=>active,m=>messages.push(m),environment);const pending=speaker.start();assert.equal(nes.papu.sampleRate,48000);await pending;assert.equal(messages[0],'Audio · 48 kHz · Búfer 60 ms');speaker.onBufferUnderrun();active=false;speaker.onBufferUnderrun();assert.equal(fills,1);cleanup();assert.equal(speaker.start,oldStart);assert.equal(speaker.onBufferUnderrun,oldUnderrun);
});
