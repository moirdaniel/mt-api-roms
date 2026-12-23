import {readFile,writeFile,rename} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {chainDecision,unchangedWorkerIsBusy} from './lib/cover-chain.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const path='.local/catalog-media/cover-chain.json';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const save=async v=>{await writeFile(path+'.next',JSON.stringify({...v,updatedAt:new Date().toISOString()}),{mode:0o600});await rename(path+'.next',path);};
const run=file=>new Promise((resolve,reject)=>{const c=spawn(process.execPath,[file],{stdio:'inherit'});c.once('error',reject);c.once('exit',code=>code===0?resolve():reject(Error('child_failed')));});
let prior;try{prior=await read(path);}catch(e){if(e.code!=='ENOENT')throw e;}
if(prior?.phase==='blocked'||prior?.nextAttemptAt>Date.now())process.exit(0);
let totalAdded=0;
try{
 await run('scripts/review-x68000-block.mjs');
 for(let pass=1;pass<=20;pass++){
  await save({phase:'running',pass,totalAdded,nextAttemptAt:null});
  let previousStamp;try{previousStamp=(await read('.local/catalog-media/cover-task.json')).updatedAt;}catch(e){if(e.code!=='ENOENT')throw e;}
  await run('scripts/independent-covers.mjs');
  const task=await read('.local/catalog-media/cover-task.json');
  if(unchangedWorkerIsBusy(previousStamp,task)){await save({phase:'busy',problem:'worker_lock_busy',pass,totalAdded,nextAttemptAt:Date.now()+900000});break;}
  const decision=chainDecision(task,{pass});
  if(['complete','pending'].includes(task.phase))totalAdded+=task.newCovers??0;
  await save({...decision,pass,totalAdded,total:task.total,problem:task.problem??null});
  await run('scripts/report-pending-small-covers.mjs');
  if(!decision.continue)break;
  await new Promise(r=>setTimeout(r,60000));
 }
}catch(e){await save({phase:'blocked',problem:e.message,totalAdded,nextAttemptAt:null});throw e;}
