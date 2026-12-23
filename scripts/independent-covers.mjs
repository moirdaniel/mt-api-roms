import {readFile,writeFile,rename,open,unlink,statfs} from 'node:fs/promises';import {createHash} from 'node:crypto';
import sharp from 'sharp';import {importId} from '../dist/adapters/nas-import.js';
import {createRequester} from './lib/provider-request.mjs';import {missingCovers} from './lib/missing-covers.mjs';
import {missingGameTdbCovers} from './lib/gametdb-covers.mjs';
import {reviewedPs3Covers} from './lib/reviewed-ps3-covers.mjs';
import {reviewedNintendoCovers} from './lib/reviewed-nintendo-covers.mjs';
import {missingMameFlyers} from './lib/mame-flyers.mjs';
import {loadProviderSettings,platformProviderSettings} from './lib/provider-settings.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='.local/catalog-media',lockPath='.local/independent-covers.lock',sha=b=>createHash('sha256').update(b).digest('hex');let lock;
try{lock=await open(lockPath,'wx',0o600);}catch(e){if(e.code==='EEXIST')process.exit(0);throw e;}await lock.writeFile(String(process.pid));
const read=async p=>JSON.parse(await readFile(p,'utf8')),atomic=async(p,v)=>{await writeFile(p+'.cover-next',JSON.stringify(v),{mode:0o600});await rename(p+'.cover-next',p);};
let extra={version:1,items:[]},added=0,phase='running',problem=null,nextAttemptAt=null;
try{try{extra=await read(root+'/supplemental-manifest.json');}catch(e){if(e.code!=='ENOENT')throw e;}
 const previous=await read(root+'/cover-task.json').catch(e=>{if(e.code==='ENOENT')return null;throw e;});
 if(previous?.phase==='blocked'){console.log('Manual cover review required');phase='blocked';problem=previous.problem;}
 else if(previous?.nextAttemptAt>Date.now()){console.log('Provider cooldown retained');phase='waiting';nextAttemptAt=previous.nextAttemptAt;problem=previous.problem;}
 else{
 const base=await read(root+'/manifest.json'),plan=await read('.local/nas-import-plan.json'),known=new Map([...base.items,...extra.items].map(x=>[x.alias,x]));
 const settings=await loadProviderSettings();
 let used=[...known.values()].reduce((n,x)=>n+x.byteSize,0);const publish=()=>atomic(root+'/cover-task.json',{phase,problem,nextAttemptAt,newCovers:added,total:known.size,settingsRevision:settings.revision??0,updatedAt:new Date().toISOString(),independent:true});await publish();
 const gaps=new Map();for(const c of plan.candidates)if(!known.has(c.legacyId))gaps.set(c.platformCandidate,(gaps.get(c.platformCandidate)??0)+1);
 const platforms=[...gaps.keys()].sort((a,b)=>gaps.get(a)-gaps.get(b)||a.localeCompare(b));
 async function* matches(){for(const platform of platforms){if(added>=120)return;const config=platformProviderSettings(settings,platform);if(!config.enabled)continue;const subset=plan.candidates.filter(c=>c.platformCandidate===platform),existing=new Set(known.keys()),start=added,budget=()=>Math.max(0,Math.min(120-added,config.maxPerBatch-(added-start))),enabled=id=>config.providers[id]!==false,request=createRequester({root:'.local/provider-cache',interval:config.intervalSeconds*1000});
  if(enabled('gametdb')&&budget()>0)yield* reviewedPs3Covers(subset,existing,request,{limit:Math.min(3,budget())});
  if(enabled('gametdb')&&budget()>0)yield* reviewedNintendoCovers(subset,new Set(known.keys()),request,{limit:Math.min(5,budget())});
  if(enabled('libretro')&&budget()>0)yield* missingCovers(subset,new Set(known.keys()),request,{limit:budget(),smallestFirst:true});
  if(enabled('gametdb')&&budget()>0)yield* missingGameTdbCovers(subset,new Set(known.keys()),request,{limit:budget()});
  if(budget()>0)yield* missingMameFlyers(subset,new Set(known.keys()),request,{limit:budget(),enabledSources:config.providers});
 }}
 for await(const match of matches()){
  const c=match.candidate,output=await sharp(match.bytes,{limitInputPixels:4000000}).resize({width:240,height:340,fit:'inside',withoutEnlargement:true}).png({palette:true,colours:96,effort:2,compressionLevel:6}).toBuffer();
  const disk=await statfs(root);if(used+output.length>2147483648||disk.bavail*disk.bsize-output.length<2147483648){phase='blocked';problem='storage_budget';break;}
  try{await writeFile(root+'/'+c.legacyId+'.png',output,{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;const existing=await readFile(root+'/'+c.legacyId+'.png');if(sha(existing)!==sha(output))throw Error('existing_image_conflict');}
  const entry={alias:c.legacyId,artifactId:importId('00000000-0000-4000-8000-000000000001','artifacts',c.legacyId),sha256:sha(output),byteSize:output.length,provider:match.provider??'Libretro thumbnails',sourceUrl:match.url,sourceSha256:sha(match.bytes),referenceOnly:!!match.referenceOnly,matchEvidence:match.matchEvidence,attribution:match.attribution??'Portada de referencia; derechos de sus titulares. Fuente: Libretro thumbnails.'};
  extra.items.push(entry);known.set(c.legacyId,entry);used+=output.length;added++;await atomic(root+'/supplemental-manifest.json',extra);await publish();
 }
 if(phase==='running')phase=added>=120?'pending':'complete';await publish();
 }
}catch(e){phase=['provider_rate_limit','provider_unavailable'].includes(e.message)?'waiting':'blocked';problem=e.message;nextAttemptAt=phase==='waiting'?Math.max(Date.now()+3600000,e.nextAttemptAt??0):null;await atomic(root+'/cover-task.json',{phase,problem,nextAttemptAt,newCovers:added,updatedAt:new Date().toISOString(),independent:true});console.error(e.message);}
finally{await lock.close();await unlink(lockPath);}
