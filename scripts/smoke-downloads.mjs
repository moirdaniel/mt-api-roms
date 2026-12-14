import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {Readable,Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {createHash,randomUUID} from 'node:crypto';
const base='http://127.0.0.1:18861';
const key=(await readFile('.local/api-device-key','utf8')).trim();
const sources=JSON.parse(await readFile('.local/nas-sources.json','utf8'));
const call=async(path,body)=>{const r=await fetch(base+path,{method:body?'POST':'GET',headers:{authorization:'Bearer '+key,...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});const value=await r.json();assert.ok(r.ok,JSON.stringify(value));return value;};
const report={at:new Date().toISOString(),tests:[],nasWrites:0};await mkdir('.local/download-smoke',{recursive:true});
const fresh=process.argv.includes('--fresh');
const ready=new Set(fresh?(await call('/api/v1/downloads')).items.filter(j=>j.state==='ready').map(j=>j.artifactId):[]);
for(const share of ['NES','SNES','Genesis','Descargas']){
 const candidates=sources.filter(s=>s.share===share&&s.byteSize<16*1024*1024&&!ready.has(s.artifactId)).sort((a,b)=>a.byteSize-b.byteSize);let source;
 for(const candidate of candidates.slice(0,10)){const r=await fetch(base+'/api/v1/artifacts/'+candidate.artifactId,{headers:{authorization:'Bearer '+key}});if(r.ok){source=candidate;break;}}
 if(!source){report.tests.push({share,skipped:'no small catalog artifact prepared'});continue;}
 const availability=await call('/api/v1/artifacts/'+source.artifactId+'/download-availability');assert.equal(availability.available,true);
 const job=await call('/api/v1/downloads',{artifactId:source.artifactId,idempotencyKey:'smoke-'+randomUUID()});const states=new Set();let progress;
 for(let i=0;i<120;i++){
  progress=await call('/api/v1/downloads/'+job.id);states.add(progress.state);
  if(['ready','failed','cancelled'].includes(progress.state))break;
  await new Promise(resolve=>setTimeout(resolve,500));
 }
 assert.equal(progress.state,'ready',JSON.stringify(progress));
 if(['SNES','Genesis'].includes(share))assert.equal(progress.sourceProvider,'nas');
 const response=await fetch(base+'/api/v1/downloads/'+job.id+'/content',{headers:{authorization:'Bearer '+key}});assert.equal(response.status,200);
 let bytes=0;const sha=createHash('sha256'),md5=createHash('md5');
 const meter=new Transform({transform(chunk,_encoding,done){bytes+=chunk.length;sha.update(chunk);md5.update(chunk);done(null,chunk);}});
 await pipeline(Readable.fromWeb(response.body),meter,createWriteStream('.local/download-smoke/'+job.id+'-'+randomUUID()+'.bin',{flags:'wx',mode:0o600}));
 const sha256=sha.digest('hex');assert.equal(bytes,source.byteSize);assert.equal(sha256,progress.sha256);assert.equal(response.headers.get('x-checksum-sha256'),sha256);
 if(source.sha256)assert.equal(sha256,source.sha256);if(source.md5)assert.equal(md5.digest('hex'),source.md5);
 const result={share,provider:progress.sourceProvider,artifactId:source.artifactId,jobId:job.id,bytes,sha256,states:[...states],verified:true};report.tests.push(result);console.log(JSON.stringify(result));
}
await writeFile('.local/download-smoke.json',JSON.stringify(report,null,2),{mode:0o600});
