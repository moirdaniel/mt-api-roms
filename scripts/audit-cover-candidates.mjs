import {readFile} from 'node:fs/promises';
import {coverRepository,coverPlatformKey,createCoverMatcher} from './lib/missing-covers.mjs';
import {loadArcadeNames,arcadeCoverMatch} from './lib/arcade-dat.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Run on Acer only');
const plan=JSON.parse(await readFile('.local/nas-import-plan.json','utf8')),manifest=JSON.parse(await readFile('.local/catalog-media/manifest.json','utf8')),existing=new Set(manifest.items.map(x=>x.alias)),indices=new Map(),stats=new Map();
const arcadeNames=await loadArcadeNames();
for(const c of plan.candidates){if(existing.has(c.legacyId))continue;
 let s=stats.get(c.platformCandidate);if(!s){s={platform:c.platformCandidate,pending:0,eligible:0,indexAvailable:false};stats.set(c.platformCandidate,s);}s.pending++;
 const repo=coverRepository(c.platformCandidate);if(!repo)continue;
 if(!indices.has(repo)){let index=null;for(const root of ['.local/provider-indices','/home/dmoir/aurora-artwork-worker/output/real-catalog/provider']){try{const j=JSON.parse(await readFile(root+'/'+repo+'.json','utf8'));if(!j.truncated&&/^[a-f0-9]{40}$/.test(j.sha)){index=createCoverMatcher(j.tree.filter(e=>e.type==='blob'&&e.mode==='100644'&&/^Named_Boxarts\/[^/]+\.png$/i.test(e.path)&&e.size<8*1024*1024));break;}}catch{}}indices.set(repo,index);}
 const matcher=indices.get(repo);s.indexAvailable=!!matcher;if(matcher&&(matcher(c.filename,c.format,coverPlatformKey(c.platformCandidate))??arcadeCoverMatch(c,matcher,arcadeNames)))s.eligible++;
}
console.log(JSON.stringify({at:new Date().toISOString(),existingCovers:existing.size,storedBytes:manifest.items.reduce((n,x)=>n+x.byteSize,0),eligible:[...stats.values()].reduce((n,x)=>n+x.eligible,0),platforms:[...stats.values()].sort((a,b)=>b.eligible-a.eligible)}));
