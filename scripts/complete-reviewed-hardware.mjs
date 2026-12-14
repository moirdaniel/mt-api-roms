import {readFile,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const p='web/hardware/sources.json',m=JSON.parse(await readFile(p,'utf8'));
for(const name of ['gx4000','msx2','supergrafx','x68000','zx81','zxspectrum','odyssey2','sg1000','model2','model3','openbor','pico8']){
 try{await readFile('web/hardware/'+name+'.png');continue;}catch(e){if(e.code!=='ENOENT')throw e;}
 const url=`https://raw.githubusercontent.com/fabricecaruso/es-theme-carbon/${m.revision}/art/consoles/${name}.png`;
 const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(r.status===404){console.log(name+': unavailable');continue;}if(!r.ok)throw Error('Provider '+r.status);
 const b=Buffer.from(await r.arrayBuffer());if(b.length>4000000||!b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Invalid PNG');
 await writeFile('web/hardware/'+name+'.png',b,{flag:'wx'});m.items.push({name,url,byteSize:b.length,sha256:createHash('sha256').update(b).digest('hex')});await writeFile(p,JSON.stringify(m,null,2));console.log(name+': added');await new Promise(r=>setTimeout(r,7000));
}
