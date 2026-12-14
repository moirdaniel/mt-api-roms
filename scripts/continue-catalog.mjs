import {readFile,writeFile,rename,open,unlink,access} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {queuePlan} from './lib/queue-policy.mjs';
const root='/home/dmoir/apiroms-data',lockPath=root+'/catalog-enrichment-controller.lock';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('This queue only runs on the Acer');
const lock=await open(lockPath,'wx',0o600);await lock.writeFile(String(process.pid));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let stopped=false;process.once('SIGTERM',()=>stopped=true);
async function state(phase,batch,detail){const body={phase,batch,detail,updatedAt:new Date().toISOString()};await writeFile(root+'/catalog-media/queue.json.next',JSON.stringify(body),{mode:0o600});await rename(root+'/catalog-media/queue.json.next',root+'/catalog-media/queue.json');console.log(JSON.stringify(body));}
try{
 for(let batch=1;batch<=200&&!stopped;batch++){
  while(!stopped){try{await access(root+'/catalog-enrichment.lock');await state('waiting',batch,'Existing worker is still active');await sleep(30000);}catch(e){if(e.code==='ENOENT')break;throw e;}}
  if(stopped)break;
  const before=JSON.parse(await readFile(root+'/catalog-media/metadata.json','utf8'));
  const plan=queuePlan(before);if(plan.blocked){await state('paused',batch,plan.detail);break;}
  await state('running',batch,plan.detail);
  const child=spawn(process.execPath,['scripts/enrich-catalog.mjs','--description-limit='+plan.descriptionLimit,'--cover-limit='+plan.coverLimit],{stdio:'inherit',env:{...process.env,APIROMS_ARTWORK_LOCAL_ROOT:'/home/dmoir/aurora-artwork-worker/output/real-catalog',APIROMS_COVER_BUDGET_BYTES:'536870912',APIROMS_RESERVE_BYTES:'2147483648'}});
  const exit=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});
  const after=JSON.parse(await readFile(root+'/catalog-media/metadata.json','utf8'));
  if(exit!==0||after.progress?.problem){if(after.progress?.problem&&!queuePlan(after).blocked)continue;await state('paused',batch,'Worker paused; no automatic quota retry');break;}
  if(after.progress.newCovers===0&&after.progress.descriptionQueries===0&&!(after.progress.newCoverChecks>0)){const waiting=Object.keys(after.taskPauses??{}).length>0;await state(waiting?'paused':'complete',batch,waiting?'Available task finished; other task remains paused':'No further eligible unique matches; unresolved entries remain pending');break;}
  if(batch===200)await state('paused',batch,'Safety batch limit reached');
 }
 if(stopped)await state('stopped',0,'Operator stopped queue; current worker preserves its own lock');
}finally{await lock.close();await unlink(lockPath);}
