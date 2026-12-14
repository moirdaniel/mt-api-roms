import type {Db,Document} from 'mongodb';
import {isDeepStrictEqual} from 'node:util';
import {entities,mongoSchema} from './models.js';

export interface Stored extends Document {_id:string;ownerId:string;createdAt:Date;updatedAt:Date;version:number}
export function assertLabDatabase(db:Db){
  if(!['apiroms_lab','apiroms_test'].includes(db.databaseName))throw Error('This foundation only permits isolated apiroms_lab or apiroms_test databases');
}
export async function initializeDatabase(db:Db){
  assertLabDatabase(db);
  for(const [name,entity] of Object.entries(entities)){
    const validator={$jsonSchema:mongoSchema(name)};
    const current=await db.listCollections({name}).next();
    if(!current)await db.createCollection(name,{validator,validationLevel:'strict',validationAction:'error'});
    else if(!('options' in current)||!isDeepStrictEqual(current.options?.validator,validator))throw Error('Explicit schema migration required for '+name);
    const collection=db.collection<Stored>(name);
    await collection.createIndex({ownerId:1,_id:1},{name:'owner_cursor'});
    for(const fields of entity.unique??[])await collection.createIndex(Object.fromEntries(['ownerId',...fields].map(k=>[k,1 as const])),{name:'unique_'+fields.join('_'),unique:true});
    for(const field of Object.keys(entity.refs??{}))await collection.createIndex({ownerId:1,[field]:1,_id:1},{name:'ref_'+field});
  }
  await db.collection('games').createIndex({ownerId:1,published:1,_id:1},{name:'published_cursor'});
  await db.collection('platforms').createIndex({ownerId:1,enabled:1,_id:1},{name:'enabled_cursor'});
}
