import {readFile,lstat,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import type {Db,Document} from 'mongodb';
import type {DownloadManager} from '../downloads/manager.js';
import {assertLabDatabase} from '../database.js';
import {searchLiteral,isId} from '../domain.js';
import {filenameLanguages} from './metadata.js';
import {isSega16,type FileLayout} from './organization.js';
import {groupCatalogRows,type CatalogEdit} from './grouping.js';
import {indexedCatalogRows} from './read-index.js';
import {readRomLinks} from './rom-links.js';
import {coverVariant} from './cover-variants.js';

export interface Cover {alias:string;artifactId:string;sha256:string;byteSize:number;provider:string;attribution:string}
interface Description {artifactId:string;description:string;language:string;sourceUrl:string;provider:string;license:string;revision?:string;retrievedAt:string;entityId:string;matchEvidence:string}
export class CatalogService {
 private covers=new Map<string,Cover>();private aliases=new Map<string,Cover>();
 private descriptions=new Map<string,Description>();private metadataPhase='idle';private metadataProblem:string|null=null;private metadataUpdatedAt:string|null=null;private lastRefresh=0;private stamps=new Map<string,string>();
 private queueState:{phase:string;batch:number;updatedAt:string}|null=null;
 private discovery:Record<string,unknown>|null=null;
 private recovery:Record<string,unknown>|null=null;
 private automaticTitles=new Map<string,string>();private titleProgress:Record<string,unknown>|null=null;
 private primaryCovers:Cover[]=[];private supplementalCovers:Cover[]=[];private coverTask:Record<string,unknown>|null=null;
 private primaryDescriptions:Description[]=[];private supplementalDescriptions:Description[]=[];
 private taskPauses:Record<string,{problem:string;nextAttemptAt:number|null}>={};
 constructor(private db:Db,private ownerId:string,private downloads:DownloadManager|undefined,covers:Cover[]=[],private mediaRoot?:string,private layout:FileLayout[]=[]){
  assertLabDatabase(db);
  for(const c of covers){if(!/^[a-f0-9]{64}$/.test(c.alias)||!/^[a-f0-9]{64}$/.test(c.sha256)||!Number.isSafeInteger(c.byteSize)||c.byteSize>1048576||c.byteSize<8)throw Error('Invalid cover manifest');this.covers.set(c.artifactId,c);this.aliases.set(c.alias,c);}
 }
 private async refresh(){
  if(!this.mediaRoot||Date.now()-this.lastRefresh<3000)return;this.lastRefresh=Date.now();
  if(process.env.PROVIDER_SETTINGS_ROOT)this.downloads?.setSourceLinks(await readRomLinks(process.env.PROVIDER_SETTINGS_ROOT));
  for(const name of ['manifest.json','supplemental-manifest.json','cover-task.json','metadata.json','metadata-extra.json','queue.json','scan.json','recovery.json','automatic-titles.json'])try{
   const path=resolve(this.mediaRoot,name),info=await stat(path),stamp=info.mtimeMs+':'+info.size;
   if(info.size>16*1024*1024||this.stamps.get(name)===stamp)continue;
   const data=JSON.parse(await readFile(path,'utf8'));
   if(name==='cover-task.json'){
    if(info.size>8192||!['running','pending','waiting','blocked','complete'].includes(data.phase))continue;
    this.coverTask={phase:data.phase,problem:typeof data.problem==='string'?data.problem.slice(0,100):null,nextAttemptAt:Number.isSafeInteger(data.nextAttemptAt)?data.nextAttemptAt:null,newCovers:Number.isSafeInteger(data.newCovers)?data.newCovers:0,updatedAt:typeof data.updatedAt==='string'?data.updatedAt:null};this.stamps.set(name,stamp);this.summaryCache=undefined;continue;
   }
   if(name==='automatic-titles.json'){
    if(data.version!==1||!Array.isArray(data.items)||data.items.length>20000||!Array.isArray(data.pending)||data.pending.length>20000||!/^[a-f0-9]{64}$/.test(data.source?.sha256??'')||data.items.some((x:{artifactId:string;title:string})=>!isId(x.artifactId)||typeof x.title!=='string'||!x.title.trim()||x.title.length>256||/[\u0000-\u001f]/.test(x.title)))continue;
    this.automaticTitles=new Map(data.items.map((x:{artifactId:string;title:string})=>[x.artifactId,x.title]));
    const platforms=Array.isArray(data.platforms)?data.platforms.filter((p:{name:string;matched:number;pending:number})=>typeof p.name==='string'&&p.name.length<100&&Number.isSafeInteger(p.matched)&&p.matched>=0&&Number.isSafeInteger(p.pending)&&p.pending>=0).slice(0,100).map((p:{name:string;matched:number;pending:number})=>({name:p.name,matched:p.matched,pending:p.pending})):[];
    this.titleProgress={matched:data.items.length,pending:data.pending.length,updatedAt:typeof data.updatedAt==='string'?data.updatedAt:null,source:'DAT e indices Libretro',platforms};
    this.groupedRows=undefined;this.stamps.set(name,stamp);this.summaryCache=undefined;continue;
   }
   if(name==='recovery.json'){
    if(info.size>8192||!['busy','waiting','running','blocked','complete'].includes(data.phase))continue;
    this.recovery={phase:data.phase,problem:typeof data.problem==='string'?data.problem.slice(0,80):null,apiCode:typeof data.apiCode==='string'?data.apiCode.slice(0,80):null,attempt:Number.isSafeInteger(data.attempt)?data.attempt:0,nextAttemptAt:Number.isSafeInteger(data.nextAttemptAt)?data.nextAttemptAt:null,updatedAt:typeof data.updatedAt==='string'?data.updatedAt:null};
    this.stamps.set(name,stamp);this.summaryCache=undefined;continue;
   }
   if(name==='scan.json'){
    if(info.size>131072||!['scanning','importing','complete','partial','failed'].includes(data.phase)||!Array.isArray(data.consoles)||data.consoles.length>64)continue;
    const consoles=data.consoles.filter((r:Record<string,unknown>)=>typeof r.key==='string'&&/^[a-z0-9-]{2,32}$/.test(r.key)&&['scanning','scanned','provider_unavailable'].includes(String(r.phase))&&['listed','added','existing','skipped','review','deferred'].every(k=>Number.isSafeInteger(r[k])&&Number(r[k])>=0&&Number(r[k])<=100000)).map((r:Record<string,unknown>)=>Object.fromEntries(['key','phase','listed','added','existing','skipped','review','deferred'].map(k=>[k,r[k]])));
    this.discovery={phase:data.phase,updatedAt:typeof data.updatedAt==='string'?data.updatedAt:null,intervalHours:2,consoles};this.stamps.set(name,stamp);this.summaryCache=undefined;continue;
   }
   if(name==='queue.json'){
    if(!['waiting','running','complete','paused','stopped'].includes(data.phase)||!Number.isInteger(data.batch)||data.batch<0||data.batch>200||typeof data.updatedAt!=='string')continue;
    this.queueState={phase:data.phase,batch:data.batch,updatedAt:data.updatedAt};this.stamps.set(name,stamp);this.summaryCache=undefined;continue;
   }
   if(!Array.isArray(data.items)||data.items.length>15000)continue;
   if(name==='manifest.json'||name==='supplemental-manifest.json'){
    if(data.items.some((c:Cover)=>!isId(c.artifactId)||!/^[a-f0-9]{64}$/.test(c.alias)||!/^[a-f0-9]{64}$/.test(c.sha256)||!Number.isSafeInteger(c.byteSize)||c.byteSize<8||c.byteSize>1048576))continue;
    if(name==='manifest.json')this.primaryCovers=data.items;else this.supplementalCovers=data.items;
    const all=[...this.primaryCovers,...this.supplementalCovers];this.covers=new Map(all.map((c:Cover)=>[c.artifactId,c]));this.aliases=new Map(all.map((c:Cover)=>[c.alias,c]));
   }else{
    if(data.items.some((d:Description)=>{try{const u=new URL(d.sourceUrl);return !isId(d.artifactId)||typeof d.description!=='string'||d.description.length>8000||!['es','en'].includes(d.language)||!['Wikipedia','Wikidata','GameTDB'].includes(d.provider)||u.protocol!=='https:'||!['es.wikipedia.org','en.wikipedia.org','www.wikidata.org','www.gametdb.com'].includes(u.hostname)||(d.provider==='GameTDB'&&(u.hostname!=='www.gametdb.com'||!/^\/Wii\/[A-Z0-9]{6}$/.test(u.pathname)));}catch{return true;}}))continue;
    if(name==='metadata-extra.json')this.supplementalDescriptions=data.items;else this.primaryDescriptions=data.items;
    this.descriptions=new Map([...this.supplementalDescriptions,...this.primaryDescriptions].map((d:Description)=>[d.artifactId,d]));
    if(name==='metadata-extra.json'){this.stamps.set(name,stamp);this.summaryCache=undefined;continue;}
    this.metadataPhase=['idle','covers','descriptions','batch-complete','paused'].includes(data.progress?.phase)?data.progress.phase:'idle';this.metadataUpdatedAt=typeof data.progress?.updatedAt==='string'?data.progress.updatedAt:null;
    this.metadataProblem=['storage_budget','provider_rate_limit','provider_unavailable','provider_response_limit','worker_error','image_rejected','source_checksum_mismatch'].includes(data.progress?.problem)?data.progress.problem:null;
    this.taskPauses={};for(const name of ['covers','descriptions']){const pause=data.taskPauses?.[name];if(pause&&['provider_rate_limit','provider_unavailable','provider_response_limit'].includes(pause.problem))this.taskPauses[name]={problem:pause.problem,nextAttemptAt:Number.isSafeInteger(pause.nextAttemptAt)?pause.nextAttemptAt:null};}
   }
   this.stamps.set(name,stamp);this.summaryCache=undefined;
  }catch{/* Keep last valid metadata when a provider file is absent or invalid. */}
 }
 private pipeline(platformId?:string|string[],q?:string,ids?:string[]):Document[]{
  return [{$match:{ownerId:this.ownerId,...(ids?{_id:{$in:ids}}:{})}},
   {$lookup:{from:'variants',localField:'variantId',foreignField:'_id',as:'v'}},{$unwind:'$v'},{$match:{'v.ownerId':this.ownerId}},
   {$lookup:{from:'releases',localField:'v.releaseId',foreignField:'_id',as:'r'}},{$unwind:'$r'},{$match:{'r.ownerId':this.ownerId,'r.published':true,...(platformId?{'r.platformId':Array.isArray(platformId)?{$in:platformId}:platformId}:{})}},
   {$lookup:{from:'games',localField:'r.gameId',foreignField:'_id',as:'g'}},{$unwind:'$g'},{$match:{'g.ownerId':this.ownerId,'g.published':true,...(q?{'g.title':{$regex:searchLiteral(q),$options:'i'}}:{})}},
   {$lookup:{from:'platforms',localField:'r.platformId',foreignField:'_id',as:'p'}},{$unwind:'$p'},{$match:{'p.ownerId':this.ownerId,'p.enabled':true}},
  ];
 }
 private async readyIds(){const rows=await this.db.collection('transferJobs').find({ownerId:this.ownerId,state:'ready'}).toArray();const ids:string[]=[];for(const r of rows)if(!this.downloads||await this.downloads.localCopyExists(String(r._id),Number(r.totalBytes)))ids.push(String(r.artifactId));return ids;}
 private async sourceIds(){
  return this.downloads?.sourceArtifactIds()??[];
 }
 async list(query:{platformId?:string;platformGroup?:string;q?:string;status?:string;metadata?:string;page:number;limit:number;sort?:string}){
  await this.refresh();
  let ids:string[]|undefined;
  if(query.status==='available')ids=await this.sourceIds();
  if(query.status==='downloaded')ids=await this.readyIds();
  if(['missing','offline'].includes(query.status??''))ids=this.downloads?.sourceStateArtifactIds(query.status!)??[];
  const platform=query.platformGroup==='sega16'?await this.segaIds():query.platformId;
  const pipeline=this.pipeline(platform,query.q,ids);
  if(query.status==='unknown')pipeline.push({$match:{_id:{$nin:this.downloads?.sourceObservedArtifactIds()??[]}}});
  const hasDescription={$or:[{'g.description':{$type:'string',$ne:''}},{_id:{$in:[...this.descriptions.keys()]}}]};
  if(query.metadata==='covered')pipeline.push({$match:{_id:{$in:[...this.covers.keys()]}}});
  if(query.metadata==='missing-cover')pipeline.push({$match:{_id:{$nin:[...this.covers.keys()]}}});
  if(query.metadata==='described')pipeline.push({$match:hasDescription});
  if(query.metadata==='missing-description')pipeline.push({$match:{$nor:[hasDescription]}});
  if(query.sort==='covers')pipeline.push({$set:{_cover:{$cond:[{$in:['$_id',[...this.covers.keys()]]},1,0]}}});
  pipeline.push({$sort:{...(query.sort==='covers'?{_cover:-1}:{}),'g.title':1,_id:1}},{$facet:{total:[{$count:'count'}],items:[{$skip:(query.page-1)*query.limit},{$limit:query.limit},{$project:{_cover:0}}]}});
  const [result]=await this.db.collection('artifacts').aggregate(pipeline,{maxTimeMS:10000}).toArray();
  const items=await this.decorate(result.items);return {items,total:result.total[0]?.count??0,page:query.page,limit:query.limit};
 }
 private async decorate(rows:Document[]){
  const ready=await this.db.collection('transferJobs').find({ownerId:this.ownerId,state:'ready',artifactId:{$in:rows.map(r=>r._id)}}).sort({updatedAt:-1}).toArray();const jobs=new Map();for(const j of ready)if(!jobs.has(j.artifactId)&&(!this.downloads||await this.downloads.localCopyExists(String(j._id),Number(j.totalBytes))))jobs.set(j.artifactId,j);
  return rows.map(row=>{
   const cover=this.covers.get(row._id),description=this.descriptions.get(row._id),job=jobs.get(row._id),availability=this.downloads?.availability(row._id,row.byteSize)??{available:false,reason:'source_unavailable',sources:[],preferredSource:null,maxFileBytes:0};
   return {id:row._id,gameId:row.g._id,title:row.g.title,originalTitle:row.g.originalTitle??null,filename:row.label,description:row.g.description??description?.description??null,descriptionSource:row.g.description?null:description?{url:description.sourceUrl,provider:description.provider,language:description.language,license:description.license,revision:description.revision,entityId:description.entityId,retrievedAt:description.retrievedAt,matchEvidence:description.matchEvidence}:null,genres:row.g.genres??[],publisher:row.r.publisher??null,developer:row.r.developer??null,releaseDate:row.r.releaseDate??null,edition:row.r.edition,regions:row.v.regions??[],revision:row.v.revision??null,platform:{id:row.p._id,name:row.p.name},format:row.format,byteSize:row.byteSize,languages:row.v.languages??[],filenameLanguages:filenameLanguages(row.label),languageEvidence:row.v.languageEvidence,variantKind:row.v.kind,availability,state:job?'downloaded':availability.available?'available':'cataloged',download:job?{id:job._id,sha256:job.sha256,verifiedAt:job.updatedAt}:null,cover:cover?{url:'/api/v1/catalog/covers/'+cover.alias,provider:cover.provider,attribution:cover.attribution}:null};
  });
 }
 private async segaIds(){const rows=await this.db.collection('platforms').find({ownerId:this.ownerId,enabled:true},{projection:{_id:1,name:1}}).toArray();return rows.filter(p=>isSega16(p.name)).map(p=>String(p._id));}
 private groupRows?:{expires:number;rows:Document[]};private groupRowsPending?:Promise<Document[]>;
 private groupedRows?:{rows:Document[];edits:string;value:ReturnType<typeof groupCatalogRows>};
 invalidate(){this.groupRows=undefined;this.summaryCache=undefined;}
 private async groups(){
  await this.refresh();
  if(!this.groupRows||this.groupRows.expires<Date.now()){
   const projection:Record<string,0>={};for(const prefix of ['','g.','v.','r.','p.'])for(const field of ['createdAt','updatedAt','ownerId','version'])projection[prefix+field]=0;
   if(!this.groupRowsPending)this.groupRowsPending=indexedCatalogRows(this.db,this.ownerId,()=>this.db.collection('artifacts').aggregate([...this.pipeline(),{$project:projection}],{maxTimeMS:15000}).toArray()).then(rows=>{this.groupRows={expires:Date.now()+60000,rows};return rows;}).finally(()=>{this.groupRowsPending=undefined;});
   await this.groupRowsPending;
  }
  const rows=this.groupRows!.rows;
  const edits=await this.db.collection('catalogEdits').find({ownerId:this.ownerId}).limit(15000).toArray();
  const key=JSON.stringify(edits);if(this.groupedRows?.rows===rows&&this.groupedRows.edits===key)return this.groupedRows.value;
  const value=groupCatalogRows(rows,edits as unknown as CatalogEdit[],this.automaticTitles);this.groupedRows={rows,edits:key,value};return value;
 }
 async grouped(query:{platformId?:string;platformGroup?:string;q?:string;status?:string;metadata?:string;page:number;limit:number;sort?:string}){
  let groups=await this.groups();const ready=new Set(await this.readyIds()),available=new Set(await this.sourceIds());
  if(query.platformId)groups=groups.filter(g=>g.members.some(r=>r.p._id===query.platformId));
  if(query.platformGroup==='sega16')groups=groups.filter(g=>g.members.some(r=>isSega16(r.p.name)));
  if(query.q){const text=query.q.toLocaleLowerCase();groups=groups.filter(g=>g.title.toLocaleLowerCase().includes(text)||g.members.some(r=>r.label.toLocaleLowerCase().includes(text)));}
  if(['missing','offline','unknown'].includes(query.status??''))groups=groups.filter(g=>g.members.some(r=>(this.downloads?.sourceObservation(String(r._id))?.state??'unknown')===query.status));
  const covered=(g:typeof groups[number])=>g.members.some(r=>this.covers.has(r._id))||!!(g.edit?.coverArtifactId&&this.covers.has(g.edit.coverArtifactId));
  const described=(g:typeof groups[number])=>!!g.edit?.description||g.members.some(r=>r.g.description||this.descriptions.has(r._id));
  groups=groups.filter(g=>(query.status!=='available'||g.members.some(r=>available.has(r._id)))&&(query.status!=='downloaded'||g.members.some(r=>ready.has(r._id)))&&(query.metadata!=='covered'||covered(g))&&(query.metadata!=='missing-cover'||!covered(g))&&(query.metadata!=='described'||described(g))&&(query.metadata!=='missing-description'||!described(g)));
  groups.sort((a,b)=>(query.sort==='covers'?Number(covered(b))-Number(covered(a)):0)||a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
  const total=groups.length,files=groups.reduce((n,g)=>n+g.members.length,0),selected=groups.slice((query.page-1)*query.limit,query.page*query.limit);
  const representatives=selected.map(g=>g.members.find(r=>this.covers.has(r._id))??g.members[0]);
  const decorated=await this.decorate(representatives);
  const items=[];for(const [position,g] of selected.entries()){const item=decorated[position];
   const coverId=g.edit?.coverArtifactId,cover=coverId?this.covers.get(coverId):undefined;
   const platforms=[...new Map(g.members.map(r=>[String(r.p._id),{id:String(r.p._id),name:String(r.p.name)}])).values()].sort((a,b)=>a.name.localeCompare(b.name));
   items.push({...item,groupId:g.id,title:g.title,description:g.edit?.description??item.description,descriptionSource:g.edit?.description?null:item.descriptionSource,cover:cover?{url:'/api/v1/catalog/covers/'+cover.alias,provider:cover.provider,attribution:cover.attribution}:item.cover,platforms,versionCount:g.members.length,state:g.members.some(r=>ready.has(r._id))?'downloaded':g.members.some(r=>available.has(r._id))?'available':'cataloged'});
   if(g.edit?.manualCoverSha)items.at(-1)!.cover={url:'/api/v1/catalog/manual-covers/'+g.edit.manualCoverSha,provider:'Libretro thumbnails',attribution:'Seleccion manual; derechos de sus titulares.'};
  }return {items,total,files,page:query.page,limit:query.limit};
 }
 async groupedDetail(id:string){
  const groups=await this.groups(),group=groups.find(g=>g.members.some(r=>r._id===id));if(!group)return null;
  const selected=await this.detail(id);if(!selected)return null;
  const versions=await this.decorate(group.members),edits=await this.db.collection('catalogEdits').findOne({ownerId:this.ownerId,artifactId:id});
  const platformVersions=[...new Map(versions.map(v=>[v.platform.id,v.platform])).values()].sort((a,b)=>a.name.localeCompare(b.name)).map(platform=>{
   const files=versions.filter(v=>v.platform.id===platform.id),representative=files.find(v=>v.cover)??files[0],description=files.find(v=>v.description);
   return {platform,title:representative.title,cover:representative.cover,description:description?.description??null,descriptionSource:description?.descriptionSource??null,versions:files};
  });
  const memberIds=new Set(versions.map(v=>v.id));
  const links=await this.db.collection('catalogEdits').find({ownerId:this.ownerId,artifactId:{$in:[...memberIds]},groupWithArtifactId:{$in:[...memberIds]},separate:false}).sort({_id:1}).toArray();
  const manualLinks=links.map(link=>({id:link._id,version:link.version,artifactId:link.artifactId,groupWithArtifactId:link.groupWithArtifactId}));
  if(group.edit?.manualCoverSha){selected.cover={url:'/api/v1/catalog/manual-covers/'+group.edit.manualCoverSha,provider:'Libretro thumbnails',attribution:'Seleccion manual; derechos de sus titulares.'};Object.assign(selected,{manualCoverSha:group.edit.manualCoverSha});}
  const cover=group.edit?.manualCoverSha?undefined:group.edit?.coverArtifactId?this.covers.get(group.edit.coverArtifactId):undefined;
  return {...selected,title:group.title,description:group.edit?.description??selected.description??versions.find(v=>v.description)?.description??null,descriptionSource:group.edit?.description?null:selected.descriptionSource??versions.find(v=>v.description)?.descriptionSource??null,cover:cover?{url:'/api/v1/catalog/covers/'+cover.alias,provider:cover.provider,attribution:cover.attribution}:selected.cover??versions.find(v=>v.cover)?.cover??null,groupId:group.id,versions,platformVersions,manualLinks,editor:edits?{id:edits._id,version:edits.version,displayTitle:edits.displayTitle,description:edits.description,coverArtifactId:edits.coverArtifactId,groupWithArtifactId:edits.groupWithArtifactId,separate:edits.separate}:null};
 }
 async detail(id:string){
  await this.refresh();
  const rows=await this.db.collection('artifacts').aggregate([...this.pipeline(undefined,undefined,[id]),{$limit:1}],{maxTimeMS:3000}).toArray();
  const item=(await this.decorate(rows))[0];if(!item)return null;
  const location=this.layout.find(x=>x.artifactId===id);
  const relatedIds=location?this.layout.filter(x=>x.group===location.group).map(x=>x.artifactId):[];
  let alternatives:Document[]=[];
  if(isSega16(item.platform.name))alternatives=await this.db.collection('artifacts').aggregate([...this.pipeline(await this.segaIds()),{$match:{'g.title':{$regex:'^'+searchLiteral(item.title)+'$',$options:'i'}}},{$limit:30}],{maxTimeMS:5000}).toArray();
  const packageRows=relatedIds.length?await this.db.collection('artifacts').aggregate([...this.pipeline(undefined,undefined,relatedIds)],{maxTimeMS:3000}).toArray():[];
  return {...item,alternatives:alternatives.map(r=>({id:r._id,filename:r.label,platform:r.p.name,byteSize:r.byteSize,identity:r._id===id?'selected':r.sha256&&rows[0].sha256&&r.sha256===rows[0].sha256?'same-checksum':'unverified'})),package:location?{folder:location.folder,role:location.role,evidence:location.evidence,files:packageRows.map(r=>({id:r._id,filename:r.label,byteSize:r.byteSize,role:this.layout.find(x=>x.artifactId===r._id)?.role??'unknown'}))}:null};
 }
 async jobs(){
  return this.db.collection('transferJobs').aggregate([
   {$match:{ownerId:this.ownerId}},{$sort:{createdAt:-1,_id:1}},{$limit:50},
   {$lookup:{from:'artifacts',localField:'artifactId',foreignField:'_id',as:'a'}},{$unwind:'$a'},
   {$replaceRoot:{newRoot:{$mergeObjects:['$a',{_job:{id:'$_id',state:'$state',bytesDone:'$bytesDone',totalBytes:'$totalBytes',sha256:'$sha256',errorCode:'$errorCode',updatedAt:'$updatedAt'}}]}}},
   ...this.pipeline(),{$project:{_id:0,artifactId:'$_id',title:'$g.title',platformName:'$p.name',job:'$_job'}},
  ],{maxTimeMS:5000}).toArray();
 }
 private summaryCache?:{expires:number;value:unknown};
 async summary(){
  await this.refresh();
  if(this.summaryCache&&this.summaryCache.expires>Date.now())return this.summaryCache.value;
  const rows=await this.db.collection('artifacts').aggregate([...this.pipeline(),{$group:{_id:{id:'$p._id',name:'$p.name'},files:{$push:{id:'$_id',bytes:'$byteSize',description:'$g.description'}}}}],{maxTimeMS:10000}).toArray();
  const ready=new Set(await this.readyIds());let total=0,available=0,downloaded=0,covered=0;
  const platforms=rows.map(row=>{let a=0,d=0,c=0,s=0;for(const file of row.files){if(this.downloads?.availability(file.id,file.bytes).available)a++;if(ready.has(file.id))d++;if(this.covers.has(file.id)){covered++;c++;}if(file.description||this.descriptions.has(file.id))s++;}total+=row.files.length;available+=a;downloaded+=d;return {...row._id,count:row.files.length,available:a,downloaded:d,covered:c,described:s};}).sort((a,b)=>a.name.localeCompare(b.name));
  const enabled=await this.db.collection('platforms').find({ownerId:this.ownerId,enabled:true},{projection:{_id:1,name:1}}).toArray();
  const known=new Set(platforms.map(p=>p.id));for(const p of enabled)if(!known.has(p._id))platforms.push({id:p._id,name:p.name,count:0,available:0,downloaded:0,covered:0,described:0});
  platforms.sort((a,b)=>a.name.localeCompare(b.name));
  const value={total,available,downloaded,covered,described:platforms.reduce((n,p)=>n+p.described,0),discovery:this.discovery,metadataProgress:{phase:this.metadataPhase,problem:this.metadataProblem,updatedAt:this.metadataUpdatedAt,queue:this.queueState,taskPauses:this.taskPauses,recovery:this.recovery,titles:this.titleProgress,covers:this.coverTask},platforms};this.summaryCache={expires:Date.now()+5000,value};return value;
 }
 async cover(alias:string,variant?:'thumbnail'|'detail'){
  await this.refresh();
  const cover=this.aliases.get(alias);if(!cover||!this.mediaRoot)return null;
  const visible=await this.db.collection('artifacts').aggregate([...this.pipeline(undefined,undefined,[cover.artifactId]),{$limit:1},{$project:{_id:1}}],{maxTimeMS:3000}).next();if(!visible)return null;
  if(variant){const optimized=await coverVariant(this.mediaRoot,cover.sha256,variant);if(optimized)return {...optimized,mime:'image/webp'};}
  const file=resolve(this.mediaRoot,alias+'.png');try{const info=await lstat(file);if(!info.isFile()||info.isSymbolicLink()||info.size!==cover.byteSize)return null;const bytes=await readFile(file);if(!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||createHash('sha256').update(bytes).digest('hex')!==cover.sha256)return null;return {bytes,etag:cover.sha256,mime:'image/png'};}catch{return null;}
 }
}
