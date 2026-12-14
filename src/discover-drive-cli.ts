import {readFile,writeFile,rename,open,unlink,stat} from 'node:fs/promises';
import {MongoClient} from 'mongodb';
import {configuration} from './config.js';
import {applyImport,importId} from './adapters/nas-import.js';
import {legacyAlias} from './domain.js';
import {planNasSnapshot} from './adapters/nas-snapshot.js';
import {discoverDriveRows,type DiscoveryRecord} from './adapters/drive-discovery.js';
import {parseConsoleSources,validateDriveSource,type DriveSource} from './downloads/drive-sources.js';
import {driveListing} from './downloads/rclone-reader.js';
const root=process.env.DISCOVERY_DATA_ROOT;if(root!=='/scan-data')throw Error('Discovery requires isolated Acer data mount');
const config=await configuration(),client=new MongoClient(config.uri,{maxPoolSize:2});
const lockPath=root+'/drive-discovery.lock',lock=await open(lockPath,'wx',0o600);await lock.writeFile(String(process.pid));
const read=async(path:string,max=32*1024*1024)=>{if((await stat(path)).size>max)throw Error('Discovery input too large');return JSON.parse(await readFile(path,'utf8'));};
const atomic=async(path:string,data:unknown)=>{await writeFile(path+'.scan-next',JSON.stringify(data),{mode:0o600});await rename(path+'.scan-next',path);};
const consoles:{key:string;phase:string;listed:number;added:number;existing:number;skipped:number;review:number;deferred:number}[]=[];
let phase='scanning',added=0;const startedAt=new Date().toISOString();
const publish=()=>atomic(root+'/catalog-media/scan.json',{version:1,phase,startedAt,updatedAt:new Date().toISOString(),intervalHours:2,added,consoles});
try{
 const settings=parseConsoleSources(await read(process.env.CONSOLE_SOURCES_FILE!,65536));
 const snapshot=await read(root+'/nas-real.json') as DiscoveryRecord[];planNasSnapshot(snapshot);
 let previous=await read(process.env.GDRIVE_MANIFEST_FILE!) as DriveSource[];
 try{previous=await read(root+'/catalog-media/drive-sources.json');}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
 previous=previous.map(validateDriveSource);const manifest=new Map(previous.map(s=>[s.artifactId,s])),newRecords:DiscoveryRecord[]=[];
 await publish();
 for(const c of settings.consoles.filter(c=>c.enabled)){
  const row={key:c.key,phase:'scanning',listed:0,added:0,existing:0,skipped:0,review:0,deferred:0};consoles.push(row);await publish();
  for(const driveRoot of c.roots){try{
   const files=await driveListing(driveRoot,process.env.RCLONE_CONFIG_FILE!);row.listed+=files.length;
   const remaining=Math.max(0,Math.min(50-row.added,200-added,15000-planNasSnapshot([...snapshot,...newRecords]).candidates.length));
   const result=discoverDriveRows(c,driveRoot,files,[...snapshot,...newRecords],[...manifest.values()],config.ownerId,remaining);
   newRecords.push(...result.records);for(const s of result.sources)if(!manifest.has(s.artifactId))manifest.set(s.artifactId,s);
   row.added+=result.records.length;added+=result.records.length;row.existing+=result.existing;row.skipped+=result.skipped;row.review+=result.review;row.deferred+=result.deferred;
  }catch{row.phase='provider_unavailable';}await publish();}
  if(row.phase==='scanning')row.phase='scanned';await publish();
 }
 phase='importing';await publish();
 await client.connect();const result=await applyImport(client.db(config.dbName),newRecords,config.ownerId);
 const merged=[...snapshot,...newRecords];
 // Publish only after import; reruns repair partial publication with stable IDs.
 await atomic(root+'/nas-real.json',merged);
 await atomic(root+'/nas-import-plan.json',planNasSnapshot(merged));
 await atomic(root+'/catalog-media/drive-sources.json',[...manifest.values()]);
 if(newRecords.length){let recent:string[]=[];try{recent=await read(root+'/catalog-media/discovered.json',131072);}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
  const ids=newRecords.map(r=>importId(config.ownerId,'artifacts',legacyAlias(r.libraryId,r.fileId)));await atomic(root+'/catalog-media/discovered.json',[...new Set([...ids,...recent])].slice(0,1000));
 }
 phase=consoles.some(c=>c.phase==='provider_unavailable')?'partial':'complete';await publish();
 console.log(JSON.stringify({phase,added,inserted:result.inserted,consoles,remoteWrites:0,romsRead:0}));
}catch{phase='failed';await publish();process.exitCode=1;console.error('Drive discovery failed safely; inspect private configuration on Acer');}
finally{await client.close();await lock.close();await unlink(lockPath);}
