export function alignSampleRate(nes,rate){
 if(!Number.isFinite(rate)||rate<8000||rate>192000)return false;
 if(nes.papu.sampleRate===rate&&nes.opts.sampleRate===rate)return false;
 nes.opts.sampleRate=rate;nes.papu.sampleRate=rate;nes.setFramerate(60);
 return true;
}
export function connectAudio(browser,isPlaying,onStatus,environment=globalThis){
 const speakers=browser._speakers,originalStart=speakers.start,originalUnderrun=speakers.onBufferUnderrun;
 const start=async function(){
  if(!environment.AudioContext){onStatus('Audio no disponible');return;}
  let context;
  try{
   context=new environment.AudioContext({latencyHint:'interactive'});speakers.audioCtx=context;alignSampleRate(browser.nes,context.sampleRate);
   if(context.state==='suspended')speakers._resumeOnInteraction=()=>{if(speakers.audioCtx===context)void context.resume();speakers._removeResumeListeners();};
   if(speakers._resumeOnInteraction)for(const event of ['keydown','mousedown','touchstart'])environment.document.addEventListener(event,speakers._resumeOnInteraction);
   await context.audioWorklet.addModule('/catalog/nes-audio-worklet.js',{credentials:'same-origin'});
   if(speakers.audioCtx!==context||context.state==='closed')return;
   const node=new environment.AudioWorkletNode(context,'apiroms-nes-audio',{outputChannelCount:[2]});speakers.node=node;
   node.port.onmessage=({data})=>{if(data?.type==='underrun'&&speakers.audioCtx===context&&isPlaying())speakers.onBufferUnderrun();};
   node.connect(context.destination);onStatus(`Audio · ${context.sampleRate/1000} kHz · Búfer 60 ms`);
  }catch{if(speakers.audioCtx===context)onStatus('Audio no disponible');}
 };
 const underrun=()=>{if(isPlaying())originalUnderrun.call(speakers);};
 speakers.start=start;speakers.onBufferUnderrun=underrun;
 return ()=>{if(speakers.start===start)speakers.start=originalStart;if(speakers.onBufferUnderrun===underrun)speakers.onBufferUnderrun=originalUnderrun;};
}
