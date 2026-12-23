import {readFile,writeFile,mkdir,open,rename,unlink} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {parseConsoleSources,planDriveSources,rcloneArgs} from '../dist/downloads/drive-sources.js';
import {RETRO_SYSTEMS} from '../web/retro-systems.mjs';

if(process.cwd()!=='/home/dmoir/apiroms-server'||!['plan','apply'].includes(process.argv[2]))throw Error('Acer only: plan|apply');
const batch=process.argv[3]??'lynx-jaguar';if(!['lynx-jaguar','computers'].includes(batch))throw Error('Unknown reviewed batch');
const selected=batch==='computers'?['c64','amstradcpc']:['atarilynx','atarijaguar'];
const base='/home/dmoir/apiroms-data',dir=base+'/reviews/'+(batch==='computers'?'computer':'lynx-jaguar')+'-sources',settingsPath=base+'/secrets/console-sources.json',sourcePath=base+'/catalog-media/drive-sources.json';
const read=async p=>JSON.parse(await readFile(p,'utf8')),hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex'),run=promisify(execFile);
await mkdir(dir,{recursive:true,mode:0o700});
const settings=parseConsoleSources(await read(settingsPath)),sources=await read(sourcePath),snapshot=await read(base+'/nas-real.json');
if(process.argv[2]==='plan'){
 const key=(await readFile(base+'/secrets/api-device-key','utf8')).trim();
 const get=async path=>{const r=await fetch('http://100.84.14.87:18861'+path,{headers:{Authorization:'Bearer '+key}});if(!r.ok)throw Error('API HTTP '+r.status);return r.json();};
 const summary=await get('/api/v1/catalog/summary'),consoles=[],additions=[],counts=[];
 for(const system of RETRO_SYSTEMS.filter(s=>selected.includes(s.key))){
  const platforms=summary.platforms.filter(p=>system.pattern.test(p.name));if(platforms.length!==1)throw Error('Ambiguous platform '+system.key);
  const libraries=[...new Set(snapshot.filter(r=>system.pattern.test(r.library)).map(r=>r.libraryId))];if(libraries.length!==1)throw Error('Ambiguous library '+system.key);
  const libraryId=libraries[0];if(settings.consoles.some(c=>c.key===system.key||c.libraryId===libraryId))throw Error('Already configured: '+system.key);
  const names=[...new Set([system.name,system.key,...snapshot.filter(r=>r.libraryId===libraryId).map(r=>r.library),system.name.replace('Atari ',''),...(system.key==='atarilynx'?['Atari Linx','atarilinx','Linx']:[])])],query="mimeType = 'application/vnd.google-apps.folder' and trashed = false and ("+names.map(n=>"name = '"+n.replaceAll('\\','\\\\').replaceAll("'","\\'")+"'").join(' or ')+')';
  const result=await run('docker',['exec','apiroms-server-api-1','rclone','backend','query','cloud:',query,'--config','/private/rclone/rclone.conf','--drive-scope','drive.readonly','--tpslimit','1','--retries','1','--low-level-retries','1'],{timeout:90000,maxBuffer:2*1024*1024});
  const folders=JSON.parse(result.stdout),roots=[],found=new Map();
  for(const folder of folders){
   if(!system.pattern.test(folder.name)&&folder.name!==system.key)throw Error('Unexpected folder');if(!/^[A-Za-z0-9_-]+$/.test(folder.id))throw Error('Invalid folder id');
   const root={remote:'cloud',rootFolderId:folder.id,path:'',recursive:true},config={key:system.key,enabled:true,libraryId,roots:[root]};
   const listing=await run('docker',['exec','apiroms-server-api-1','rclone',...rcloneArgs('list',root,'/private/rclone/rclone.conf')],{timeout:120000,maxBuffer:12*1024*1024});
   const files=JSON.parse(listing.stdout).filter(f=>system.formats.includes(String(f.Path).split('.').at(-1).toLowerCase())&&!/(?:^|[\/\s\[])BIOS(?:[\]\s._-]|$)/i.test(f.Path));
   const plan=planDriveSources(config,root,files,snapshot,'00000000-0000-4000-8000-000000000001');
   if(plan.sources.length){roots.push(root);for(const source of plan.sources)found.set(source.artifactId,source);}
   counts.push({key:system.key,listed:files.length,matched:plan.sources.length});
  }
  if(!found.size)throw Error('No exact sources: '+system.key);
  for(const source of [...found.values()].slice(0,2)){const file=await get('/api/v1/catalog/'+source.artifactId);if(file.platform.id!==platforms[0].id||file.byteSize!==source.byteSize)throw Error('Identity mismatch');}
  consoles.push({key:system.key,enabled:true,libraryId,roots});additions.push(...found.values());
 }
 const plan={settingsHash:hash(settings),sourcesHash:hash(sources),snapshotHash:hash(snapshot),consoles,sources:additions,counts};
 await writeFile(dir+'/plan.json',JSON.stringify(plan),{mode:0o600});console.log(JSON.stringify({mode:'plan',counts,matched:additions.length,romWrites:0}));
}else{
 const lock=await open(base+'/drive-discovery.lock','wx',0o600);
 try{
  const plan=await read(dir+'/plan.json');if(hash(settings)!==plan.settingsHash||hash(sources)!==plan.sourcesHash||hash(snapshot)!==plan.snapshotHash||hash(await read(settingsPath))!==plan.settingsHash||hash(await read(sourcePath))!==plan.sourcesHash)throw Error('State changed; replan');
  const merged=parseConsoleSources({...settings,consoles:[...settings.consoles,...plan.consoles]}),ids=new Set(sources.map(s=>s.artifactId));if(plan.sources.some(s=>ids.has(s.artifactId)))throw Error('Repeated source');
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  await writeFile(dir+'/settings-before-'+stamp+'.json',JSON.stringify(settings),{mode:0o600,flag:'wx'});await writeFile(dir+'/sources-before-'+stamp+'.json',JSON.stringify(sources),{mode:0o600,flag:'wx'});
  await writeFile(sourcePath+'.lynx-next',JSON.stringify([...sources,...plan.sources]),{mode:0o600});await writeFile(settingsPath+'.lynx-next',JSON.stringify(merged),{mode:0o600});
  await rename(sourcePath+'.lynx-next',sourcePath);
  try{await rename(settingsPath+'.lynx-next',settingsPath);}catch(e){await writeFile(sourcePath+'.lynx-rollback',JSON.stringify(sources),{mode:0o600});await rename(sourcePath+'.lynx-rollback',sourcePath);throw e;}
  console.log(JSON.stringify({mode:'apply',counts:plan.counts,added:plan.sources.length,romWrites:0,backups:dir}));
 }finally{await lock.close();await unlink(base+'/drive-discovery.lock');}
}
