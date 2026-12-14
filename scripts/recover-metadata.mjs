import {readFile,writeFile,rename,open,unlink,access} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {retryTime} from './lib/recovery-policy.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='.local/catalog-media',file=root+'/recovery.json';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
let previous={attempt:0};try{previous=await read(file);}catch(e){if(e.code!=='ENOENT')throw e;}
const publish=async data=>{await writeFile(file+'.next',JSON.stringify({...data,updatedAt:new Date().toISOString()}),{mode:0o600});await rename(file+'.next',file);};
if(previous.phase==='blocked'){console.log('Manual review required; preserving safety pause');process.exit(0);}
for(const p of ['.local/catalog-enrichment-controller.lock','.local/catalog-enrichment.lock']){try{await access(p);await publish({...previous,phase:'busy'});process.exit(0);}catch(e){if(e.code!=='ENOENT')throw e;}}
if(previous.nextAttemptAt>Date.now()){await publish({...previous,phase:'waiting'});process.exit(0);}
const meta=await read(root+'/metadata.json');
if(meta.progress?.problem&&!['provider_rate_limit','provider_unavailable'].includes(meta.progress.problem)){
 await publish({phase:'blocked',problem:meta.progress.problem,attempt:previous.attempt,nextAttemptAt:null});process.exit(0);
}
const path='.local/metadata-recovery.lock';let lock;
try{lock=await open(path,'wx',0o600);}catch(e){if(e.code==='EEXIST')process.exit(0);throw e;}
await lock.writeFile(String(process.pid));
try{
 await publish({phase:'running',attempt:previous.attempt,nextAttemptAt:null});
 const code=await new Promise((resolve,reject)=>{const p=spawn(process.execPath,['scripts/continue-independent-metadata.mjs'],{stdio:'inherit'});p.once('error',reject);p.once('close',resolve);});
 const after=await read(root+'/metadata.json');const pauses=Object.values(after.taskPauses??{});
 const pause=pauses.find(p=>!['provider_rate_limit','provider_unavailable'].includes(p.problem))??pauses[0]??(after.progress?.problem?{problem:after.progress.problem}:null);
 const attempt=pause?(previous.attempt??0)+1:0;const nextAttemptAt=pause?retryTime(pause,attempt-1):null;
 await publish({phase:code!==0?'blocked':pause?(nextAttemptAt?'waiting':'blocked'):'complete',problem:pause?.problem??(code!==0?'worker_error':null),apiCode:pause?.apiCode??null,attempt,nextAttemptAt});
}catch(e){await publish({phase:'blocked',problem:'worker_error',attempt:previous.attempt,nextAttemptAt:null});console.error(e);process.exitCode=1;}
finally{await lock.close();await unlink(path);}
