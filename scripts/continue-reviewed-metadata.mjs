import {readFile,writeFile,rename,open,unlink,stat} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createRequester} from './lib/provider-request.mjs';
import {queuePlan} from './lib/queue-policy.mjs';
import {recoveredTask} from './lib/recover-reviewed-queue.mjs';
const root='/home/dmoir/apiroms-data',media=root+'/catalog-media',dir=root+'/reviews/new-consoles-2026-12-09';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const lock=await open(root+'/catalog-enrichment-controller.lock','wx',0o600);await lock.writeFile(String(process.pid));
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const atomic=async(p,v)=>{await writeFile(p+'.review-next',JSON.stringify(v),{mode:0o600});await rename(p+'.review-next',p);};
const run=args=>new Promise((resolve,reject)=>{const p=spawn(process.execPath,args,{stdio:'inherit',env:{...process.env,APIROMS_ARTWORK_LOCAL_ROOT:'/home/dmoir/aurora-artwork-worker/output/real-catalog',APIROMS_COVER_BUDGET_BYTES:'2147483648',APIROMS_RESERVE_BYTES:'2147483648'}});p.once('error',reject);p.once('close',resolve);});
const state=async(phase,batch,detail)=>atomic(media+'/queue.json',{phase,batch,detail,updatedAt:new Date().toISOString()});
try{
 try{await stat(root+'/catalog-enrichment.lock');throw Error('Existing worker active');}catch(e){if(e.code!=='ENOENT')throw e;}
 await state('running',0,'Preparing verified sources for the 23 newly imported consoles');
 const indexExit=await run(['scripts/prepare-reviewed-metadata.mjs']);
 const metadata=await read(media+'/metadata.json'),pause=metadata.taskPauses?.descriptions;
 if(!pause||!pause.nextAttemptAt||pause.nextAttemptAt<=Date.now()){
  try{const request=createRequester({root:root+'/provider-cache',interval:7000});await request('https://www.wikidata.org/w/api.php?action=query&meta=siteinfo&siprop=general&format=json&curtimestamp=1');
   recoveredTask(metadata,'descriptions');await atomic(media+'/metadata.json',metadata);console.log('Wikidata accepts maxlag=5; descriptions enabled');
  }catch(e){metadata.taskPauses??={};metadata.taskPauses.descriptions={problem:['provider_rate_limit','provider_unavailable','provider_response_limit'].includes(e.message)?e.message:'provider_unavailable',nextAttemptAt:e.nextAttemptAt??Date.now()+3600000,apiCode:e.apiCode??null,updatedAt:new Date().toISOString()};await atomic(media+'/metadata.json',metadata);console.log('Descriptions remain paused; preserving provider cooldown');}
 }
 for(let batch=1;batch<=200;batch++){
  const before=await read(media+'/metadata.json'),plan=queuePlan(before);
  if(plan.blocked){await state('paused',batch,plan.detail);break;}
  await state('running',batch,'New consoles only: bounded covers and descriptions');
  const code=await run(['scripts/enrich-catalog.mjs','--reviewed-only','--cover-limit='+plan.coverLimit,'--description-limit='+Math.min(20,plan.descriptionLimit)]);
  const after=await read(media+'/metadata.json');
  if(code!==0||after.progress.problem){if(after.progress.problem&&!queuePlan(after).blocked)continue;await state('paused',batch,'Provider cooldown or worker safety pause; existing metadata preserved');break;}
  if(!after.progress.newCovers&&!after.progress.descriptionQueries){await state(indexExit!==0||Object.keys(after.taskPauses??{}).length?'paused':'complete',batch,indexExit!==0?'Available sources processed; index preparation remains pending':'No further exact matches available; unresolved games remain pending');break;}
  if(batch===200)await state('paused',batch,'Safety batch limit reached');
 }
}finally{await lock.close();await unlink(root+'/catalog-enrichment-controller.lock');}
