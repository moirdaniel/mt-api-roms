import {createHash,randomUUID} from 'node:crypto';
import type {Db,Document} from 'mongodb';
import {assertLabDatabase} from '../database.js';
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export async function catalogFingerprint(db:Db,ownerId:string){
 const versions=[];
 for(const name of ['artifacts','variants','releases','games','platforms']){
  const [value]=await db.collection(name).aggregate([{$match:{ownerId}},{$group:{_id:null,count:{$sum:1},updated:{$max:'$updatedAt'},version:{$max:'$version'}}}]).toArray();
  versions.push([name,value?.count??0,value?.updated??null,value?.version??0]);
 }return hash(versions);
}
export async function indexedCatalogRows(db:Db,ownerId:string,build:()=>Promise<Document[]>){
 assertLabDatabase(db);
 const rows=db.collection('catalogReadRows'),heads=db.collection('catalogReadHeads');
 await rows.createIndex({ownerId:1,generation:1,rowId:1},{unique:true,name:'read_generation'});
 await heads.createIndex({ownerId:1},{unique:true,name:'read_owner'});
 const fingerprint=await catalogFingerprint(db,ownerId),previous=await heads.findOne({ownerId});
 if(previous?.format===1&&previous.fingerprint===fingerprint){
  const cached=(await rows.find({ownerId,generation:previous.generation}).sort({rowId:1}).toArray()).map(r=>r.data as Document);
  if(cached.length===previous.count&&hash(cached)===previous.digest)return cached;
 }
 const fresh=(await build()).sort((a,b)=>String(a._id).localeCompare(String(b._id)));
 if(fresh.length>100000)throw Error('Read index limit');
 // Never publish a snapshot if its sources changed while the joins were running.
 if(await catalogFingerprint(db,ownerId)!==fingerprint)return fresh;
 const generation=randomUUID();
 for(let offset=0;offset<fresh.length;offset+=250)await rows.insertMany(fresh.slice(offset,offset+250).map(data=>({ownerId,generation,rowId:String(data._id),data})));
 await heads.updateOne({ownerId},{$set:{format:1,fingerprint,generation,count:fresh.length,digest:hash(fresh),updatedAt:new Date()}},{upsert:true});
 if(previous?.generation&&previous.generation!==generation)await rows.deleteMany({ownerId,generation:previous.generation});
 return fresh;
}
