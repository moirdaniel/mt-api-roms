import {readFile,writeFile,rename,open,unlink} from 'node:fs/promises';
import {importId} from '../dist/adapters/nas-import.js';
import {loadArcadeNames} from './lib/arcade-dat.mjs';
import {arcadeDisplayTitle} from './lib/automatic-titles.mjs';
import {coverRepository,coverPlatformKey,createCoverMatcher} from './lib/missing-covers.mjs';
import {psxCoverReference} from './lib/psx-cover-reference.mjs';
import {cleanTitle} from './lib/enrichment.mjs';
import {createHash} from 'node:crypto';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const path='.local/automatic-titles.lock';let lock;try{lock=await open(path,'wx',0o600);}catch(e){if(e.code==='EEXIST')process.exit(0);throw e;}
try{
 const plan=JSON.parse(await readFile('.local/nas-import-plan.json','utf8')),mapping=await loadArcadeNames();
 if(!mapping)throw Error('Verified FBNeo DAT mapping missing; previous titles preserved');
 const mame=await loadArcadeNames('.local/provider-indices/mame-names.json','https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/mame/MAME.dat');
 const items=[],pending=[],indices=new Map(),platforms=new Map();
 for(const c of plan.candidates){
  const artifactId=importId('00000000-0000-4000-8000-000000000001','artifacts',c.legacyId),platform=c.platformCandidate;
  if(!platforms.has(platform))platforms.set(platform,{name:platform,matched:0,pending:0});
  let title=null,source=null,evidence=null;const key=platform.toLowerCase();
  if(['fbneo','mame'].includes(key)){
   const dat=key==='fbneo'?mapping:mame;title=arcadeDisplayTitle(c,dat,key);source=dat?.source;evidence='exact-'+key+'-dat-shortname';
  }else{
   const repo=coverRepository(platform);
   if(repo&&!indices.has(repo)){
    let index=null;
    for(const root of ['.local/provider-indices','/home/dmoir/aurora-artwork-worker/output/real-catalog/provider']){
     try{const j=JSON.parse(await readFile(root+'/'+repo+'.json','utf8'));if(j.truncated||!/^[a-f0-9]{40}$/.test(j.sha))continue;const entries=j.tree.filter(e=>e.type==='blob'&&e.mode==='100644'&&/^Named_Boxarts\/[^/]+\.png$/i.test(e.path));index={sha:j.sha,match:createCoverMatcher(entries)};break;}catch(e){if(e.code!=='ENOENT')throw e;}
    }indices.set(repo,index);
   }
   const index=indices.get(repo);if(index){const match=index.match(c.filename,c.format,coverPlatformKey(platform))??psxCoverReference(c,index.match);
    if(match){title=cleanTitle(match.entry.path.split('/').at(-1),'png');source={url:'https://github.com/libretro-thumbnails/'+repo+'/tree/'+index.sha+'/Named_Boxarts',revision:index.sha};evidence='exact-platform-index-reference';}
   }
  }
  if(title&&key!=='fbneo'&&key!=='mame'&&title.includes('_'))title=null;
  if(title){items.push({artifactId,title,filename:c.filename,platform,evidence,source,referenceOnly:true});platforms.get(platform).matched++;}
  else{pending.push({artifactId,filename:c.filename,platform,reason:'no-unambiguous-platform-reference'});platforms.get(platform).pending++;}
 }
 const file='.local/catalog-media/automatic-titles.json';
 const source={url:'https://github.com/libretro/libretro-database',sha256:createHash('sha256').update(JSON.stringify(items.map(x=>[x.artifactId,x.title,x.source]))).digest('hex')};
 const report={version:1,updatedAt:new Date().toISOString(),source,platforms:[...platforms.values()],items,pending};
 await writeFile(file+'.next',JSON.stringify(report),{mode:0o600});await rename(file+'.next',file);
 console.log(JSON.stringify({matched:items.length,pending:pending.length,platforms:report.platforms}));
}finally{await lock.close();await unlink(path);}
