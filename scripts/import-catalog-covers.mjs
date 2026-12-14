import {execFileSync,spawn} from 'node:child_process';
import {readFile,writeFile,mkdir,stat,readdir} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {createHash} from 'node:crypto';
import {importId} from '../dist/adapters/nas-import.js';
const host='dmoir@100.84.14.87',base='/home/dmoir/aurora-artwork-worker/output/real-catalog';
const ssh=['-o','BatchMode=yes','-o','ConnectTimeout=10',host];
const report=JSON.parse(execFileSync('ssh',[...ssh,`cat ${base}/artwork-report.json`],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:30000}));
const plan=JSON.parse(await readFile('.local/nas-import-plan.json','utf8'));
const candidates=new Map(plan.candidates.map(c=>[c.legacyId,c]));
const sources=new Set(JSON.parse(await readFile('.local/gdrive-sources.json','utf8')).map(s=>s.artifactId));
const owner='00000000-0000-4000-8000-000000000001';
const entries=report.matches.filter(m=>m.status==='cached'&&/^[a-f0-9]{64}$/.test(m.id)&&/^[a-f0-9]{64}$/.test(m.sha256)&&candidates.has(m.id));
const score=e=>{const c=candidates.get(e.id);return (sources.has(importId(owner,'artifacts',e.id))?2:0)+(/mario|zelda|sonic|resident evil|metroid|donkey kong|castlevania|pokemon|street fighter|final fantasy|mortal kombat/i.test(c.filename)?4:0);};
entries.sort((a,b)=>score(b)-score(a)||candidates.get(a.id).filename.localeCompare(candidates.get(b.id).filename));
const root='.local/catalog-media';await mkdir(root,{recursive:true});
const budget=96*1024*1024;let planned=0;const selected=[];
// File sizes are read on the Acer; no originals are altered or ROM bytes requested.
const inventory=execFileSync('ssh',[...ssh,`find ${base}/covers -maxdepth 1 -type f -printf '%f %s\\n'`],{encoding:'utf8',maxBuffer:2*1024*1024,timeout:30000});
const sizes=new Map(inventory.trim().split('\n').map(line=>{const [name,size]=line.trim().split(' ');return [name,Number(size)];}));
const perPlatform=new Map();
for(const e of entries){const size=sizes.get(e.id+'.png'),platform=candidates.get(e.id).platformCandidate;
 if(!size||size>1024*1024||planned+size>budget||(perPlatform.get(platform)??0)>=48||selected.length>=512)continue;
 selected.push(e);planned+=size;perPlatform.set(platform,(perPlatform.get(platform)??0)+1);
}
if(!selected.length)throw Error('No verified artwork selected');
const list=selected.map(e=>e.id+'.png').join('\n')+'\n';
const child=spawn('ssh',[...ssh,`tar -C ${base}/covers -cf - -T -`],{stdio:['pipe','pipe','pipe']});child.stderr.resume();child.stdin.end(list);
const exited=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',code=>code===0?resolve():reject(Error('Artwork read failed')));});void exited.catch(()=>{});
await pipeline(child.stdout,createWriteStream('.local/catalog-covers.tar',{flags:'w'}));await exited;
execFileSync('tar',['-xf','.local/catalog-covers.tar','-C',root]);
const items=[];
for(const e of selected){const file=root+'/'+e.id+'.png',bytes=await readFile(file);if(bytes.length!==sizes.get(e.id+'.png')||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||createHash('sha256').update(bytes).digest('hex')!==e.sha256)throw Error('Artwork verification failed');
 items.push({alias:e.id,artifactId:importId(owner,'artifacts',e.id),byteSize:bytes.length,sha256:e.sha256,provider:'Libretro thumbnails',sourceUrl:e.url,attribution:'Portada original: sus respectivos titulares. Catalogo de miniaturas: Libretro.'});
}
await writeFile(root+'/manifest.json',JSON.stringify({version:1,items},null,2),{mode:0o600});
console.log(JSON.stringify({covers:items.length,bytes:planned,budgetBytes:budget,platforms:perPlatform.size,romsRead:0,originalsModified:0}));
