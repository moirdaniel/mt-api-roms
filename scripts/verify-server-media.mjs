import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root='/home/dmoir/apiroms-data';
const manifest=JSON.parse(await readFile(root+'/catalog-media/manifest.json','utf8'));
const baseline=JSON.parse(await readFile(root+'/backups/manifest-before-enrichment.json','utf8'));
const current=new Map(manifest.items.map(c=>[c.alias,c]));
for(const old of baseline.items){assert.equal(current.get(old.alias)?.sha256,old.sha256,'Original cover changed');assert.equal(current.get(old.alias)?.byteSize,old.byteSize);}
for(const c of current.values()){
 assert.match(c.alias,/^[a-f0-9]{64}$/);const b=await readFile(root+'/catalog-media/'+c.alias+'.png');
 assert.equal(b.length,c.byteSize);assert.equal(createHash('sha256').update(b).digest('hex'),c.sha256);
}
const report={at:new Date().toISOString(),verified:current.size,originalCoversPreserved:baseline.items.length,bytes:manifest.items.reduce((n,c)=>n+c.byteSize,0)};
await writeFile(root+'/logs/media-verification.json',JSON.stringify(report,null,2),{mode:0o600});
await writeFile('/home/dmoir/apiroms-server/.migration-complete',JSON.stringify(report),{mode:0o600});console.log(JSON.stringify(report));
