// Stereo PCM protocol; bounded playback queue with a 60 ms startup cushion.
class ApiRomsN64Audio extends AudioWorkletProcessor {
 constructor(){
  super();this.capacity=Math.max(8192,Math.ceil(sampleRate*.25));this.target=Math.ceil(sampleRate*.06);
  this.left=new Float32Array(this.capacity);this.right=new Float32Array(this.capacity);this.read=0;this.write=0;this.count=0;this.primed=false;this.fade=0;
  this.port.onmessage=({data})=>{
   if(data?.type==='reset'){this.read=0;this.write=0;this.count=0;this.primed=false;this.fade=0;return;}
   if(data?.type!=='samples'||!(data.left instanceof Float32Array)||!(data.right instanceof Float32Array))return;
   const length=Math.min(data.left.length,data.right.length,this.capacity),offset=data.left.length-length;
   if(this.count+length>this.capacity){const drop=this.count+length-this.capacity;this.read=(this.read+drop)%this.capacity;this.count-=drop;}
   for(let i=0;i<length;i++){const l=data.left[offset+i],r=data.right[offset+i];this.left[this.write]=Number.isFinite(l)?l:0;this.right[this.write]=Number.isFinite(r)?r:0;this.write=(this.write+1)%this.capacity;}this.count+=length;
  };
 }
 process(_inputs,outputs){
  const channels=outputs[0];if(!channels||channels.length<2)return true;const [left,right]=channels;left.fill(0);right.fill(0);
  if(!this.primed){if(this.count<this.target)return true;this.primed=true;this.fade=0;}
  const available=Math.min(this.count,left.length),short=available<left.length;
  for(let i=0;i<available;i++){
   const fadeIn=Math.min(1,++this.fade/128),fadeOut=short?Math.min(1,(available-i)/128):1;
   left[i]=this.left[this.read]*fadeIn*fadeOut;right[i]=this.right[this.read]*fadeIn*fadeOut;this.read=(this.read+1)%this.capacity;
  }
  this.count-=available;
  if(short){this.primed=false;this.fade=0;this.port.postMessage({type:'underrun'});}
  return true;
 }
}
registerProcessor('apiroms-n64-audio',ApiRomsN64Audio);
