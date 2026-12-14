import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root='/home/dmoir/apiroms-data',baseline=JSON.parse(await readFile(root+'/backups/covers-before-matching-improvement.json','utf8')),current=JSON.parse(await readFile(root+'/catalog-media/manifest.json','utf8')),byAlias=new Map(current.items.map(c=>[c.alias,c]));
for(const c of baseline.items)assert.deepEqual(byAlias.get(c.alias),c);
const key=(await readFile(root+'/secrets/api-device-key','utf8')).trim(),headers={Authorization:'Bearer '+key},base='http://100.84.14.87:18861';
const response=await fetch(base+'/api/v1/catalog/summary',{headers});assert.equal(response.status,200);const summary=await response.json();
const platforms=summary.platforms.filter(p=>['NES','SNES','GameCube','Wii'].includes(p.name));
for(const p of platforms){const old=p.name==='NES'?0:p.name==='SNES'?131:p.name==='GameCube'?59:48;assert.ok(p.covered>=old+3);}
const oldAliases=new Set(baseline.items.map(c=>c.alias)),added=current.items.filter(c=>!oldAliases.has(c.alias));
for(const c of added){const r=await fetch(base+'/api/v1/catalog/covers/'+c.alias,{headers});assert.equal(r.status,200);const bytes=Buffer.from(await r.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256);}
const result={at:new Date().toISOString(),previousCoversPreserved:baseline.items.length,added:added.length,total:current.items.length,platforms:platforms.map(p=>({name:p.name,covered:p.covered,total:p.count})),servedImagesVerified:added.length};
await writeFile(root+'/logs/cover-improvement-verification.json',JSON.stringify(result,null,2),{mode:0o600});console.log(JSON.stringify(result));
