import {readFile,writeFile,rename,open,unlink,mkdir} from 'node:fs/promises';
import {parseConsoleSources,validateDriveSource,type DriveSource} from './downloads/drive-sources.js';
import {driveListing} from './downloads/rclone-reader.js';
import {readRomLinks,saveRomLinkBatch,sourceInsideRoot,inspectDriveListing,type RomLink} from './catalog/rom-links.js';

const root=process.env.DISCOVERY_DATA_ROOT;
if(root!=='/scan-data')throw Error('Verification requires isolated Acer data mount');
const read=async(p:string)=>JSON.parse(await readFile(p,'utf8'));
const linkRoot=root+'/provider-settings',reportPath=root+'/catalog-media/availability-scan.json';
await mkdir(linkRoot,{recursive:true});
const lock=await open(root+'/availability-scan.lock','wx',0o600);
const report={version:1,phase:'running',startedAt:new Date().toISOString(),updatedAt:'',remoteWrites:0,romBytesRead:0,consoles:[] as {key:string;phase:string;roots:number;checked:number;available:number;missing:number;offline:number;unknown:number;deferred:number}[]};
const publish=async()=>{report.updatedAt=new Date().toISOString();await writeFile(reportPath+'.next',JSON.stringify(report),{mode:0o600});await rename(reportPath+'.next',reportPath);};
try{
 const settings=parseConsoleSources(await read(process.env.CONSOLE_SOURCES_FILE!));
 let sources=(await read(root+'/catalog-media/drive-sources.json') as unknown[]).map(validateDriveSource);
 const initial=await readRomLinks(linkRoot);
 for(const item of Object.values(initial.items))if(item.source)sources=[...sources.filter(s=>s.artifactId!==item.source!.artifactId),item.source];
 const rank={available:4,unknown:3,offline:2,missing:1};
 await publish();
 for(const c of settings.consoles){
  const row={key:c.key,phase:c.enabled?'running':'disabled',roots:0,checked:0,available:0,missing:0,offline:0,unknown:0,deferred:0};report.consoles.push(row);await publish();
  if(!c.enabled)continue;
  const observations:Record<string,RomLink>={};
  const observe=(s:DriveSource,item:RomLink)=>{if(!observations[s.artifactId]||rank[item.state]>rank[observations[s.artifactId].state])observations[s.artifactId]=item;};
  const owned=sources.filter(s=>s.consoleKey===c.key);
  for(const driveRoot of c.roots){
   const relevant=owned.filter(s=>sourceInsideRoot(s,driveRoot));if(!relevant.length)continue;
   const before=await readRomLinks(linkRoot);const updates:Record<string,RomLink>={};
   let files:unknown;
   try{files=await driveListing(driveRoot,process.env.RCLONE_CONFIG_FILE!);
    // Validate the complete listing before using a reduced per-ID lookup.
    inspectDriveListing(relevant[0],driveRoot,files,relevant[0].path.split('.').at(-1)!);
   }catch{files=null;}
   const checkedAt=new Date().toISOString();
   const byId=files===null?null:new Map((files as {ID:string}[]).map(f=>[f.ID,f]));
   for(const source of relevant){
    const current=before.items[source.artifactId]?.source;
    if(current&&JSON.stringify(current)!==JSON.stringify(source)){row.deferred++;continue;}
    const result=byId?inspectDriveListing(source,driveRoot,byId.has(source.fileId)?[byId.get(source.fileId)]:[],source.path.split('.').at(-1)!):{state:'offline' as const,reason:'provider_or_access_unavailable',source};
    const item:RomLink={state:result.state,reason:result.reason,checkedAt,source:result.source??source};observe(source,item);updates[source.artifactId]=observations[source.artifactId];
   }
   if(Object.keys(updates).length&&!await saveRomLinkBatch(linkRoot,updates,before.revision))row.deferred+=Object.keys(updates).length;
   row.roots++;await publish();await new Promise(r=>setTimeout(r,2000));
  }
  row.checked=Object.keys(observations).length;
  for(const item of Object.values(observations))row[item.state]++;
  row.unknown+=owned.filter(s=>!observations[s.artifactId]).length;
  row.phase=row.deferred?'review':row.offline?'partial':'complete';await publish();
  console.log(JSON.stringify(row));
 }
 report.phase=report.consoles.some(c=>c.phase==='partial'||c.phase==='review')?'partial':'complete';await publish();
}catch{report.phase='failed';await publish();process.exitCode=1;console.error('Verification failed safely; catalog and originals preserved');}
finally{await lock.close();await unlink(root+'/availability-scan.lock');}
