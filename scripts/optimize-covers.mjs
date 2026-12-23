import {readFile,writeFile,mkdir,rename,stat,statfs,readdir,open,unlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
sharp.concurrency(1);sharp.cache({memory:16,files:0,items:16});
const root='/home/dmoir/apiroms-data/catalog-media',out=root+'/optimized-v1',budget=512*1024*1024,reserve=3*1024**3;
await mkdir(out,{recursive:true});const lock=await open(out+'/worker.lock','wx',0o600);
const hash=b=>createHash('sha256').update(b).digest('hex');
const atomic=async(p,v)=>{await writeFile(p+'.next',JSON.stringify(v),{mode:0o600});await rename(p+'.next',p);};
const report={version:1,phase:'running',startedAt:new Date().toISOString(),updatedAt:'',total:0,processed:0,created:0,reused:0,skipped:0,errors:0,originalBytes:0,thumbnailBytes:0,detailBytes:0,storedBytes:0,budgetBytes:budget,originalsModified:false};
const publish=async()=>{report.updatedAt=new Date().toISOString();await atomic(out+'/status.json',report);};
try{
 const a=JSON.parse(await readFile(root+'/manifest.json','utf8')).items,b=JSON.parse(await readFile(root+'/supplemental-manifest.json','utf8')).items;
 const items=[...new Map([...a,...b].map(x=>[x.sha256,x])).values()];report.total=items.length;
 for(const name of await readdir(out))if(/\.webp(?:\.json)?$/.test(name))report.storedBytes+=(await stat(out+'/'+name)).size;
 for(const item of items){
  const disk=await statfs(out);if(disk.bavail*disk.bsize<reserve+2097152||report.storedBytes>=budget){report.phase='paused_storage';break;}
  try{
   if(!/^[a-f0-9]{64}$/.test(item.alias)||!/^[a-f0-9]{64}$/.test(item.sha256))throw Error('manifest');
   const bytes=await readFile(root+'/'+item.alias+'.png');if(bytes.length!==item.byteSize||hash(bytes)!==item.sha256)throw Error('source_integrity');report.originalBytes+=bytes.length;
   for(const [variant,width] of [['thumbnail',240],['detail',640]]){
    const path=out+'/'+item.sha256+'.'+variant+'.webp';let data;
    try{const meta=JSON.parse(await readFile(path+'.json','utf8'));const saved=await readFile(path);if(meta.sourceSha256===item.sha256&&meta.sha256===hash(saved)&&meta.byteSize===saved.length){data=saved;report.reused++;}}catch{}
    if(!data){
     data=await sharp(bytes,{limitInputPixels:24000000}).rotate().resize({width,withoutEnlargement:true}).webp({quality:82,effort:4}).toBuffer();
     if(data.length>=bytes.length){report.skipped++;continue;}
     if(report.storedBytes+data.length+1024>budget){report.phase='paused_storage';break;}
     const meta=await sharp(data).metadata();if(meta.format!=='webp'||!meta.width||meta.width>width)throw Error('output');
     await writeFile(path+'.next',data,{mode:0o600});await rename(path+'.next',path);
     await atomic(path+'.json',{sourceSha256:item.sha256,sha256:hash(data),byteSize:data.length,width:meta.width,height:meta.height});
     report.storedBytes+=data.length+256;report.created++;
    }
    report[variant+'Bytes']+=data.length;
   }
  }catch{report.errors++;}
  report.processed++;if(report.processed%25===0)await publish();if(report.phase==='paused_storage')break;
  await new Promise(r=>setTimeout(r,20));
 }
 if(report.phase==='running')report.phase='complete';await publish();console.log(JSON.stringify(report));
}catch{report.phase='failed';await publish();process.exitCode=1;}
finally{await lock.close();await unlink(out+'/worker.lock');}
