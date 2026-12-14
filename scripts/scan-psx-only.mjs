import {readFile,writeFile,rename,mkdir,open,unlink} from 'node:fs/promises';import {createHash} from 'node:crypto';import {MongoClient} from 'mongodb';
import {configuration} from '../dist/config.js';import {applyImport} from '../dist/adapters/nas-import.js';import {planNasSnapshot} from '../dist/adapters/nas-snapshot.js';import {discoverDriveRows} from '../dist/adapters/drive-discovery.js';import {driveListing} from '../dist/downloads/rclone-reader.js';import {parseConsoleSources} from '../dist/downloads/drive-sources.js';
if(process.env.DISCOVERY_DATA_ROOT!=='/scan-data')throw Error('Acer mount required');
const root='/scan-data',read=async p=>JSON.parse(await readFile(p,'utf8')),hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const dir=root+'/reviews/psx-scan-2026-12-09';await mkdir(dir,{recursive:true,mode:0o700});
const lock=await open(root+'/drive-discovery.lock','wx',0o600),cfg=await configuration(),client=new MongoClient(cfg.uri,{maxPoolSize:2});
const atomic=async(p,v)=>{await writeFile(p+'.psx-next',JSON.stringify(v),{mode:0o600});await rename(p+'.psx-next',p);};
try{
 const snapshot=await read(root+'/nas-real.json'),sources=await read(root+'/catalog-media/drive-sources.json'),settings=parseConsoleSources(await read(root+'/secrets/console-sources.json'));
 const psxConfig=settings.consoles.find(c=>c.key==='ps1'&&c.enabled);if(!psxConfig)throw Error('PS1 not enabled');
 const settingsHash=hash(settings),verifiedRoot='1rv7QkZ4tdGV1AOGM9TCtSCnWbPwCpbBz';
 if(!psxConfig.roots.some(r=>r.rootFolderId===verifiedRoot))psxConfig.roots.push({remote:'cloud',rootFolderId:verifiedRoot,path:'',recursive:true});parseConsoleSources(settings);
 if(process.argv[2]==='apply'){
  const p=await read(dir+'/plan.json');if(hash(snapshot)!==p.snapshotHash||hash(sources)!==p.sourcesHash||settingsHash!==p.settingsHash)throw Error('Source state changed; replan');
  await writeFile(dir+'/before-settings.json',JSON.stringify(await read(root+'/secrets/console-sources.json')),{flag:'wx',mode:0o600});
  await writeFile(dir+'/before-snapshot.json',JSON.stringify(snapshot),{flag:'wx',mode:0o600});await writeFile(dir+'/before-sources.json',JSON.stringify(sources),{flag:'wx',mode:0o600});
  await client.connect();const result=await applyImport(client.db(cfg.dbName),p.records,cfg.ownerId);
  const merged=[...snapshot,...p.records],manifest=new Map(sources.map(s=>[s.artifactId,s]));for(const s of p.sources)if(!manifest.has(s.artifactId))manifest.set(s.artifactId,s);
  if(planNasSnapshot(merged).duplicates)throw Error('Duplicate identities');
  await atomic(root+'/nas-real.json',merged);await atomic(root+'/nas-import-plan.json',planNasSnapshot(merged));await atomic(root+'/catalog-media/drive-sources.json',[...manifest.values()]);
  await atomic(root+'/secrets/console-sources.json',p.settings);
  await atomic(dir+'/result.json',{at:new Date().toISOString(),added:p.records.length,result,rows:p.rows,metadataQueueStarted:false,coverQueueStarted:false});console.log(JSON.stringify({added:p.records.length,result,romsModified:0,metadataQueueStarted:false,coverQueueStarted:false}));
 }else{
  const records=[],locations=[],rows=[];for(const driveRoot of psxConfig.roots){
   const files=await driveListing(driveRoot,process.env.RCLONE_CONFIG_FILE);
   const result=discoverDriveRows(psxConfig,driveRoot,files,[...snapshot,...records],sources,cfg.ownerId,1000-records.length);
   records.push(...result.records);locations.push(...result.sources);rows.push({rootFolderId:driveRoot.rootFolderId,path:driveRoot.path,listed:files.length,added:result.records.length,existing:result.existing,skipped:result.skipped,review:result.review,deferred:result.deferred});
  }
  const fingerprints=new Set(sources.filter(s=>s.consoleKey==='ps1').map(s=>s.byteSize+':'+s.md5)),keep=new Set(),duplicates=[];
  for(const s of locations){if(!records.some(r=>r.fileId===s.fileId))continue;const k=s.byteSize+':'+s.md5;if(fingerprints.has(k)){duplicates.push(s.fileId);continue;}fingerprints.add(k);keep.add(s.fileId);}
  const accepted=records.filter(r=>keep.has(r.fileId)),acceptedSources=locations.filter(s=>keep.has(s.fileId));
  await atomic(dir+'/plan.json',{at:new Date().toISOString(),snapshotHash:hash(snapshot),sourcesHash:hash(sources),settingsHash,settings,records:accepted,sources:acceptedSources,rows,duplicates});console.log(JSON.stringify({rows,newFiles:accepted.slice(0,20).map(r=>({name:r.name,format:r.extension,bytes:r.bytes})),added:accepted.length,duplicateContentPending:duplicates.length}));
 }
}finally{await client.close();await lock.close();await unlink(root+'/drive-discovery.lock');}
