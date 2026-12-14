import {readFile,writeFile,rename} from 'node:fs/promises';
import {reviewedMetadata} from './lib/reviewed-metadata.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const read=async p=>JSON.parse(await readFile(p,'utf8')),root='.local',dir=root+'/reviews/new-consoles-2026-12-09';
const plan=await read(dir+'/plan.json'),manifest=await read(root+'/catalog-media/manifest.json'),metadata=await read(root+'/catalog-media/metadata.json'),queue=await read(root+'/catalog-media/queue.json');
const covered=new Set(manifest.items.map(i=>i.artifactId)),described=new Set(metadata.items.map(i=>i.artifactId)),rows=[];
for(const row of plan.rows){
 const ids=plan.sources.filter(s=>s.consoleKey===row.key).map(s=>s.artifactId),support=reviewedMetadata.find(r=>r.name===row.name);
 const covers=ids.filter(id=>covered.has(id)).length,descriptions=ids.filter(id=>described.has(id)).length;
 rows.push({name:row.name,total:ids.length,covers,descriptions,coversRemaining:ids.length-covers,descriptionsRemaining:ids.length-descriptions,coverSource:support?.repo??null,descriptionSupported:!!support?.descriptionName});
}
const value={at:new Date().toISOString(),queue,taskPauses:metadata.taskPauses??{},rows,newCovers:rows.reduce((n,r)=>n+r.covers,0),newDescriptions:rows.reduce((n,r)=>n+r.descriptions,0),overallCovers:manifest.items.length,overallDescriptions:metadata.items.length};
await writeFile(dir+'/metadata-snapshot.json.next',JSON.stringify(value,null,2),{mode:0o600});await rename(dir+'/metadata-snapshot.json.next',dir+'/metadata-snapshot.json');
console.log(JSON.stringify(value));
