import BlastemSDK,{BLASTEM_CONTROLS} from '/catalog/vendor/genesis/blastem.sdk.js';
import {getModule} from './genesis-loader.mjs';
export const DEFAULT_KEYMAP=Object.fromEntries(BLASTEM_CONTROLS.map(c=>['p1.'+c.id,c.code]));
export async function createGenesisCore({canvas,rom,storagePath}){
 const play=await new BlastemSDK().config({region:'auto',renderFilter:'pixelated',jsUrl:new URL('./genesis-loader.mjs',import.meta.url).href,wasmUrl:new URL('./vendor/genesis/blastem.wasm',import.meta.url).href}).assets({rom}).storage({namespace:storagePath,persist:'opfs'}).mount(canvas).start();
 const mod=getModule();let muted=false;
 const applyMute=()=>{const node=mod.SDL2?.audio?.scriptProcessorNode,ctx=mod.SDL2?.audioContext;if(node&&ctx){node.disconnect();if(!muted)node.connect(ctx.destination);}};
 const stateFile=()=>['/save/slot_9.state','/save/slot_9.gst'].find(p=>{try{return !!mod.FS.stat(p);}catch{return false;}});
 return {
  start(){play.resume('host');},pause(){play.pause('host');},resume(){play.resume('host');},reset(){return play.restart();},aspect(){return 4/3;},
  setControls(value){play.setControls(value);},
  config:{write(key,value){if(key==='renderFilter')void play.config({renderFilter:value});if(key==='volume'){muted=!value;applyMute();}}},
  async saveState(){try{await play.states.save(9);const path=stateFile();if(!path)throw Error('No se pudo generar la partida Genesis.');return new Uint8Array(mod.FS.readFile(path));}finally{applyMute();}},
  loadState(bytes){mod.FS.writeFile('/save/slot_9.state',bytes);return play.states.load(9);},
  persistSram(){return play.flushSaves();},destroy(){return play.destroy();}
 };
}
