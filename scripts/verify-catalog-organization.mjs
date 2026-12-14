import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:18861',key=(await readFile('.local/api-device-key','utf8')).trim();
async function get(path){const r=await fetch(base+path,{headers:{Authorization:'Bearer '+key}});assert.equal(r.status,200);return r.json();}
const summary=await get('/api/v1/catalog/summary'),sources=summary.platforms.filter(p=>['Genesis','Megadrive'].includes(p.name)),sega=await get('/api/v1/catalog?platformGroup=sega16');
assert.equal(sega.total,sources.reduce((n,p)=>n+p.count,0));
const layout=JSON.parse(await readFile('.local/catalog-media/layout.json','utf8'));
const sample=await get('/api/v1/catalog/'+layout[0].artifactId);
assert.equal(sample.package.files.length,2);assert.equal(sample.package.folder,'Mario Strikers Battle League');
assert.ok(sample.package.files.some(f=>f.role==='possible-update'));assert.ok(sample.package.files.some(f=>f.role==='unknown'));
const source=JSON.parse(await readFile('.local/nas-real.json','utf8'));
const titles=name=>new Set(source.filter(r=>r.library===name).map(r=>r.name.replace(/\.[a-z0-9]+$/i,'').toLowerCase()));
const a=titles('Genesis'),b=titles('Megadrive'),overlap=[...a].filter(x=>b.has(x));
const report={at:new Date().toISOString(),segaFiles:sega.total,sourceCounts:sources.map(p=>({name:p.name,count:p.count})),exactTitleCandidates:overlap.length,switchFolder:sample.package.folder,switchFiles:sample.package.files.map(f=>({filename:f.filename,role:f.role})),artifactsUnchanged:summary.total===12594};
await writeFile('.local/catalog-organization-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
