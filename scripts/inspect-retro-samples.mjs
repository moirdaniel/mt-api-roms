import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {importId} from '../dist/adapters/nas-import.js';
import {legacyAlias} from '../dist/domain.js';
import {RETRO_SYSTEMS,retroForFile} from '../web/retro-systems.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='/home/dmoir/apiroms-data',keys=process.argv.slice(2),snapshot=JSON.parse(await readFile(root+'/nas-real.json','utf8'));
if(!keys.length||keys.some(k=>!RETRO_SYSTEMS.some(s=>s.key===k)))throw Error('Select reviewed systems');
const key=(await readFile(root+'/secrets/api-device-key','utf8')).trim(),path=root+'/reviews/retro-player/catalog.json';
let report=[];try{report=JSON.parse(await readFile(path,'utf8')).filter(c=>!keys.includes(c.system));}catch(e){if(e.code!=='ENOENT')throw e;}
const preferred={zxspectrum:/^Pac-Man/i,zx81:/^Frogger/i,c64:/^Agent U\.S\.A\./i,amstradcpc:/^Emilio Butragueno/i,gx4000:/^Pang/i};
for(const name of keys){
 const system=RETRO_SYSTEMS.find(s=>s.key===name),rows=snapshot.filter(r=>system.pattern.test(r.library)&&system.formats.includes(r.extension)&&!/(?:bios|saves?|states?|config)/i.test(r.path)&&!/\(Program\)/i.test(r.name)&&!/(?:Side|Disk|Disc)\s*[2-9]/i.test(r.name));
 rows.sort((a,b)=>Number(preferred[name]?.test(b.name)??false)-Number(preferred[name]?.test(a.name)??false)||Number(a.bytes)-Number(b.bytes));
 const candidates=[],platforms=new Map();
 for(const row of rows.slice(0,3)){
  const id=importId('00000000-0000-4000-8000-000000000001','artifacts',legacyAlias(row.libraryId,row.fileId));
  const response=await fetch('http://100.84.14.87:18861/api/v1/catalog/'+id,{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('Catalog identity HTTP '+response.status);
  const file=await response.json();if(retroForFile(file)?.key!==name||file.filename!==row.name||file.byteSize!==Number(row.bytes))throw Error('Identity mismatch');
  if(!file.download&&!file.availability.available)continue;
  platforms.set(file.platform.id,file.platform);
  candidates.push({id:file.id,filename:file.filename,byteSize:file.byteSize,format:file.format,download:file.download});
 }
 if(!candidates.length)throw Error('No available sample: '+name);
 const entry={system:name,platforms:[...platforms.values()],sampleOnly:true,inspected:candidates.length,candidates};report.push(entry);console.log(JSON.stringify(entry));
}
await mkdir(root+'/reviews/retro-player',{recursive:true});await writeFile(path,JSON.stringify(report,null,2),{mode:0o600});
