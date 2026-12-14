import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,statfs} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {Readable,Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {createHash,randomUUID} from 'node:crypto';
import {planConsoleDownload} from './lib/console-download-plan.mjs';
const base='http://127.0.0.1:18861',key=(await readFile('.local/api-device-key','utf8')).trim();
async function request(path,body){const r=await fetch(base+path,{method:body?'POST':'GET',headers:{authorization:'Bearer '+key,...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});return r;}
async function json(path,body){const r=await request(path,body),value=await r.json();assert.ok(r.ok,JSON.stringify(value));return value;}
const configuration=JSON.parse(await readFile('.local/multiconsole-configuration.json','utf8'));
const sources=JSON.parse(await readFile('.local/gdrive-sources.json','utf8'));
const cached=new Set((await json('/api/v1/downloads')).items.filter(j=>j.state==='ready').map(j=>j.artifactId));
const report={at:new Date().toISOString(),results:[],remoteWrites:0};
const save=()=>writeFile('.local/multiconsole-download-results.json',JSON.stringify(report,null,2),{mode:0o600});
await mkdir('.local/download-smoke',{recursive:true});
for(const consoleConfig of [...configuration.added,...configuration.missing]){
 const consoleKey=consoleConfig.key;
 if(consoleConfig.reason){report.results.push({console:consoleKey,state:'missing_library',reason:consoleConfig.reason});await save();continue;}
 const storage=await json('/api/v1/downloads/storage'),host=await statfs('.local');
 const remaining=Math.max(0,Math.floor(Math.min(storage.limitBytes-storage.usedBytes,storage.freeBytes-storage.reserveBytes,(host.bavail*host.bsize-536870912)/2)));
 const plan=planConsoleDownload(consoleKey,sources.filter(s=>s.consoleKey===consoleKey),cached,storage.maxFileBytes,remaining);
 const row={console:consoleKey,state:plan.state,...(plan.source?{artifactId:plan.source.artifactId,path:plan.source.path,bytes:plan.source.byteSize}:{})};report.results.push(row);await save();
 if(!plan.source){console.log(JSON.stringify(row));continue;}
 const source=plan.source;let job;
 try{
  const availability=await json('/api/v1/artifacts/'+source.artifactId+'/download-availability');
  if(plan.state==='blocked_file_limit'){
   assert.equal(availability.reason,'file_too_large');const r=await request('/api/v1/downloads',{artifactId:source.artifactId,idempotencyKey:'policy-'+randomUUID()});const error=await r.json();assert.equal(r.status,413);assert.equal(error.error.code,'file_too_large');row.policyVerified=true;row.limitBytes=storage.maxFileBytes;await save();console.log(JSON.stringify(row));continue;
  }
  if(plan.state!=='ready_to_test'){console.log(JSON.stringify(row));continue;}
  assert.equal(availability.preferredSource,'gdrive');
  job=await json('/api/v1/downloads',{artifactId:source.artifactId,idempotencyKey:'batch-'+randomUUID()});assert.equal(job.sourceProvider,'gdrive');
  row.jobId=job.id;row.progress=[];console.log(JSON.stringify({console:consoleKey,state:'started',bytes:source.byteSize}));const deadline=Date.now()+600000;let state;
  while(Date.now()<deadline){
   state=await json('/api/v1/downloads/'+job.id);const sample={state:state.state,bytes:state.bytesDone,percent:state.percent};
   if(!row.progress.length||JSON.stringify(row.progress.at(-1))!==JSON.stringify(sample)){row.progress.push(sample);row.state=state.state;await save();}
   if(['ready','failed','cancelled'].includes(state.state))break;await new Promise(r=>setTimeout(r,1500));
  }
  assert.equal(state.state,'ready',JSON.stringify(state));
  const r=await request('/api/v1/downloads/'+job.id+'/content');assert.equal(r.status,200);
  const md5=createHash('md5'),sha=createHash('sha256');let bytes=0;
  const meter=new Transform({transform(chunk,_e,done){bytes+=chunk.length;md5.update(chunk);sha.update(chunk);done(null,chunk);}});
  await pipeline(Readable.fromWeb(r.body),meter,createWriteStream('.local/download-smoke/'+job.id+'.bin',{flags:'wx',mode:0o600}));
  assert.equal(bytes,source.byteSize);assert.equal(md5.digest('hex'),source.md5);row.sha256=sha.digest('hex');assert.equal(row.sha256,state.sha256);assert.equal(r.headers.get('x-checksum-sha256'),row.sha256);
  row.state='verified';row.provider=state.sourceProvider;cached.add(source.artifactId);
 }catch(error){
  row.state='failed';row.error=(error.message??'Test failed').slice(0,600);
  if(job){const state=await json('/api/v1/downloads/'+job.id);if(['queued','downloading','verifying'].includes(state.state)){await json('/api/v1/downloads/'+job.id+'/cancel',{});for(let i=0;i<20;i++){if(!['queued','downloading','verifying'].includes((await json('/api/v1/downloads/'+job.id)).state))break;await new Promise(r=>setTimeout(r,500));}}}
 }
 await save();console.log(JSON.stringify(row));
}
console.log(JSON.stringify({completed:true,summary:report.results.reduce((a,r)=>(a[r.state]=(a[r.state]??0)+1,a),{})}));
