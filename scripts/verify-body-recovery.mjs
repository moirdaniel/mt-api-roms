import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const root='/home/dmoir/apiroms-data',read=async path=>JSON.parse(await readFile(root+'/'+path,'utf8'));
const prefix=process.argv[2]??'body-retry';if(!['body-retry','api-recovery'].includes(prefix))throw Error('Invalid recovery snapshot');
const before=await read('backups/metadata-before-'+prefix+'.json'),now=await read('catalog-media/metadata.json'),coversBefore=await read('backups/covers-before-'+prefix+'.json'),coversNow=await read('catalog-media/manifest.json');
assert.equal(now.progress.phase,'batch-complete');assert.equal(now.progress.problem,null);assert.deepEqual(coversNow.items,coversBefore.items);
const byId=new Map(now.items.map(x=>[x.artifactId,x]));for(const item of before.items)assert.deepEqual(byId.get(item.artifactId),item);assert.ok(now.items.length>before.items.length);
const oldIds=new Set(before.items.map(x=>x.artifactId)),added=now.items.filter(x=>!oldIds.has(x.artifactId)),headers={Authorization:'Bearer '+(await readFile(root+'/secrets/api-device-key','utf8')).trim()};
for(const item of added){const response=await fetch('http://100.84.14.87:18861/api/v1/catalog/'+item.artifactId,{headers});assert.equal(response.status,200);const result=await response.json();assert.equal(result.description,item.description);}
const report={at:new Date().toISOString(),preservedCovers:coversBefore.items.length,preservedDescriptions:before.items.length,newDescriptions:added.length,totalDescriptions:now.items.length,verifiedQueries:now.progress.descriptionQueries};await writeFile(root+'/logs/'+prefix+'-verification.json',JSON.stringify(report,null,2),{mode:0o600});console.log(JSON.stringify(report));
