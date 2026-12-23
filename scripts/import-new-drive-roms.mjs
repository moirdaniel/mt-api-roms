import {readFile,writeFile,rename,mkdir,open,unlink} from 'node:fs/promises';import {createHash} from 'node:crypto';import {MongoClient} from 'mongodb';
import {configuration} from '../dist/config.js';import {applyImport,importId} from '../dist/adapters/nas-import.js';import {planNasSnapshot} from '../dist/adapters/nas-snapshot.js';
import {discoverDriveRows} from '../dist/adapters/drive-discovery.js';import {driveListing} from '../dist/downloads/rclone-reader.js';import {parseConsoleSources} from '../dist/downloads/drive-sources.js';import {reviewPsxDuplicates} from './lib/review-new-roms.mjs';
if(process.env.DISCOVERY_DATA_ROOT!=='/scan-data'||!['plan','apply'].includes(process.argv[2]))throw Error('Isolated Acer import required');
const root='/scan-data',dir=root+'/reviews/new-roms-20261214',mode=process.argv[2],read=async p=>JSON.parse(await readFile(p,'utf8')),hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex'),atomic=async(p,v)=>{await writeFile(p+'.import-next',JSON.stringify(v),{mode:0o600});await rename(p+'.import-next',p);};
await mkdir(dir,{recursive:true,mode:0o700});const lock=await open(root+'/drive-discovery.lock','wx',0o600);const cfg=await configuration(),client=new MongoClient(cfg.uri,{maxPoolSize:2});
try{const snapshot=await read(root+'/nas-real.json'),settings=parseConsoleSources(await read(root+'/secrets/console-sources.json')),sources=await read(root+'/catalog-media/drive-sources.json');
 if(mode==='plan'){
  const records=[],locations=new Map(),rows=[];
  for(const c of settings.consoles.filter(c=>c.enabled)){const row={key:c.key,added:0,review:0,errors:0};for(const driveRoot of c.roots){try{const files=await driveListing(driveRoot,process.env.RCLONE_CONFIG_FILE),r=discoverDriveRows(c,driveRoot,files,[...snapshot,...records],[...sources,...locations.values()],cfg.ownerId,1000-records.length);records.push(...r.records);for(const s of r.sources)if(r.records.some(x=>x.fileId===s.fileId))locations.set(s.artifactId,s);row.added+=r.records.length;row.review+=r.review;}catch{row.errors++;}}rows.push(row);}
  const reviewed=reviewPsxDuplicates(records,[...locations.values()],sources),acceptedIds=new Set(reviewed.accepted.map(r=>r.libraryId+'/'+r.fileId));
  const acceptedSources=[...locations.values()].filter(s=>reviewed.accepted.some(r=>r.fileId===s.fileId));
  const merged=planNasSnapshot([...snapshot,...reviewed.accepted]);if(merged.duplicates)throw Error('Duplicate identities in proposed catalog');
  const plan={at:new Date().toISOString(),snapshotHash:hash(snapshot),sourcesHash:hash(sources),settingsHash:hash(settings),records:reviewed.accepted,sources:acceptedSources,duplicates:reviewed.pending,rows};
  await atomic(dir+'/plan.json',plan);console.log(JSON.stringify({added:plan.records.length,pendingDuplicates:plan.duplicates,consoles:rows.filter(r=>r.added||r.review||r.errors)}));
 }else{
  const plan=await read(dir+'/plan.json');if(hash(snapshot)!==plan.snapshotHash||hash(sources)!==plan.sourcesHash||hash(settings)!==plan.settingsHash)throw Error('Source state changed; replan');
  await client.connect();const db=client.db(cfg.dbName);if(await db.collection('transferJobs').countDocuments({ownerId:cfg.ownerId,state:{$in:['queued','downloading','verifying']}}))throw Error('Active download; defer import');
  const names=['platforms','games','releases','variants','artifacts','legacyAliases','artifactParts','catalogEdits','transferJobs','sourceAccounts','sourceLocations'],protectedRows={};
  async function inventory(name,ids){const digest=createHash('sha256'),identities=[];for await(const row of db.collection(name).find({ownerId:cfg.ownerId,...(ids?{_id:{$in:ids}}:{})}).sort({_id:1})){digest.update(JSON.stringify(row)+'\n');identities.push(row._id);}return {ids:identities,hash:digest.digest('hex')};}
  for(const name of names)protectedRows[name]=await inventory(name);
  await writeFile(dir+'/before-snapshot.json',JSON.stringify(snapshot),{flag:'wx',mode:0o600});await writeFile(dir+'/before-sources.json',JSON.stringify(sources),{flag:'wx',mode:0o600});await writeFile(dir+'/before-inventory.json',JSON.stringify(protectedRows),{flag:'wx',mode:0o600});
  const result=await applyImport(db,plan.records,cfg.ownerId);for(const name of names){const after=await inventory(name,protectedRows[name].ids);if(after.hash!==protectedRows[name].hash)throw Error('Protected catalog changed: '+name);}
  const merged=[...snapshot,...plan.records],manifest=new Map(sources.map(s=>[s.artifactId,s]));for(const s of plan.sources)if(!manifest.has(s.artifactId))manifest.set(s.artifactId,s);
  await atomic(root+'/nas-real.json',merged);await atomic(root+'/nas-import-plan.json',planNasSnapshot(merged));await atomic(root+'/catalog-media/drive-sources.json',[...manifest.values()]);
  let recent=[];try{recent=await read(root+'/catalog-media/discovered.json');}catch(e){if(e.code!=='ENOENT')throw e;}
  const newIds=planNasSnapshot(plan.records).candidates.map(c=>importId(cfg.ownerId,'artifacts',c.legacyId));await atomic(root+'/catalog-media/discovered.json',[...new Set([...newIds,...recent])].slice(0,1000));
  const report={at:new Date().toISOString(),added:plan.records.length,pendingDuplicates:plan.duplicates.length,protectedCollectionsVerified:names.length,result,consoles:plan.rows.filter(x=>x.added).map(x=>({key:x.key,added:plan.records.filter(r=>plan.sources.some(s=>s.fileId===r.fileId&&s.consoleKey===x.key)).length})),romWrites:0};
  await atomic(dir+'/result.json',report);console.log(JSON.stringify(report));
 }
}finally{await client.close();await lock.close();await unlink(root+'/drive-discovery.lock');}
