import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='.local',dir=root+'/reviews/new-consoles-2026-12-09/metadata-before';
for(const [file,key] of [['manifest.json','artifactId'],['metadata.json','artifactId']]){
 const before=JSON.parse(await readFile(dir+'/'+file,'utf8')),after=JSON.parse(await readFile(root+'/catalog-media/'+file,'utf8'));
 const entries=new Map(after.items.map(i=>[i[key],i]));
 for(const item of before.items){if(JSON.stringify(entries.get(item[key]))!==JSON.stringify(item))throw Error('Previous metadata modified');
  if(file==='manifest.json'){const bytes=await readFile(root+'/catalog-media/'+item.alias+'.png');if(createHash('sha256').update(bytes).digest('hex')!==item.sha256)throw Error('Previous cover changed');}
 }
 console.log(JSON.stringify({file,existingPreserved:before.items.length,current:after.items.length}));
}
