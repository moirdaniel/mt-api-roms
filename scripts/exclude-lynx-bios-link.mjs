import {readFile,writeFile,rename,open,unlink} from 'node:fs/promises';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='/home/dmoir/apiroms-data',file=root+'/catalog-media/drive-sources.json',plan=JSON.parse(await readFile(root+'/reviews/lynx-jaguar-sources/plan.json','utf8'));
const excluded=new Map(plan.sources.filter(s=>s.consoleKey==='atarilynx'&&/(?:^|[\/\s\[])BIOS(?:[\]\s._-]|$)/i.test(s.path)).map(s=>[s.artifactId,s]));
if(excluded.size!==1)throw Error('Unexpected BIOS count; inspect first');
const lock=await open(root+'/drive-discovery.lock','wx',0o600);
try{const before=await readFile(file,'utf8'),sources=JSON.parse(before),removed=sources.filter(s=>excluded.has(s.artifactId));if(removed.length!==1||removed.some(s=>JSON.stringify(s)!==JSON.stringify(excluded.get(s.artifactId))))throw Error('Source changed');await writeFile(root+'/reviews/lynx-jaguar-sources/before-bios-filter-'+Date.now()+'.json',before,{mode:0o600,flag:'wx'});await writeFile(file+'.filter-next',JSON.stringify(sources.filter(s=>!excluded.has(s.artifactId))),{mode:0o600});await rename(file+'.filter-next',file);console.log(JSON.stringify({excludedNewBiosLinks:removed.length,romWrites:0,catalogWrites:0}));}finally{await lock.close();await unlink(root+'/drive-discovery.lock');}
