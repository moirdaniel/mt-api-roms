import {readFile,writeFile,rename,mkdir,open,unlink} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {MongoClient} from 'mongodb';
import {configuration} from '../dist/config.js';
import {importPlan,importId} from '../dist/adapters/nas-import.js';
import {planNasSnapshot} from '../dist/adapters/nas-snapshot.js';
import {legacyAlias} from '../dist/domain.js';
import {parseConsoleSources,rcloneArgs,validateDriveSource} from '../dist/downloads/drive-sources.js';
import {driveListing} from '../dist/downloads/rclone-reader.js';
import {consoles,eligibleFile} from './lib/reviewed-console-policy.mjs';
const exec=promisify(execFile),root='/scan-data',mode=process.argv[2];
if(process.env.DISCOVERY_DATA_ROOT!==root||!['plan','refine','apply','verify'].includes(mode))throw Error('Expected isolated Acer mount and explicit mode');
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const atomic=async(p,v)=>{await writeFile(p+'.review-next',JSON.stringify(v),{mode:0o600});await rename(p+'.review-next',p);};
const dir=root+'/reviews/new-consoles-2026-12-09',planFile=dir+'/plan.json';
await mkdir(dir,{recursive:true,mode:0o700});
const lockPath=root+'/drive-discovery.lock',lock=await open(lockPath,'wx',0o600);
const cfg=await configuration(),client=new MongoClient(cfg.uri,{maxPoolSize:2});
const snapshotPath=root+'/nas-real.json',settingsPath=root+'/secrets/console-sources.json',manifestPath=root+'/catalog-media/drive-sources.json';
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
async function inventory(db,ids){const result={};for(const name of ['platforms','games','releases','variants','artifacts','legacyAliases','artifactParts','transferJobs','sourceAccounts','sourceLocations','catalogEdits']){
 const docs=await db.collection(name).find({ownerId:cfg.ownerId,...(ids?{_id:{$in:ids[name]}}:{})}).sort({_id:1}).toArray();result[name]={ids:docs.map(d=>d._id),hash:hash(docs)};
}return result;}
try{
 await client.connect();const db=client.db(cfg.dbName);
 if(await db.collection('transferJobs').countDocuments({state:{$in:['queued','downloading','verifying']}}))throw Error('Active transfers; retry later');
 const snapshot=await read(snapshotPath),settings=parseConsoleSources(await read(settingsPath)),manifest=await read(manifestPath);
 if(mode==='plan'){
  const review=await read(root+'/reviews/drive-consoles-before-import.json'),records=[],sources=[],configs=[],rows=[],seenIds=new Set(snapshot.map(r=>r.fileId));
  for(const c of consoles){
   if(!review.newCandidates.some(r=>r.path===c.path))throw Error('Unreviewed folder '+c.path);
   const parts=c.path.split('/'),folderName=parts.pop();
   const args=rcloneArgs('list',{remote:'cloud',rootFolderId:'root',path:parts.join('/'),recursive:false},process.env.RCLONE_CONFIG_FILE).filter(a=>a!=='--files-only');args.push('--dirs-only');
   const {stdout}=await exec('rclone',args,{timeout:90000,maxBuffer:1048576});
   const matches=JSON.parse(stdout).filter(f=>f.Name===folderName);
   if(matches.length!==1||!matches[0].IsDir||!matches[0].ID)throw Error('Missing or ambiguous Drive folder '+c.path);
   const folder=matches[0];
   const driveRoot={remote:'cloud',rootFolderId:folder.ID,path:'',recursive:true},libraryId='drive-'+c.key;
   if(settings.consoles.some(v=>v.key===c.key||v.libraryId===libraryId||v.roots.some(r=>r.rootFolderId===folder.ID)))throw Error('Already configured '+c.key);
   const files=await driveListing(driveRoot,process.env.RCLONE_CONFIG_FILE),counts=new Map();
   for(const f of files)counts.set(f.Path,(counts.get(f.Path)??0)+1);
   const row={key:c.key,name:c.name,path:c.path,folderId:folder.ID,listed:files.length,accepted:0,excluded:0,pending:0,existing:0};
   for(const f of files){
    if(!eligibleFile(f,c)){row.excluded++;continue;}
    if(seenIds.has(f.ID)){row.existing++;continue;}
    if(counts.get(f.Path)!==1||!Number.isSafeInteger(f.Size)||f.Size<1){row.pending++;continue;}
    try{
     const source=validateDriveSource({provider:'gdrive',artifactId:importId(cfg.ownerId,'artifacts',legacyAlias(libraryId,f.ID)),consoleKey:c.key,remote:'cloud',rootFolderId:folder.ID,fileId:f.ID,path:f.Path,byteSize:f.Size,md5:f.Hashes?.md5??f.Hashes?.MD5});
     records.push({library:c.name,libraryId,fileId:f.ID,path:f.Path,extension:f.Name.split('.').at(-1).toLowerCase(),name:f.Name,bytes:f.Size});sources.push(source);seenIds.add(f.ID);row.accepted++;
    }catch{row.pending++;}
   }
   configs.push({key:c.key,enabled:true,libraryId,roots:[driveRoot]});rows.push(row);console.log(JSON.stringify(row));
  }
  const plan={at:new Date().toISOString(),snapshotHash:hash(snapshot),settingsHash:hash(settings),manifestHash:hash(manifest),records,sources,configs,rows,pendingFolders:review.newCandidates.filter(r=>!consoles.some(c=>c.path===r.path)).map(r=>({path:r.path,files:r.files,formats:r.formats}))};
  const check=planNasSnapshot([...snapshot,...records]);if(check.duplicates)throw Error('Duplicate source identities');
  await atomic(planFile,plan);console.log(JSON.stringify({planned:records.length,consoles:rows.length,excluded:rows.reduce((n,r)=>n+r.excluded,0),pending:rows.reduce((n,r)=>n+r.pending,0)}));
 }else if(mode==='refine'){
  const plan=await read(planFile),seen=new Map(),duplicates=[],kept=new Set();
  for(const s of plan.sources){const key=s.consoleKey+':'+s.byteSize+':'+s.md5;
   if(seen.has(key)){duplicates.push({fileId:s.fileId,consoleKey:s.consoleKey,path:s.path,duplicateOf:seen.get(key)});}
   else{seen.set(key,s.fileId);kept.add(s.fileId);}
  }
  plan.duplicateContent=duplicates;
  plan.sources=plan.sources.filter(s=>kept.has(s.fileId));plan.records=plan.records.filter(r=>kept.has(r.fileId));
  for(const row of plan.rows){row.duplicateContent=duplicates.filter(d=>d.consoleKey===row.key).length;row.accepted=plan.sources.filter(s=>s.consoleKey===row.key).length;}
  await atomic(planFile,plan);console.log(JSON.stringify({accepted:plan.records.length,duplicateContentPending:duplicates.length,consoles:plan.rows.length}));
 }else{
  const plan=await read(planFile),beforeFile=dir+'/protected-before.json';
  if(mode==='apply'){
   if(hash(snapshot)!==plan.snapshotHash||hash(settings)!==plan.settingsHash||hash(manifest)!==plan.manifestHash)throw Error('State changed since planning');
   const before=await inventory(db);await writeFile(beforeFile,JSON.stringify(before),{flag:'wx',mode:0o600});
   for(const [name,value] of [['nas-real.json',snapshot],['console-sources.json',settings],['drive-sources.json',manifest]])await writeFile(dir+'/before-'+name,JSON.stringify(value),{flag:'wx',mode:0o600});
   const imported=importPlan(plan.records,cfg.ownerId),platforms=await db.collection('platforms').find({ownerId:cfg.ownerId}).toArray();
   const remaps=[];
   for(const c of consoles){
    const generated=importId(cfg.ownerId,'platforms','drive-'+c.key),matching=platforms.filter(p=>normalize(p.name)===normalize(c.name));
    if(matching.length>1)throw Error('Ambiguous platform '+c.name);
    if(matching.length){
     imported.docs.get('platforms').delete(generated);
     for(const r of imported.docs.get('releases').values())if(r.platformId===generated)r.platformId=matching[0]._id;
     remaps.push({key:c.key,id:matching[0]._id});
    }else{const p=imported.docs.get('platforms').get(generated);if(p){p.manufacturer=c.manufacturer;p.extensions=c.formats;}}
   }
   // Full identity preflight, then insert-only upserts. Existing editorial data stays intact.
   for(const [name,docs] of imported.docs)for(const row of docs.values()){
    const old=await db.collection(name).findOne({_id:row._id});if(old&&old.ownerId!==cfg.ownerId)throw Error('Owner conflict');
    if(name==='legacyAliases'){const alias=await db.collection(name).findOne({ownerId:cfg.ownerId,namespace:row.namespace,value:row.value});if(alias&&alias.entityId!==row.entityId)throw Error('Alias conflict');}
   }
   let inserted=0;for(const name of ['platforms','variants','artifacts','legacyAliases','releases','games']){
    const docs=[...imported.docs.get(name)?.values()??[]];for(let i=0;i<docs.length;i+=200){const r=await db.collection(name).bulkWrite(docs.slice(i,i+200).map(row=>({updateOne:{filter:{_id:row._id,ownerId:cfg.ownerId},update:{$setOnInsert:row},upsert:true}})),{ordered:true});inserted+=r.upsertedCount;}
   }
   const merged=[...snapshot,...plan.records];
   await atomic(snapshotPath,merged);await atomic(root+'/nas-import-plan.json',planNasSnapshot(merged));
   await atomic(manifestPath,[...manifest,...plan.sources]);
   await atomic(settingsPath,parseConsoleSources({version:1,consoles:[...settings.consoles,...plan.configs]}));
   await atomic(dir+'/applied.json',{at:new Date().toISOString(),inserted,artifacts:plan.records.length,remaps,rows:plan.rows,pendingFolders:plan.pendingFolders});
  }
  const before=await read(beforeFile),after=await inventory(db,Object.fromEntries(Object.entries(before).map(([k,v])=>[k,v.ids])));
  for(const [name,value] of Object.entries(before))if(value.hash!==after[name].hash)throw Error('Protected state changed: '+name);
  const all=await read(snapshotPath),allSources=await read(manifestPath),allSettings=parseConsoleSources(await read(settingsPath));
  if(planNasSnapshot(all).duplicates||new Set(allSources.map(s=>s.artifactId)).size!==allSources.length)throw Error('Duplicate identities');
  for(const source of plan.sources){
   const matches=all.filter(r=>r.fileId===source.fileId);if(matches.length!==1)throw Error('Duplicate/missing Drive identity');
   if(!allSettings.consoles.some(c=>c.key===source.consoleKey&&c.roots.some(r=>r.rootFolderId===source.rootFolderId)))throw Error('Unconfigured source');
   if(!await db.collection('artifacts').findOne({_id:source.artifactId,ownerId:cfg.ownerId}))throw Error('Missing artifact');
  }
  console.log(JSON.stringify({mode,protectedUnchanged:true,artifacts:plan.records.length,duplicateIdentities:0,romWrites:0}));
 }
}finally{await client.close();await lock.close();await unlink(lockPath);}
