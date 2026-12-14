import {createHash} from 'node:crypto';
import type {Db} from 'mongodb';
import {assertLabDatabase,type Stored} from '../database.js';
import {isId} from '../domain.js';
import {planNasSnapshot} from './nas-snapshot.js';

export function importId(owner:string,kind:string,key:string){
  const h=createHash('sha256').update(JSON.stringify(['nas-import-v1',owner,kind,key])).digest('hex');
  return `${h.slice(0,8)}-${h.slice(8,12)}-5${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;
}
export function importPlan(input:unknown,owner:string){
  if(!isId(owner))throw Error('Invalid owner');
  const snapshot=planNasSnapshot(input);
  const docs=new Map<string,Map<string,Stored>>();const now=new Date();
  const add=(collection:string,key:string,body:Record<string,unknown>)=>{
    const id=importId(owner,collection,key);
    if(!docs.has(collection))docs.set(collection,new Map());
    docs.get(collection)!.set(id,{_id:id,ownerId:owner,createdAt:now,updatedAt:now,version:1,...body});return id;
  };
  const names=new Map<string,number>();
  for(const c of snapshot.candidates){
    const platform=add('platforms',c.sourceLibraryId,{slug:'nas-'+c.sourceLibraryId.toLowerCase(),name:c.platformCandidate,manufacturer:'Sin clasificar',extensions:[],enabled:true});
    const title=c.filename.replace(new RegExp('\\.'+c.format+'$','i'),'');
    const nameKey=c.platformCandidate.toLowerCase()+'/'+title.toLowerCase();names.set(nameKey,(names.get(nameKey)??0)+1);
    const game=add('games',c.legacyId,{title,published:true});
    const release=add('releases',c.legacyId,{gameId:game,platformId:platform,edition:'Importacion NAS sin curar',published:true});
    const variant=add('variants',c.legacyId,{releaseId:release,label:c.filename,kind:'unknown',languageEvidence:'unknown'});
    const artifact=add('artifacts',c.legacyId,{variantId:variant,format:c.format,byteSize:c.byteSize,label:c.filename,sha256:null,verification:'unverified'});
    add('legacyAliases',c.legacyId,{namespace:'nas-file-v1',value:c.legacyId,entityType:'artifacts',entityId:artifact});
  }
  return {docs,snapshot,similarNames:[...names].filter(([,n])=>n>1),digest:createHash('sha256').update(JSON.stringify(snapshot.candidates)).digest('hex')};
}
export async function applyImport(db:Db,input:unknown,owner:string){
  assertLabDatabase(db);const plan=importPlan(input,owner);
  // Reviewed Drive libraries may reuse a console created before its ROMs existed.
  for(const platform of [...plan.docs.get('platforms')?.values()??[]]){
    if(!String(platform.slug).startsWith('nas-drive-'))continue;
    const exact=await db.collection<Stored>('platforms').findOne({_id:platform._id,ownerId:owner});
    if(exact)continue;
    const matches=await db.collection<Stored>('platforms').find({ownerId:owner,name:platform.name}).limit(2).toArray();
    if(matches.length>1)throw Error('Ambiguous existing console');
    if(matches.length===1){
      plan.docs.get('platforms')!.delete(platform._id);
      for(const release of plan.docs.get('releases')?.values()??[])if(release.platformId===platform._id)release.platformId=matches[0]._id;
    }
  }
  // Preflight every identity before any writes. Existing editorial fields are never replaced.
  for(const [name,rows] of plan.docs){
    const collection=db.collection<Stored>(name);
    for(const row of rows.values()){
      const old=await collection.findOne({_id:row._id});
      if(old&&old.ownerId!==owner)throw Error('Owner identity conflict');
      if(name==='legacyAliases'){
        const alias=await collection.findOne({ownerId:owner,namespace:row.namespace,value:row.value});
        if(alias&&alias.entityId!==row.entityId)throw Error('Legacy alias conflict');
      }
    }
  }
  let inserted=0;
  // Children are inserted first; published parents appear only after their hierarchy exists.
  for(const name of ['platforms','variants','artifacts','legacyAliases','releases','games']){
    const rows=[...plan.docs.get(name)?.values()??[]];
    for(let offset=0;offset<rows.length;offset+=250){
      const result=await db.collection<Stored>(name).bulkWrite(rows.slice(offset,offset+250).map(row=>({updateOne:{filter:{_id:row._id,ownerId:owner},update:{$setOnInsert:row},upsert:true}})),{ordered:true});
      inserted+=result.upsertedCount;
    }
  }
  return {digest:plan.digest,records:plan.snapshot.records,candidates:plan.snapshot.candidates.length,skipped:plan.snapshot.skipped,duplicateIdentities:plan.snapshot.duplicates,similarNameGroups:plan.similarNames.length,inserted,romsRead:0,legacyAliases:plan.snapshot.candidates.length};
}
