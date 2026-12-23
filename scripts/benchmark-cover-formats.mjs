import {readFile,writeFile} from 'node:fs/promises';import sharp from 'sharp';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='.local/catalog-media',a=JSON.parse(await readFile(root+'/manifest.json','utf8')).items,b=JSON.parse(await readFile(root+'/supplemental-manifest.json','utf8')).items,items=[...new Map([...a,...b].map(x=>[x.alias,x])).values()].sort((a,b)=>a.alias.localeCompare(b.alias));
const sample=Array.from({length:80},(_,i)=>items[Math.floor(i*items.length/80)]),totals={png:0,webpLossless:0,webp82:0,avif55:0},rows=[];
for(const item of sample){const bytes=await readFile(root+'/'+item.alias+'.png');const lossless=await sharp(bytes).webp({lossless:true,effort:4}).toBuffer(),webp=await sharp(bytes).webp({quality:82,effort:4}).toBuffer(),avif=await sharp(bytes).avif({quality:55,effort:4}).toBuffer();
 totals.png+=bytes.length;totals.webpLossless+=lossless.length;totals.webp82+=webp.length;totals.avif55+=avif.length;rows.push({alias:item.alias,png:bytes.length,webpLossless:lossless.length,webp82:webp.length,avif55:avif.length});}
const report={createdAt:new Date().toISOString(),sampleSize:rows.length,totalImages:items.length,totals,savings:Object.fromEntries(Object.entries(totals).filter(([k])=>k!=='png').map(([k,n])=>[k,Number((100*(1-n/totals.png)).toFixed(1))])),originalsModified:false,rows};
await writeFile('.local/reviews/cover-format-benchmark.json',JSON.stringify(report),{mode:0o600});console.log(JSON.stringify({...report,rows:undefined}));
