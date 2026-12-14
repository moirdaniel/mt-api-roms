import {readFile,writeFile,rename,open,unlink} from 'node:fs/promises';import {spawn} from 'node:child_process';import {createRequester} from './lib/provider-request.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='.local',media=root+'/catalog-media',lockPath=root+'/catalog-enrichment-controller.lock',lock=await open(lockPath,'wx',0o600);await lock.writeFile(String(process.pid));
const read=async p=>JSON.parse(await readFile(p,'utf8')),atomic=async(p,v)=>{await writeFile(p+'.independent-next',JSON.stringify(v),{mode:0o600});await rename(p+'.independent-next',p);};
const states={covers:{phase:'pending'},descriptions:{phase:'pending'}};
async function publish(phase,batch,detail){await atomic(media+'/independent-queues.json',{at:new Date().toISOString(),states});await atomic(media+'/queue.json',{phase,batch,detail,updatedAt:new Date().toISOString()});}
async function run(task){return new Promise((resolve,reject)=>{const p=spawn(process.execPath,['scripts/enrich-catalog.mjs','--cover-limit='+(task==='covers'?12:0),'--description-limit='+(task==='descriptions'?20:0)],{stdio:'inherit',env:{...process.env,APIROMS_ARTWORK_LOCAL_ROOT:'/home/dmoir/aurora-artwork-worker/output/real-catalog',APIROMS_COVER_BUDGET_BYTES:'2147483648',APIROMS_RESERVE_BYTES:'2147483648'}});p.once('error',reject);p.once('close',resolve);});}
try{
 const initial=await read(media+'/metadata.json');if(initial.progress?.phase==='paused'&&['storage_budget','worker_error'].includes(initial.progress.problem))throw Error('Safety pause requires inspection');
 const coverPause=initial.taskPauses?.covers;
 if(coverPause&&['provider_rate_limit','provider_unavailable'].includes(coverPause.problem)&&(!coverPause.nextAttemptAt||coverPause.nextAttemptAt<=Date.now())){delete initial.taskPauses.covers;await atomic(media+'/metadata.json',initial);}
 const pause=initial.taskPauses?.descriptions;
 if(pause&&['provider_rate_limit','provider_unavailable'].includes(pause.problem)&&(!pause.nextAttemptAt||pause.nextAttemptAt<=Date.now())){
  try{await createRequester({root:root+'/provider-cache',interval:7000})('https://www.wikidata.org/w/api.php?action=wbsearchentities&search=Super%20Mario%20Bros&language=en&limit=1&format=json&requestid=recovery-'+Date.now());delete initial.taskPauses.descriptions;await atomic(media+'/metadata.json',initial);}
  catch(e){initial.taskPauses.descriptions={problem:e.message,nextAttemptAt:e.nextAttemptAt??Date.now()+3600000,apiCode:e.apiCode??null,updatedAt:new Date().toISOString()};await atomic(media+'/metadata.json',initial);}
 }
 for(let batch=1;batch<=100;batch++){
  let work=false;
  for(const task of ['covers','descriptions']){
   if(states[task].phase==='complete')continue;
   const before=await read(media+'/metadata.json');const pause=before.taskPauses?.[task];
   if(pause){states[task]={phase:'paused',...pause};continue;}
   work=true;states[task]={phase:'running',batch};await publish('running',batch,task==='covers'?'Portadas: tarea independiente':'Informacion: tarea independiente');
   const code=await run(task),after=await read(media+'/metadata.json'),progress=after.progress;
   if(progress?.problem){states[task]={phase:'paused',problem:progress.problem};if(['storage_budget','worker_error'].includes(progress.problem)){await publish('paused',batch,'Safety pause; original data preserved');process.exitCode=1;break;}continue;}
   if(code!==0)throw Error('Worker failed');
   const advanced=task==='covers'?progress.newCovers:progress.descriptionQueries;
   states[task]={phase:advanced?'pending':'complete',batch,newCovers:progress.newCovers,queries:progress.descriptionQueries};
  }
  if(process.exitCode)break;
  if(!work||Object.values(states).every(s=>['complete','paused'].includes(s.phase))){await publish(Object.values(states).some(s=>s.phase==='paused')?'paused':'complete',batch,'Independent tasks finished or respecting provider pauses');break;}
  if(batch===100)await publish('paused',batch,'Safety batch limit reached');
 }
}finally{await lock.close();await unlink(lockPath);}
