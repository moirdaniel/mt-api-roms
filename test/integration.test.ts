import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {MongoClient} from 'mongodb';
import {buildApp} from '../src/app.js';
import {configuration} from '../src/config.js';
import {initializeDatabase} from '../src/database.js';
import {entities} from '../src/models.js';
import {applyImport,importPlan} from '../src/adapters/nas-import.js';

const enabled=process.env.MONGO_DB==='apiroms_test';
let client:MongoClient,app:Awaited<ReturnType<typeof buildApp>>,config:Awaited<ReturnType<typeof configuration>>;
let platform:string,game:string,release:string,variant:string,artifact:string;
const adminPath=(name:string)=>'/api/v1/admin/'+name;
async function call(method:'GET'|'POST'|'PATCH'|'DELETE',url:string,payload?:unknown,key='admin',headers:Record<string,string>={}){
  const authorization=key==='admin'?config.adminKey:key==='device'?config.deviceKey:key;
  return app.inject({method,url,payload:payload as Record<string,unknown>,headers:{...(key?{authorization:'Bearer '+authorization}:{}),...headers}});
}
async function create(name:string,body:unknown){const r=await call('POST',adminPath(name),body);assert.equal(r.statusCode,201,r.body);return r.json();}
before(async()=>{
  if(!enabled)return;
  config=await configuration();assert.equal(config.dbName,'apiroms_test');
  client=new MongoClient(config.uri,{maxPoolSize:3,serverSelectionTimeoutMS:5000});await client.connect();
  const db=client.db(config.dbName);for(const c of await db.listCollections().toArray())await db.dropCollection(c.name);
  app=await buildApp({db,ownerId:config.ownerId,adminKey:config.adminKey,deviceKey:config.deviceKey});await app.ready();
});
after(async()=>{
  if(!enabled)return;
  try{await app?.close();if(client){assert.equal(config.dbName,'apiroms_test');const db=client.db(config.dbName);for(const c of await db.listCollections().toArray())await db.dropCollection(c.name);}}
  finally{await client?.close();}
});
const integration=(name:string,fn:()=>Promise<void>)=>test(name,{skip:!enabled},fn);
integration('reviewed Drive import reuses an existing console and is idempotent',async()=>{
 const db=client.db(config.dbName),owner=config.ownerId;
 const console=await create('platforms',{slug:'review-virtual-boy',name:'Review Virtual Boy',manufacturer:'Nintendo',extensions:['vb'],enabled:true});
 const rows=[{library:'Review Virtual Boy',libraryId:'drive-review-virtualboy',fileId:'review-one',path:'Game.vb',extension:'vb',name:'Game.vb',bytes:12}];
 const first=await applyImport(db,rows,owner);assert.ok(first.inserted>0);
 const second=await applyImport(db,rows,owner);assert.equal(second.inserted,0);
 assert.equal(await db.collection('platforms').countDocuments({ownerId:owner,name:'Review Virtual Boy'}),1);
 const releaseId=[...importPlan(rows,owner).docs.get('releases')!.keys()][0];
 assert.equal((await db.collection('releases').findOne({_id:releaseId as never}))?.platformId,console.id);
});
integration('grouped catalog preserves artifact IDs and supports authorized reversible editorial overrides',async()=>{
 const db=client.db(config.dbName),owner=config.ownerId;
 const rows=['Editorial Game (USA).nes','Editorial Game (Europe) (En,Es).nes','Editorial Other.nes'].map((name,i)=>({library:'Editorial NES',libraryId:'editorial-lib',fileId:'editorial-'+i,path:name,extension:'nes',name,bytes:12}));
 const plan=importPlan(rows,owner);await applyImport(db,rows,owner);
 const artifacts=[...plan.docs.get('artifacts')!.values()],first=artifacts.find(a=>a.label===rows[0].name)!;
 const list=(await call('GET','/api/v1/catalog/grouped?q=Editorial&page=1&limit=24')).json();assert.equal(list.total,2);assert.equal(list.files,3);
 const detail=(await call('GET','/api/v1/catalog/grouped/'+first._id)).json();assert.equal(detail.versions.length,2);assert.ok(detail.versions.some((v:{id:string})=>v.id===first._id));
 const payload={artifactId:first._id,displayTitle:'My editorial title',description:'Manual description',separate:false};
 assert.equal((await call('POST','/api/v1/admin/catalog-edits',payload,'device')).statusCode,403);
 const created=await create('catalog-edits',payload);let edited=(await call('GET','/api/v1/catalog/grouped/'+first._id)).json();assert.equal(edited.title,payload.displayTitle);assert.equal(edited.description,payload.description);
 assert.equal((await call('PATCH','/api/v1/admin/catalog-edits/'+created.id,{separate:true},'admin',{'if-match':'"9"'})).statusCode,412);
 assert.equal((await call('PATCH','/api/v1/admin/catalog-edits/'+created.id,{separate:true},'admin',{'if-match':'"1"'})).statusCode,200);
 edited=(await call('GET','/api/v1/catalog/grouped/'+first._id)).json();assert.equal(edited.versions.length,1);
 assert.equal((await db.collection('artifacts').findOne({_id:first._id as never}))!.label,rows[0].name);
 await db.collection('catalogEdits').deleteOne({_id:created.id as never});
 for(const [name,docs]of plan.docs)await db.collection<import('../src/database.js').Stored>(name).deleteMany({_id:{$in:[...docs.keys()]}});
});

integration('manual cross-platform versions preserve per-platform data and downloads and can be unlinked',async()=>{
 const db=client.db(config.dbName);
 const make=async(slug:string,description:string)=>{
  const p=await create('platforms',{slug,name:slug,manufacturer:'Test',extensions:['zip']});
  const g=await create('games',{title:'Cross-platform Aladdin',description,published:true});
  const r=await create('releases',{gameId:g.id,platformId:p.id,edition:'Original',published:true});
  const v=await create('variants',{releaseId:r.id,label:'Original',kind:'original',languageEvidence:'unknown',languages:[]});
  const a=await create('artifacts',{variantId:v.id,format:'zip',byteSize:1024,label:'Cross-platform Aladdin (USA).zip',verification:'unverified'});
  return {p,g,r,v,a};
 };
 const a=await make('cross-nes','NES description'),b=await make('cross-snes','SNES description');
 await app.close();app=await buildApp({db,ownerId:config.ownerId,adminKey:config.adminKey,deviceKey:config.deviceKey});await app.ready();
 const jobId=randomUUID(),now=new Date();await db.collection('transferJobs').insertOne({_id:jobId as never,ownerId:config.ownerId,artifactId:b.a.id,idempotencyKey:'cross-platform-job',state:'ready',bytesDone:1024,totalBytes:1024,sha256:'a'.repeat(64),sourceFingerprint:'b'.repeat(64),errorCode:null,cancelRequested:false,version:1,createdAt:now,updatedAt:now});
 const before=await db.collection('artifacts').find({_id:{$in:[a.a.id,b.a.id]} as never}).sort({_id:1}).toArray();
 const jobBefore=await db.collection('transferJobs').findOne({_id:jobId as never});
 const payload={artifactId:a.a.id,groupWithArtifactId:b.a.id,separate:false};
 assert.equal((await call('POST','/api/v1/admin/catalog-edits',payload,'device')).statusCode,403);
 assert.equal((await call('POST','/api/v1/admin/catalog-edits',{...payload,groupWithArtifactId:a.a.id})).statusCode,422);
 assert.equal((await call('POST','/api/v1/admin/catalog-edits',{...payload,groupWithArtifactId:randomUUID()})).statusCode,422);
 const edit=await create('catalog-edits',payload);
 const response=await call('GET','/api/v1/catalog/grouped/'+a.a.id);assert.equal(response.statusCode,200,response.body);const joined=response.json();
 assert.equal(joined.versions.length,2);assert.equal(joined.platformVersions.length,2);assert.equal(joined.manualLinks.length,1);
 assert.equal(joined.platformVersions.find((p:{platform:{id:string}})=>p.platform.id===a.p.id).description,'NES description');
 assert.equal(joined.platformVersions.find((p:{platform:{id:string}})=>p.platform.id===b.p.id).description,'SNES description');
 assert.equal(joined.versions.find((v:{id:string})=>v.id===b.a.id).download.id,jobId);
 const filtered=(await call('GET','/api/v1/catalog/grouped?platformId='+b.p.id)).json();
 assert.equal(filtered.total,1);assert.equal(filtered.items[0].platforms.length,2);
 assert.equal((await call('PATCH','/api/v1/admin/catalog-edits/'+edit.id,{groupWithArtifactId:null},'admin',{'if-match':'"9"'})).statusCode,412);
 assert.equal((await call('PATCH','/api/v1/admin/catalog-edits/'+edit.id,{groupWithArtifactId:null},'admin',{'if-match':'"1"'})).statusCode,200);
 const unlinked=(await call('GET','/api/v1/catalog/grouped/'+a.a.id)).json();assert.equal(unlinked.versions.length,1);assert.equal(unlinked.manualLinks.length,0);
 assert.deepEqual(await db.collection('artifacts').find({_id:{$in:[a.a.id,b.a.id]} as never}).sort({_id:1}).toArray(),before);
 assert.deepEqual(await db.collection('transferJobs').findOne({_id:jobId as never}),jobBefore);
 await db.collection('catalogEdits').deleteOne({_id:edit.id as never});await db.collection('transferJobs').deleteOne({_id:jobId as never});
 for(const fixture of [a,b])for(const [collection,entity]of [['artifacts',fixture.a],['variants',fixture.v],['releases',fixture.r],['games',fixture.g],['platforms',fixture.p]] as const)await db.collection(collection).deleteOne({_id:entity.id as never});
});

integration('NAS import resumes partial batches, preserves edits and rejects conflicting aliases',async()=>{
 const db=client.db(config.dbName),owner=config.ownerId;
 const row={library:'Import NES',libraryId:'import-lib',fileId:'file1',path:'test.nes',extension:'nes',name:'test.nes',bytes:12};
 const plan=importPlan([row],owner);
 const staged=[...plan.docs.get('artifacts')!.values()][0];
 await db.collection('artifacts').insertOne(staged);
 const first=await applyImport(db,[row],owner);assert.equal(first.inserted,5);
 const game=[...plan.docs.get('games')!.values()][0];
 await db.collection('games').updateOne({_id:game._id as never},{$set:{title:'Manual title'}});
 assert.equal((await applyImport(db,[row],owner)).inserted,0);
 assert.equal((await db.collection('games').findOne({_id:game._id as never}))!.title,'Manual title');
 const alias=[...plan.docs.get('legacyAliases')!.values()][0];
 await db.collection('legacyAliases').updateOne({_id:alias._id as never},{$set:{entityId:randomUUID()}});
 await assert.rejects(applyImport(db,[row],owner),/alias conflict/);
 for(const [name,rows] of plan.docs)await db.collection<import('../src/database.js').Stored>(name).deleteMany({_id:{$in:[...rows.keys()]}});
});

integration('health, capabilities and OpenAPI document active endpoints only',async()=>{
  assert.equal((await call('GET','/health/live',undefined,'')).statusCode,200);
  assert.equal((await call('GET','/health/ready',undefined,'')).statusCode,200);
  const caps=(await call('GET','/api/v1/capabilities',undefined,'device')).json();assert.equal(caps.downloads,false);assert.equal(caps.catalog,true);
  const spec=(await call('GET','/openapi.json',undefined,'')).json();assert.equal(spec.info.title,'apiRoms');assert.ok(spec.paths['/api/v1/games']);assert.equal(spec.paths['/api/v1/preparations'],undefined);
  assert.equal(spec.paths['/api/v1/assets/{id}'].get.responses['200'].content['application/json'].schema.properties.storageKey,undefined);
  assert.equal((await call('GET','/docs/',undefined,'')).statusCode,200);
});
integration('device cannot administer, missing/wrong key cannot read private catalog',async()=>{
  for(const key of ['', '0'.repeat(64)])assert.equal((await call('GET','/api/v1/games',undefined,key)).statusCode,401);
  assert.equal((await call('GET',adminPath('games'),undefined,'device')).statusCode,403);
  assert.equal((await call('POST',adminPath('games'),{title:'Denied'},'device')).statusCode,403);
});
integration('create the real hierarchy of metadata without any ROM data',async()=>{
  platform=(await create('platforms',{slug:'gba',name:'Game Boy Advance',manufacturer:'Nintendo',extensions:['gba']})).id;
  game=(await create('games',{title:'Integration fixture',published:true})).id;
  release=(await create('releases',{gameId:game,platformId:platform,edition:'Original',published:true})).id;
  variant=(await create('variants',{releaseId:release,label:'Europe',kind:'original',languageEvidence:'unknown',languages:[]})).id;
  artifact=(await create('artifacts',{variantId:variant,format:'gba',byteSize:1024,label:'Metadata fixture',verification:'unverified'})).id;
  const detail=await call('GET','/api/v1/artifacts/'+artifact,undefined,'device');assert.equal(detail.statusCode,200);assert.equal(detail.json().verification,'unverified');assert.equal(detail.json().ownerId,undefined);assert.equal(detail.json().sourceLocations,undefined);
});
integration('unique platform identity is enforced by Mongo and maps to conflict',async()=>{
  const r=await call('POST',adminPath('platforms'),{slug:'gba',name:'Duplicate',manufacturer:'N',extensions:['gba']});assert.equal(r.statusCode,409);assert.equal(r.json().error.code,'duplicate');assert.ok(!r.body.includes('E11000'));
});
integration('references cannot be missing or belong to another owner',async()=>{
  const r=await call('POST',adminPath('releases'),{gameId:randomUUID(),platformId:platform,edition:'Bad'});assert.equal(r.statusCode,422);
  const other=randomUUID();await client.db(config.dbName).collection('games').insertOne({_id:other as never,ownerId:randomUUID(),title:'Foreign',published:true,version:1,createdAt:new Date(),updatedAt:new Date()});
  assert.equal((await call('GET','/api/v1/games/'+other,undefined,'device')).statusCode,404);
  assert.equal((await call('POST',adminPath('releases'),{gameId:other,platformId:platform,edition:'Bad'})).statusCode,422);
});
integration('unknown fields, NoSQL operators, traversal and client IDs rejected',async()=>{
  for(const body of [{title:'X',ownerId:config.ownerId},{title:{$ne:null}},{title:'X',_id:randomUUID()}])assert.equal((await call('POST',adminPath('games'),body)).statusCode,400);
  assert.equal((await call('GET','/api/v1/games?filter[$ne]=x')).statusCode,400);
  assert.equal((await call('POST',adminPath('assets'),{kind:'cover',storageKey:'../save',mimeType:'image/png',byteSize:12,provider:'test'})).statusCode,422);
});
integration('optimistic updates preserve immutable references and reject stale version',async()=>{
  let r=await call('PATCH',adminPath('games')+'/'+game,{description:'New'});assert.equal(r.statusCode,428);
  r=await call('PATCH',adminPath('games')+'/'+game,{description:'New'},'admin',{'if-match':'"1"'});assert.equal(r.statusCode,200);assert.equal(r.headers.etag,'"2"');
  assert.equal((await call('PATCH',adminPath('games')+'/'+game,{description:'Lost update'},'admin',{'if-match':'"1"'})).statusCode,412);
  assert.equal((await call('PATCH',adminPath('releases')+'/'+release,{gameId:randomUUID()},'admin',{'if-match':'"1"'})).statusCode,400);
});
integration('unpublished editions and disabled platforms are not available to devices',async()=>{
  const before=(await call('GET','/api/v1/games/'+game+'/releases',undefined,'device')).json();assert.equal(before.items.length,1);
  await call('PATCH',adminPath('platforms')+'/'+platform,{enabled:false},'admin',{'if-match':'"1"'});
  assert.equal((await call('GET','/api/v1/games/'+game+'/releases',undefined,'device')).json().items.length,0);
  assert.equal((await call('GET','/api/v1/artifacts/'+artifact,undefined,'device')).statusCode,404);
  await call('PATCH',adminPath('platforms')+'/'+platform,{enabled:true},'admin',{'if-match':'"2"'});
  assert.equal((await call('GET','/api/v1/releases/'+release+'/variants',undefined,'device')).json().items.length,1);
  assert.equal((await call('GET','/api/v1/variants/'+variant+'/artifacts',undefined,'device')).json().items.length,1);
});
integration('mods require an original variant of the same release, language is not invented',async()=>{
  assert.equal((await call('POST',adminPath('variants'),{releaseId:release,label:'Mod',kind:'mod',languageEvidence:'unknown'})).statusCode,422);
  const translated=await create('variants',{releaseId:release,label:'Translation',kind:'translation',baseVariantId:variant,languages:['es'],languageEvidence:'verified'});assert.deepEqual(translated.languages,['es']);
  assert.equal((await call('POST',adminPath('variants'),{releaseId:release,label:'Original',kind:'original',baseVariantId:variant,languageEvidence:'unknown'})).statusCode,422);
  assert.equal((await call('POST',adminPath('artifacts'),{variantId:variant,format:'gba',label:'False ready',byteSize:1,verification:'verified'})).statusCode,400);
});
integration('pagination is bounded, cursor cannot be reused with another filter',async()=>{
  for(let i=0;i<4;++i)await create('games',{title:'Page '+i,published:true});
  const r=(await call('GET','/api/v1/games?limit=2',undefined,'device')).json();assert.equal(r.items.length,2);assert.ok(r.nextCursor);
  const next=(await call('GET','/api/v1/games?limit=2&cursor='+r.nextCursor,undefined,'device')).json();assert.equal(next.items.length,2);assert.ok(!next.items.some((i:{id:string})=>r.items.some((j:{id:string})=>i.id===j.id)));
  assert.equal((await call('GET','/api/v1/games?limit=61',undefined,'device')).statusCode,400);
  assert.equal((await call('GET','/api/v1/games?q=Page&cursor='+r.nextCursor,undefined,'device')).statusCode,400);
  const filtered=(await call('GET','/api/v1/games?platformId='+platform,undefined,'device')).json();assert.equal(filtered.items.length,1);assert.equal(filtered.items[0].id,game);
  assert.equal((await call('GET','/api/v1/games?q=.*',undefined,'device')).json().items.length,0);
});
integration('legacy file alias and source location preserve identity without a cloud connection',async()=>{
  const account=await create('source-accounts',{provider:'gdrive',label:'Fixture only'});
  await create('libraries',{name:'GBA fixture',platformId:platform,roots:[{accountId:account.id,folderId:'folder'}]});
  const location={artifactId:artifact,accountId:account.id,providerFileId:'file',sourceVersion:'v1',relativePath:'gba/test.gba'};
  await create('source-locations',location);assert.equal((await call('POST',adminPath('source-locations'),location)).statusCode,409);
  const alias={namespace:'nas-file-v1',value:'a'.repeat(64),entityType:'artifacts',entityId:artifact};await create('legacy-aliases',alias);assert.equal((await call('POST',adminPath('legacy-aliases'),alias)).statusCode,409);
  assert.equal((await call('POST',adminPath('source-accounts'),{provider:'gdrive',label:'No secrets',password:'forbidden'})).statusCode,400);
});
integration('all model validators exist and reject invalid direct database documents',async()=>{
  const db=client.db(config.dbName);for(const name of Object.keys(entities))assert.ok(await db.listCollections({name}).next());
  await assert.rejects(()=>db.collection('artifacts').insertOne({label:'invalid'}));
  await assert.rejects(()=>db.collection('artifacts').insertOne({_id:randomUUID() as never,ownerId:config.ownerId,variantId:variant,format:'gba',byteSize:1.5,label:'Fractional bytes',verification:'unverified',version:1,createdAt:new Date(),updatedAt:new Date()}));
  await initializeDatabase(db);
});
integration('public detail routes enforce visibility and never reveal an asset storage key',async()=>{
  for(const path of ['/api/v1/platforms/'+platform,'/api/v1/releases/'+release,'/api/v1/variants/'+variant])assert.equal((await call('GET',path,undefined,'device')).statusCode,200);
  const asset=await create('assets',{kind:'cover',storageKey:'covers/test.png',mimeType:'image/png',byteSize:100,provider:'fixture'});
  assert.equal((await call('GET','/api/v1/assets/'+asset.id,undefined,'device')).statusCode,404);
  const doc=await call('GET',adminPath('games')+'/'+game);
  await call('PATCH',adminPath('games')+'/'+game,{coverAssetId:asset.id},'admin',{'if-match':doc.headers.etag as string});
  const pub=await call('GET','/api/v1/assets/'+asset.id,undefined,'device');assert.equal(pub.statusCode,200);assert.equal(pub.json().storageKey,undefined);
});
integration('unimplemented jobs and downloads cannot pretend to run; deleting entities is disabled',async()=>{
  for(const path of ['/api/v1/preparations','/api/v1/download-tickets','/api/v1/admin/devices'])assert.equal((await call('POST',path,{})).statusCode,404);
  assert.equal((await call('DELETE',adminPath('games')+'/'+game)).statusCode,404);
});
integration('visual catalog sessions remain private, viewer-only and scoped to visible files',async()=>{
 assert.equal((await call('GET','/api/v1/catalog/summary',undefined,'')).statusCode,401);
 const login=await app.inject({method:'POST',url:'/catalog/login',headers:{host:'127.0.0.1:18861',origin:'http://127.0.0.1:18861'},payload:{key:config.deviceKey}});
 assert.equal(login.statusCode,200);const cookie=String(login.headers['set-cookie']).split(';')[0];
 const summary=await app.inject({url:'/api/v1/catalog/summary',headers:{cookie}});assert.equal(summary.statusCode,200);assert.ok(summary.json().platforms.length>0);
 const list=await app.inject({url:'/api/v1/catalog?limit=1',headers:{cookie}});assert.equal(list.statusCode,200);assert.ok(list.json().items.length<=1);assert.equal(list.json().items[0]?.ownerId,undefined);
 const denied=await app.inject({method:'POST',url:'/api/v1/admin/games',headers:{cookie},payload:{title:'Not allowed'}});assert.equal(denied.statusCode,401);
 const cross=await app.inject({method:'POST',url:'/catalog/logout',headers:{cookie,host:'127.0.0.1:18861',origin:'https://untrusted.example'},payload:{}});assert.equal(cross.statusCode,403);
 const logout=await app.inject({method:'POST',url:'/catalog/logout',headers:{cookie,host:'127.0.0.1:18861'},payload:{}});assert.equal(logout.statusCode,200);
 assert.equal((await app.inject({url:'/api/v1/catalog/summary',headers:{cookie}})).statusCode,401);
});
integration('catalog detail preserves editorial metadata and empty enabled platforms have zero files',async()=>{
 const p=await create('platforms',{slug:'virtual-boy-empty',name:'Virtual Boy empty test',manufacturer:'Nintendo',extensions:['vb'],enabled:true});
 const summary=(await call('GET','/api/v1/catalog/summary',undefined,'device')).json();
 const entry=summary.platforms.find((x:{id:string})=>x.id===p.id);
 // Summary may have a five-second count cache; a fresh app must include the platform.
 const fresh=await buildApp({db:client.db(config.dbName),ownerId:config.ownerId,adminKey:config.adminKey,deviceKey:config.deviceKey,initialize:false});
 try{const result=await fresh.inject({url:'/api/v1/catalog/summary',headers:{authorization:'Bearer '+config.deviceKey}});assert.equal(result.statusCode,200);const empty=result.json().platforms.find((x:{id:string})=>x.id===p.id);assert.equal(empty.count,0);}finally{await fresh.close();}
 const old=await call('GET',adminPath('games')+'/'+game);
 assert.equal((await call('PATCH',adminPath('games')+'/'+game,{description:'Descripción editorial real de prueba',genres:['Aventura']},'admin',{'if-match':old.headers.etag as string})).statusCode,200);
 const detail=await call('GET','/api/v1/catalog/'+artifact,undefined,'device');assert.equal(detail.statusCode,200);assert.equal(detail.json().description,'Descripción editorial real de prueba');assert.deepEqual(detail.json().genres,['Aventura']);assert.ok(Array.isArray(detail.json().filenameLanguages));assert.equal(detail.json().storageKey,undefined);
});
integration('Genesis and Mega Drive group keeps both source files and title alternatives',async()=>{
 const ids=[];
 for(const [slug,name]of [['test-genesis-group','Genesis'],['test-megadrive-group','Mega Drive']]){
  const p=await create('platforms',{slug,name,manufacturer:'Sega',extensions:['bin'],enabled:true});
  const g=await create('games',{title:'Same exact test title',published:true});
  const r=await create('releases',{gameId:g.id,platformId:p.id,edition:'test',published:true});
  const v=await create('variants',{releaseId:r.id,label:'test',kind:'unknown',languageEvidence:'unknown'});
  ids.push((await create('artifacts',{variantId:v.id,format:'bin',byteSize:123,label:'Same exact test title.bin',verification:'unverified'})).id);
 }
 const list=await call('GET','/api/v1/catalog?platformGroup=sega16&q=Same%20exact%20test%20title',undefined,'device');assert.equal(list.statusCode,200);assert.equal(list.json().total,2);
 assert.deepEqual(new Set(list.json().items.map((i:{id:string})=>i.id)),new Set(ids));
 const detail=await call('GET','/api/v1/catalog/'+ids[0],undefined,'device');assert.equal(detail.json().alternatives.length,2);assert.ok(detail.json().alternatives.some((a:{identity:string})=>a.identity==='unverified'));
 const layout=ids.map(id=>({artifactId:id,group:'folder-a',folder:'Folder title',role:'unknown' as const,evidence:'filename' as const}));
 const fresh=await buildApp({db:client.db(config.dbName),ownerId:config.ownerId,adminKey:config.adminKey,deviceKey:config.deviceKey,layout,initialize:false});
 try{const r=await fresh.inject({url:'/api/v1/catalog/'+ids[0],headers:{authorization:'Bearer '+config.deviceKey}});assert.equal(r.json().package.files.length,2);assert.equal(r.json().package.folder,'Folder title');assert.equal(r.json().package.files[0].role,'unknown');}finally{await fresh.close();}
});
integration('metadata filters expose real descriptions and missing artwork without invented coverage',async()=>{
 const withDescription=await call('GET','/api/v1/catalog?metadata=described',undefined,'device');assert.equal(withDescription.statusCode,200);assert.ok(withDescription.json().items.length>0);assert.ok(withDescription.json().items.every((i:{description:string})=>!!i.description));
 const covered=await call('GET','/api/v1/catalog?metadata=covered',undefined,'device');assert.equal(covered.statusCode,200);assert.equal(covered.json().total,0);
 const missing=await call('GET','/api/v1/catalog?metadata=missing-description',undefined,'device');assert.equal(missing.statusCode,200);assert.ok(missing.json().items.every((i:{description:string})=>!i.description));
 assert.equal((await call('GET','/api/v1/catalog?metadata=invalid',undefined,'device')).statusCode,400);
});
