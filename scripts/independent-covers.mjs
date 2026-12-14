import {readFile,writeFile,rename,open,unlink,statfs} from 'node:fs/promises';import {createHash} from 'node:crypto';
import sharp from 'sharp';import {importId} from '../dist/adapters/nas-import.js';
import {createRequester} from './lib/provider-request.mjs';import {missingCovers} from './lib/missing-covers.mjs';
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
 let used=[...known.values()].reduce((n,x)=>n+x.byteSize,0);const publish=()=>atomic(root+'/cover-task.json',{phase,problem,nextAttemptAt,newCovers:added,total:known.size,updatedAt:new Date().toISOString(),independent:true});await publish();
 const request=createRequester({root:'.local/provider-cache',interval:7000});
 for await(const match of missingCovers(plan.candidates,new Set(known.keys()),request,{limit:120})){
  const c=match.candidate,output=await sharp(match.bytes,{limitInputPixels:4000000}).resize({width:240,height:340,fit:'inside',withoutEnlargement:true}).png({palette:true,colours:96,effort:2,compressionLevel:6}).toBuffer();
  const disk=await statfs(root);if(used+output.length>2147483648||disk.bavail*disk.bsize-output.length<2147483648){phase='blocked';problem='storage_budget';break;}
  try{await writeFile(root+'/'+c.legacyId+'.png',output,{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;const existing=await readFile(root+'/'+c.legacyId+'.png');if(sha(existing)!==sha(output))throw Error('existing_image_conflict');}
  const entry={alias:c.legacyId,artifactId:importId('00000000-0000-4000-8000-000000000001','artifacts',c.legacyId),sha256:sha(output),byteSize:output.length,provider:'Libretro thumbnails',sourceUrl:match.url,sourceSha256:sha(match.bytes),referenceOnly:!!match.referenceOnly,matchEvidence:match.matchEvidence,attribution:'Portada de referencia; derechos de sus titulares. Fuente: Libretro thumbnails.'};
  extra.items.push(entry);known.set(c.legacyId,entry);used+=output.length;added++;await atomic(root+'/supplemental-manifest.json',extra);await publish();
 }
 if(phase==='running')phase=added>=120?'pending':'complete';await publish();
 }
}catch(e){phase=['provider_rate_limit','provider_unavailable'].includes(e.message)?'waiting':'blocked';problem=e.message;nextAttemptAt=phase==='waiting'?Math.max(Date.now()+3600000,e.nextAttemptAt??0):null;await atomic(root+'/cover-task.json',{phase,problem,nextAttemptAt,newCovers:added,updatedAt:new Date().toISOString(),independent:true});console.error(e.message);}
finally{await lock.close();await unlink(lockPath);}
