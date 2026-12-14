import {readFile,writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {configuration} from '../dist/config.js';
import {rcloneArgs,verifyDriveStat} from '../dist/downloads/drive-sources.js';
const exec=promisify(execFile),dir='/scan-data/reviews/new-consoles-2026-12-09';
if(process.env.DISCOVERY_DATA_ROOT!=='/scan-data')throw Error('Acer review mount required');
const plan=JSON.parse(await readFile(dir+'/plan.json','utf8')),cfg=await configuration();
const request=async path=>{const r=await fetch('http://api:8080'+path,{headers:{authorization:'Bearer '+cfg.deviceKey},signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Catalog HTTP '+r.status);return r.json();};
const summary=await request('/api/v1/catalog/summary'),grouped=await request('/api/v1/catalog/grouped?page=1&limit=24'),rows=[];
if(grouped.files!==summary.total)throw Error('Grouped catalog omits records');
for(const row of plan.rows){
 const platforms=summary.platforms.filter(p=>p.name===row.name);if(platforms.length!==1)throw Error('Missing/duplicate API platform '+row.name);
 if(platforms[0].count!==row.accepted)throw Error('Unexpected platform count '+row.key);
 const source=plan.sources.find(s=>s.consoleKey===row.key);if(!source)throw Error('No sample '+row.key);
 const {stdout}=await exec('rclone',rcloneArgs('stat',source,process.env.RCLONE_CONFIG_FILE),{timeout:90000,maxBuffer:1048576});verifyDriveStat(JSON.parse(stdout),source);
 const detail=await request('/api/v1/catalog/'+source.artifactId);if(detail.id!==source.artifactId)throw Error('Wrong detail identity');
 const result={key:row.key,name:row.name,imported:row.accepted,excluded:row.excluded,duplicateContent:row.duplicateContent,drivePathVerified:true,apiDetailVerified:true};rows.push(result);console.log(JSON.stringify(result));
}
const result={at:new Date().toISOString(),total:summary.total,added:plan.records.length,rows,pendingFolders:plan.pendingFolders,pendingFiles:plan.pendingFiles,duplicateContentPending:plan.duplicateContent,contentDownloaded:false,groupedFiles:grouped.files};
await writeFile(dir+'/verified.json',JSON.stringify(result,null,2),{mode:0o600});console.log(JSON.stringify({verified:true,total:summary.total,added:plan.records.length,consoles:rows.length}));
