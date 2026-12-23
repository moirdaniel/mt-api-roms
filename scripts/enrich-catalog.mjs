import {readFile,writeFile,rename,open,unlink,statfs,stat} from 'node:fs/promises';
import {execFileSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import tar from 'tar-stream';
import {importId} from '../dist/adapters/nas-import.js';
import {cleanTitle,platformKey} from './lib/enrichment.mjs';
import {createRequester} from './lib/provider-request.mjs';
import {missingCovers} from './lib/missing-covers.mjs';
import {missingGameTdbCovers} from './lib/gametdb-covers.mjs';
import {descriptionTitle,legacyDescriptionTitle,descriptionFocus} from './lib/description-title.mjs';
import {createDescriber,descriptionPlatformNames} from './lib/descriptions.mjs';
import {reviewedMetadataKey} from './lib/reviewed-metadata.mjs';
import {loadDescriptionSettings,platformDescriptionSettings} from './lib/description-settings.mjs';

const root='.local/catalog-media',owner='00000000-0000-4000-8000-000000000001',lockFile='.local/catalog-enrichment.lock';
const limitArg=process.argv.find(a=>a.startsWith('--description-limit='));
const descriptionLimit=Number(limitArg?.split('=')[1]??160);if(!Number.isInteger(descriptionLimit)||descriptionLimit<0||descriptionLimit>1000)throw Error('Invalid description limit');
let coverLimit=Number(process.argv.find(a=>a.startsWith('--cover-limit='))?.split('=')[1]??12);if(!Number.isInteger(coverLimit)||coverLimit<0||coverLimit>12)throw Error('Invalid cover limit');
const focusArg=process.argv.find(a=>a.startsWith('--description-platforms='))?.split('=')[1],selectedPlatforms=focusArg?new Set(focusArg.split(',')):null;if(selectedPlatforms&&[...selectedPlatforms].some(k=>!descriptionFocus.has(k)))throw Error('Invalid description focus');
const lock=await open(lockFile,'wx',0o600);await lock.writeFile(String(process.pid));
const sha=b=>createHash('sha256').update(b).digest('hex');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const plan=JSON.parse(await readFile('.local/nas-import-plan.json','utf8'));
const candidates=new Map(plan.candidates.map(c=>[c.legacyId,{...c,artifactId:importId(owner,'artifacts',c.legacyId)}]));
const reviewedOnly=process.argv.includes('--reviewed-only');
const reviewedPlan=reviewedOnly?JSON.parse(await readFile('.local/reviews/new-consoles-2026-12-09/plan.json','utf8')):null;
const reviewedIds=reviewedPlan?new Set(reviewedPlan.sources.map(s=>s.artifactId)):null;
if(reviewedIds&&reviewedIds.size!==reviewedPlan.records.length)throw Error('Invalid reviewed scope');
const inScope=c=>!reviewedIds||reviewedIds.has(c.artifactId);
let recentIds=new Set();try{const rows=JSON.parse(await readFile(root+'/discovered.json','utf8'));if(Array.isArray(rows)&&rows.length<=1000&&rows.every(x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x)))recentIds=new Set(rows);}catch{}
let manifest=JSON.parse(await readFile(root+'/manifest.json','utf8'));
let coverWriteLock;
if(coverLimit>0){try{coverWriteLock=await open('.local/independent-covers.lock','wx',0o600);await coverWriteLock.writeFile(String(process.pid));}catch(e){if(e.code==='EEXIST')coverLimit=0;else throw e;}}
try{const extra=JSON.parse(await readFile(root+'/supplemental-manifest.json','utf8'));manifest.items=[...new Map([...manifest.items,...extra.items].map(x=>[x.alias,x])).values()];}catch(e){if(e.code!=='ENOENT')throw e;}
let metadata;try{metadata=JSON.parse(await readFile(root+'/metadata.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;metadata={version:1,items:[],checks:{}};}
const covers=new Set(manifest.items.map(x=>x.alias)),descriptions=new Map(metadata.items.map(x=>[x.artifactId,x]));
metadata.taskPauses??={};
if(metadata.portableDescriptionMatcherVersion!=='portable-tags-v1'){
 for(const c of candidates.values()){const key=platformKey(c.platformCandidate);if(metadata.checks[c.artifactId]==='no-unique-match'&&!descriptions.has(c.artifactId)&&descriptionTitle(c.filename,c.format,key)&&descriptionTitle(c.filename,c.format,key)!==legacyDescriptionTitle(c.filename,c.format,key))delete metadata.checks[c.artifactId];}
 metadata.portableDescriptionMatcherVersion='portable-tags-v1';
}
if(metadata.matcherVersion!=='platform-mul-v2'){for(const [id,status]of Object.entries(metadata.checks))if(status==='no-unique-match')delete metadata.checks[id];metadata.matcherVersion='platform-mul-v2';}
if(metadata.descriptionMatcherVersion!=='nintendo-base-v1'){
 for(const c of candidates.values())if(metadata.checks[c.artifactId]==='no-unique-match'&&(descriptionFocus.has(platformKey(c.platformCandidate))||cleanTitle(c.filename)!==cleanTitle(c.filename,c.format)))delete metadata.checks[c.artifactId];
 metadata.descriptionMatcherVersion='nintendo-base-v1';
}
let descriptionSettings={revision:0,platforms:{}};
let phase='covers',changed=0,checked=0,newCoverChecks=0,problem=null,nextAttemptAt=null,used=manifest.items.reduce((n,i)=>n+i.byteSize,0),lastSave=0;
const before=sha(JSON.stringify(manifest.items)),budget=Number(process.env.APIROMS_COVER_BUDGET_BYTES??192*1024*1024),reserve=Number(process.env.APIROMS_RESERVE_BYTES??256*1024*1024);
if(!Number.isSafeInteger(budget)||budget<64*1024*1024||budget>2*1024*1024*1024||!Number.isSafeInteger(reserve)||reserve<256*1024*1024)throw Error('Invalid storage budget');
async function atomic(file,value){await writeFile(file+'.next',JSON.stringify(value),{mode:0o600});await rename(file+'.next',file);}
async function publish(force=false){if(!force&&Date.now()-lastSave<3000)return;lastSave=Date.now();
 const platforms=new Map();for(const c of candidates.values()){let p=platforms.get(c.platformCandidate);if(!p){p={name:c.platformCandidate,total:0,covers:0,descriptions:0,descriptionChecked:0};platforms.set(c.platformCandidate,p);}p.total++;if(covers.has(c.legacyId))p.covers++;if(descriptions.has(c.artifactId))p.descriptions++;if(metadata.checks[c.artifactId])p.descriptionChecked++;}
 metadata.items=[...descriptions.values()];metadata.progress={phase,updatedAt:new Date().toISOString(),newCovers:changed,newCoverChecks,descriptionQueries:checked,problem,nextAttemptAt,platforms:[...platforms.values()]};
 if(descriptionLimit>0)metadata.descriptionSettingsRevision=descriptionSettings.revision??0;
 await atomic(root+'/manifest.json',manifest);await atomic(root+'/metadata.json',metadata);
 if(reviewedOnly)await atomic('.local/reviews/new-consoles-2026-12-09/metadata-progress.json',{at:new Date().toISOString(),scope:'new-consoles-2026-12-09',phase,problem,nextAttemptAt,platforms:metadata.progress.platforms.filter(p=>reviewedPlan.rows.some(r=>r.name===p.name)),taskPauses:metadata.taskPauses});
 console.log(JSON.stringify({phase,covers:covers.size,descriptions:descriptions.size,newCovers:changed,queries:checked,problem}));
}
const request=createRequester({root:'.local/provider-cache',interval:7000});
const describers=new Map(),descriptionCounts=new Map();
try{
 descriptionSettings=await loadDescriptionSettings();
 await publish(true);
 const ssh=['-o','BatchMode=yes','-o','ConnectTimeout=10','dmoir@100.84.14.87'],base='/home/dmoir/aurora-artwork-worker/output/real-catalog';
 const localSource=process.env.APIROMS_ARTWORK_LOCAL_ROOT;
 if(localSource&&localSource!==base)throw Error('Unexpected artwork source');
 const report=JSON.parse(localSource?await readFile(base+'/artwork-report.json','utf8'):execFileSync('ssh',[...ssh,'cat '+base+'/artwork-report.json'],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:30000}));
 const selected=new Map(report.matches.filter(m=>m.status==='cached'&&/^[a-f0-9]{64}$/.test(m.id)&&/^[a-f0-9]{64}$/.test(m.sha256)&&candidates.has(m.id)&&inScope(candidates.get(m.id))&&!covers.has(m.id)).map(m=>[m.id,m]));
 if(selected.size&&coverLimit>0){
  const child=localSource?spawn('tar',['-C',base+'/covers','-cf','-','-T','-'],{stdio:['pipe','pipe','pipe']}):spawn('ssh',[...ssh,`tar -C ${base}/covers -cf - -T -`],{stdio:['pipe','pipe','pipe']});child.stderr.resume();
  const childDone=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',code=>code===0?resolve():reject(Error('source_read_failed')));});void childDone.catch(()=>{});
  child.stdin.end([...selected.keys()].map(id=>id+'.png').join('\n')+'\n');const extract=tar.extract();
  extract.on('entry',(header,stream,next)=>{(async()=>{
   const id=header.name.replace(/\.png$/,''),entry=selected.get(id);if(!entry||header.type!=='file'||header.size>8*1024*1024)throw Error('invalid_source_image');
   const chunks=[];for await(const chunk of stream)chunks.push(chunk);const bytes=Buffer.concat(chunks);if(sha(bytes)!==entry.sha256)throw Error('source_checksum_mismatch');
   if(problem==='storage_budget')return;
   const output=await sharp(bytes,{limitInputPixels:4000000}).resize({width:240,height:340,fit:'inside',withoutEnlargement:true}).png({palette:true,colours:96,effort:2,compressionLevel:6}).toBuffer();
   const free=await statfs(root);if(used+output.length>budget||free.bavail*free.bsize-output.length<reserve){problem='storage_budget';return;}
   await writeFile(root+'/'+id+'.png',output,{flag:'wx',mode:0o600});const c=candidates.get(id);
   manifest.items.push({alias:id,artifactId:c.artifactId,sha256:sha(output),byteSize:output.length,provider:'Libretro thumbnails',sourceUrl:entry.url,sourceSha256:entry.sha256,optimized:true,attribution:'Portada original: sus respectivos titulares. Miniaturas: Libretro. Copia optimizada.'});covers.add(id);used+=output.length;changed++;await publish();
  })().then(()=>next(),e=>{problem=e.message==='source_checksum_mismatch'?'source_checksum_mismatch':'image_rejected';stream.resume();next();});});
  const extracted=new Promise((resolve,reject)=>{extract.once('finish',resolve);extract.once('error',reject);});child.stdout.pipe(extract);await Promise.all([childDone,extracted]);
 }
 async function* coverMatches(){const ordered=[...candidates.values()].filter(inScope).sort((a,b)=>Number(recentIds.has(b.artifactId))-Number(recentIds.has(a.artifactId)));yield* missingCovers(ordered,covers,request,{limit:Math.max(0,coverLimit-changed)});yield* missingGameTdbCovers(ordered,covers,request,{limit:Math.max(0,coverLimit-changed),onCheck:()=>newCoverChecks++});}
 for await(const match of coverMatches()){
  const {candidate:c,bytes,url,matchEvidence,referenceOnly,aliasChain,nameSource,matchedTitle}=match;
  const output=await sharp(bytes,{limitInputPixels:4000000}).resize({width:240,height:340,fit:'inside',withoutEnlargement:true}).png({palette:true,colours:96,effort:2,compressionLevel:6}).toBuffer();
  const free=await statfs(root);if(used+output.length>budget||free.bavail*free.bsize-output.length<reserve){problem='storage_budget';break;}
  await writeFile(root+'/'+c.legacyId+'.png',output,{flag:'wx',mode:0o600});
  manifest.items.push({alias:c.legacyId,artifactId:c.artifactId,sha256:sha(output),byteSize:output.length,provider:match.provider??'Libretro thumbnails',sourceUrl:url,sourceSha256:sha(bytes),optimized:true,matchEvidence,referenceOnly,...(aliasChain?{aliasChain}:{}),...(nameSource?{nameSource,matchedTitle}:{}),attribution:match.attribution??'Portada original: sus respectivos titulares. Miniaturas: Libretro. '+(referenceOnly?'Portada de referencia del mismo titulo; region e idioma de la ROM no verificados.':'Coincidencia exacta de nombre.')+' Copia optimizada.'});
  covers.add(c.legacyId);used+=output.length;changed++;await publish(true);
 }
 if(coverLimit>0&&!problem)delete metadata.taskPauses.covers;
 phase=descriptionLimit>0?'descriptions':'covers';await publish(true);
 const popular=c=>/super mario 64|sonic the hedgehog|luigi|zelda|metroid|donkey kong|resident evil/i.test(c.filename)?1:0;
 const ordered=[...candidates.values()].filter(inScope).sort((a,b)=>Number(recentIds.has(b.artifactId))-Number(recentIds.has(a.artifactId))||popular(b)-popular(a)||Number(covers.has(b.legacyId))-Number(covers.has(a.legacyId))||a.filename.localeCompare(b.filename));
 const queues=new Map();for(const c of ordered){const config=platformDescriptionSettings(descriptionSettings,c.platformCandidate);if(!config.enabled||!config.providers.wikidata)continue;const key=platformKey(c.platformCandidate)??reviewedMetadataKey(c.platformCandidate),title=descriptionTitle(c.filename,c.format,key);if(!key||!descriptionPlatformNames[key]||!title||selectedPlatforms&&!selectedPlatforms.has(key)||metadata.checks[c.artifactId]||descriptions.has(c.artifactId))continue;if(!queues.has(key))queues.set(key,[]);queues.get(key).push({c,title});}
 const queueOrder=[...queues].sort(([a],[b])=>Number(descriptionFocus.has(b))-Number(descriptionFocus.has(a)));
 let remaining=true;while(checked<descriptionLimit&&remaining){remaining=false;for(const [key,queue]of queueOrder){if(!queue.length||checked>=descriptionLimit)continue;remaining=true;const {c,title}=queue.shift();
   const config=platformDescriptionSettings(descriptionSettings,c.platformCandidate),count=descriptionCounts.get(c.platformCandidate)??0;if(count>=config.maxPerBatch)continue;
   if(!describers.has(c.platformCandidate))describers.set(c.platformCandidate,createDescriber(createRequester({root:'.local/provider-cache',interval:config.intervalSeconds*1000}),config.providers));
   const value=await describers.get(c.platformCandidate)(title,key);descriptionCounts.set(c.platformCandidate,count+1);
   if(value&&Buffer.byteLength(JSON.stringify([...descriptions.values(),{artifactId:c.artifactId,...value}]))>12*1024*1024){problem='storage_budget';phase='paused';await publish(true);process.exitCode=1;remaining=false;break;}
   metadata.checks[c.artifactId]=value?'matched':'no-unique-match';checked++;if(value)descriptions.set(c.artifactId,{artifactId:c.artifactId,...value});await publish();
  }}
 if(descriptionLimit>0&&!problem)delete metadata.taskPauses.descriptions;
 if(problem)phase='paused';else phase='batch-complete';await publish(true);
 await atomic('.local/catalog-enrichment-report.json',{at:new Date().toISOString(),newCovers:changed,covers:covers.size,descriptions:descriptions.size,descriptionQueries:checked,byteSize:used,budgetBytes:budget,existingManifestDigest:before,romsRead:0,auroraModified:0});
}catch(e){console.error(JSON.stringify({event:'enrichment_error',name:e.name,message:e.message,code:e.code??e.cause?.code??null,causeName:e.cause?.name,stage:e.stage,apiCode:e.apiCode,provider:e.provider,httpStatus:e.httpStatus,requestDigest:e.requestDigest,stack:e.stack}));const task=phase==='covers'?'covers':'descriptions';phase='paused';nextAttemptAt=e.nextAttemptAt??null;problem=['provider_rate_limit','provider_unavailable','provider_response_limit'].includes(e.message)?e.message:'worker_error';if(problem!=='worker_error')metadata.taskPauses[task]={problem,nextAttemptAt,apiCode:e.apiCode??null,updatedAt:new Date().toISOString()};await publish(true);process.exitCode=1;}
finally{if(coverWriteLock){await coverWriteLock.close();await unlink('.local/independent-covers.lock');}await lock.close();await unlink(lockFile);}
