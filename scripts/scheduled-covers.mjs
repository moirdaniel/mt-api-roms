import {readFile,writeFile,rename,open,unlink,access} from 'node:fs/promises';
import {spawn} from 'node:child_process';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='.local/catalog-media',lockPath='.local/catalog-enrichment-controller.lock';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const atomic=async(p,v)=>{await writeFile(p+'.scheduled',JSON.stringify(v),{mode:0o600});await rename(p+'.scheduled',p);};
const run=script=>new Promise((resolve,reject)=>{const p=spawn(process.execPath,script,{stdio:'inherit',env:{...process.env,APIROMS_ARTWORK_LOCAL_ROOT:'/home/dmoir/aurora-artwork-worker/output/real-catalog',APIROMS_COVER_BUDGET_BYTES:'2147483648',APIROMS_RESERVE_BYTES:'2147483648'}});p.once('error',reject);p.once('close',code=>code===0?resolve():reject(Error('Worker exit '+code)));});
for(const p of [lockPath,'.local/catalog-enrichment.lock']){try{await access(p);console.log('Skipped: metadata worker active');process.exit(0);}catch(e){if(e.code!=='ENOENT')throw e;}}
// Refresh only trusted indices; failures retain the previous usable index.
await run(['scripts/refresh-cover-indices-safe.mjs']);
let lock;try{lock=await open(lockPath,'wx',0o600);}catch(e){if(e.code==='EEXIST'){console.log('Skipped: controller started');process.exit(0);}throw e;}
await lock.writeFile(String(process.pid));
const before=await read(root+'/manifest.json');let phase='running',problem=null;
try{
 for(let batch=1;batch<=100;batch++){
  const metadata=await read(root+'/metadata.json');
  if(metadata.taskPauses?.covers){phase='paused';problem=metadata.taskPauses.covers.problem;break;}
  await atomic(root+'/queue.json',{phase:'running',batch,detail:'Portadas automaticas del Acer',updatedAt:new Date().toISOString()});
  await run(['scripts/enrich-catalog.mjs','--cover-limit=12','--description-limit=0']);
  const after=await read(root+'/metadata.json');
  if(after.progress?.problem){phase='paused';problem=after.progress.problem;break;}
  if(!after.progress?.newCovers){phase='complete';break;}
 }
}catch(e){phase='paused';problem=e.message;process.exitCode=1;}
finally{
 const manifest=await read(root+'/manifest.json'),plan=await read('.local/nas-import-plan.json');const covered=new Set(manifest.items.map(x=>x.alias)),platforms=new Map();
 for(const c of plan.candidates){if(!platforms.has(c.platformCandidate))platforms.set(c.platformCandidate,{name:c.platformCandidate,total:0,covered:0,pending:[]});const p=platforms.get(c.platformCandidate);p.total++;if(covered.has(c.legacyId))p.covered++;else p.pending.push({id:c.legacyId,filename:c.filename});}
 const report={updatedAt:new Date().toISOString(),phase,problem,total:manifest.items.length,newCovers:manifest.items.length-before.items.length,intervalHours:12,platforms:[...platforms.values()]};
 await atomic(root+'/scheduled-covers.json',report);
 await atomic(root+'/queue.json',{phase,batch:0,detail:problem??'Revision automatica terminada; pendientes disponibles en el catalogo',updatedAt:report.updatedAt});
 await lock.close();await unlink(lockPath);console.log(JSON.stringify({phase,problem,covers:report.total,newCovers:report.newCovers}));
}
