import test from 'node:test';import assert from 'node:assert/strict';
import FrameTimer from '../node_modules/jsnes/src/browser/frame-timer.js';
import {connectPresentation} from '../web/play-video.mjs';
test('audio-ahead frames are painted even when the real JSNES timer skips generation',()=>{
 const oldWindow=globalThis.window;globalThis.window={requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{}};
 try{let received=0,written=0,playing=true;
  const ui={writeFrame:()=>{received++;}},screen={writeBuffer:()=>{written++;}};
  const timer=new FrameTimer({onGenerateFrame:()=>ui.writeFrame([received]),onWriteFrame:screen.writeBuffer});timer.lastFrameTime=1000;
  // Audio creates two frames ahead of RAF: original JSNES never paints them here.
  timer.generateFrame();timer.generateFrame();timer.onAnimationFrame(16);assert.equal(received,2);assert.equal(written,0);
  const originalTick=timer.onAnimationFrame,originalFrame=ui.writeFrame;
  const cleanup=connectPresentation({_frameTimer:timer,_screen:screen,nes:{ui}},()=>playing);
  timer.generateFrame();timer.onAnimationFrame(32);assert.equal(written,1);
  timer.onAnimationFrame(48);assert.equal(written,1);
  playing=false;timer.generateFrame();timer.onAnimationFrame(64);assert.equal(written,1);
  playing=true;timer.onAnimationFrame(80);assert.equal(written,2);
  cleanup();assert.equal(timer.onAnimationFrame,originalTick);assert.equal(ui.writeFrame,originalFrame);assert.equal(timer.onWriteFrame,screen.writeBuffer);
 }finally{globalThis.window=oldWindow;}
});
