import {readInput,DEFAULT_KEYMAP} from './n64-input.mjs';
import {readSave,writeSave} from './play-store.mjs';
import {slotKey} from './n64-core.mjs';
export {DEFAULT_KEYMAP};
let booted=false;
export async function createN64Core({canvas,rom,sha,onFrames=()=>{},onError=()=>{}}){
 if(booted)throw Error('Cambia de juego recargando la vista.');booted=true;
 if(!window.WebGL2RenderingContext)throw Error('Nintendo 64 requiere WebGL 2.');
 canvas.tabIndex=0;
 const audio=new AudioContext({sampleRate:44100,latencyHint:'interactive'});void audio.resume();
 const gain=audio.createGain();gain.gain.value=.7;gain.connect(audio.destination);
 let node,keys={},running=false,raf=0,last=0,frames=0,read=0,disposed=false,loaded=false;
 const pressed=new Set(),originalPads=navigator.getGamepads,physicalPads=originalPads?.bind(navigator)??(()=>[]),noNativePads=()=>[];
 const frameMs=1000/('DFIPSUXY'.includes(String.fromCharCode(rom[0x3e]))?50:60);
 const onKey=e=>{if(e.type==='keyup')pressed.delete(e.code);if(document.querySelector('dialog[open]')||['INPUT','SELECT','TEXTAREA','BUTTON','A'].includes(e.target?.tagName))return;const known=Object.keys(DEFAULT_KEYMAP).some(k=>(keys[k.slice(3)]??DEFAULT_KEYMAP[k])===e.code);if(known){e.preventDefault();if(e.type==='keydown')pressed.add(e.code);}};
 const clear=()=>pressed.clear();
 let M,FS;
 const cleanup=()=>{running=false;disposed=true;cancelAnimationFrame(raf);for(const event of ['keydown','keyup'])document.removeEventListener(event,onKey);window.removeEventListener('blur',clear);if(navigator.getGamepads===noNativePads)navigator.getGamepads=originalPads;node?.disconnect();gain.disconnect();void audio.close();};
 try{
  await audio.audioWorklet.addModule('/catalog/n64-audio-worklet.js');node=new AudioWorkletNode(audio,'apiroms-n64-audio',{outputChannelCount:[2]});node.connect(gain);
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('El motor Nintendo 64 no termino de cargar.')),45000);window.Module={canvas,noInitialRun:true,locateFile:name=>'/catalog/vendor/n64/'+name,print:()=>{},printErr:text=>console.warn('[N64]',text),onAbort:message=>{clearTimeout(timer);reject(Error('No se pudo iniciar Nintendo 64: '+String(message)));},onRuntimeInitialized:()=>{clearTimeout(timer);resolve();}};const script=document.createElement('script');script.src='/catalog/vendor/n64/n64wasm.js';script.onerror=()=>{clearTimeout(timer);reject(Error('No se pudo cargar N64Wasm.'));};document.head.append(script);});
  M=window.Module;FS=M.FS??window.FS;
  const assets=await fetch('/catalog/vendor/n64/assets.zip',{credentials:'same-origin'});if(!assets.ok)throw Error('Faltan los recursos del motor.');FS.writeFile('/assets.zip',new Uint8Array(await assets.arrayBuffer()));FS.writeFile('/custom.z64',rom);
  // Disable native bindings; the core's existing input bridge receives our P1 mapping.
  const config=[...Array(15).fill('-1'),...Array(19).fill(''),...Array(14).fill('0')];config[43]='1';FS.writeFile('/config.txt',config.join('\r\n')+'\r\n');FS.writeFile('/cheat.txt','');
  const sram=await readSave(slotKey(sha,'sram'));if(sram?.data instanceof Uint8Array&&sram.data.length<=1024*1024)FS.writeFile('/game.savememory',sram.data);
  const send=M.cwrap('neil_send_mobile_controls',null,['string','string','string']);
  window.myApp={SaveStateEvent(){},ExportEepEvent(){},ExportSraEvent(){},ExportFlaEvent(){},localCallback(){},rivetsData:{inputController:{updateMobileControls(){const input=readInput(pressed,keys,physicalPads());send(input.buttons,String(input.x),String(input.y));}}}};
  navigator.getGamepads=noNativePads;M.callMain(['custom.z64']);loaded=true;
  read=M._neilGetAudioWritePosition();
  for(const event of ['keydown','keyup'])document.addEventListener(event,onKey);window.addEventListener('blur',clear);
  function resetAudio(){read=M._neilGetAudioWritePosition();node.port.postMessage({type:'reset'});}
  function drain(){const write=M._neilGetAudioWritePosition(),count=(write-read+64000)%64000/2;if(!count)return;const samples=new Int16Array(M.HEAP16.buffer,M._neilGetSoundBufferResampledAddress(),64000),left=new Float32Array(count),right=new Float32Array(count);for(let i=0;i<count;i++){left[i]=samples[read]/32768;right[i]=samples[(read+1)%64000]/32768;read=(read+2)%64000;}if(audio.sampleRate===44100)node.port.postMessage({type:'samples',left,right},[left.buffer,right.buffer]);else{const size=Math.floor(count*audio.sampleRate/44100),l=new Float32Array(size),r=new Float32Array(size);for(let i=0;i<size;i++){const at=i*44100/audio.sampleRate,index=Math.floor(at),fraction=at-index,next=Math.min(count-1,index+1);l[i]=left[index]*(1-fraction)+left[next]*fraction;r[i]=right[index]*(1-fraction)+right[next]*fraction;}node.port.postMessage({type:'samples',left:l,right:r},[l.buffer,r.buffer]);}}
  function tick(now){if(!running||disposed)return;try{if(!last)last=now-frameMs;let budget=2;while(now-last>=frameMs&&budget--){M._runMainLoop();frames++;onFrames(1);drain();last+=frameMs;}if(now-last>frameMs*3)last=now;raf=requestAnimationFrame(tick);}catch(e){running=false;void audio.suspend();onError(e);}}
  M._runMainLoop();frames=1;onFrames(1);drain();
  const resume=()=>{if(running||disposed)return;running=true;last=0;void audio.resume();raf=requestAnimationFrame(tick);};
  const pause=()=>{running=false;cancelAnimationFrame(raf);clear();void audio.suspend();};
  return {start:resume,resume,pause,aspect:()=>4/3,setControls(value){keys=value.keys??{};clear();},gamepadConnected:()=>readInput(pressed,keys,physicalPads()).connected,press(name){const code=keys[name]??DEFAULT_KEYMAP['p1.'+name];pressed.add(code);setTimeout(()=>pressed.delete(code),180);},config:{write(name,value){if(name==='volume')gain.gain.setTargetAtTime(value,audio.currentTime,.015);if(name==='renderFilter')canvas.style.imageRendering=value==='smooth'?'auto':'pixelated';}},async reset(){M._neil_reset();resetAudio();},async saveState(){if(frames<1)throw Error('Espera a que arranque el juego antes de guardar.');if(!M._neil_serialize())throw Error('No se pudo guardar Nintendo 64.');return new Uint8Array(FS.readFile('/savestate.gz'));},loadState(bytes){FS.writeFile('/savestate.gz',bytes);const success=!!M._neil_unserialize();resetAudio();return success;},async persistSram(){let data;try{data=new Uint8Array(FS.readFile('/game.savememory'));}catch{return;}if(data.length&&data.length<=1024*1024)await writeSave(slotKey(sha,'sram'),{data});},async destroy(){pause();cleanup();}};
 }catch(e){cleanup();if(loaded)console.warn('Nintendo 64 detenido durante el inicio.');throw e;}
}
