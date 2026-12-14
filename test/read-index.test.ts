import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {MongoClient} from 'mongodb';
import {configuration} from '../src/config.js';import {indexedCatalogRows} from '../src/catalog/read-index.js';import {applyImport} from '../src/adapters/nas-import.js';
test('persistent read index survives a new caller, detects source changes and repairs partial generations',{skip:process.env.MONGO_DB!=='apiroms_test'},async()=>{
 const c=await configuration();assert.equal(c.dbName,'apiroms_test');const client=new MongoClient(c.uri);await client.connect();const db=client.db(c.dbName),owner=randomUUID(),other=randomUUID();let builds=0;
 const build=async()=>{builds++;return [{_id:'stable-file',label:'Test game'}];};
 try{
  await applyImport(db,[{library:'Test console',libraryId:'read-index-test',fileId:'file',path:'Test.nes',extension:'nes',name:'Test.nes',bytes:12}],owner);
  const first=await indexedCatalogRows(db,owner,build);assert.equal(builds,1);
  const next=await indexedCatalogRows(db,owner,async()=>{throw Error('Must reuse persistent generation');});assert.deepEqual(next,first);
  await db.collection('games').updateOne({ownerId:owner},{$set:{title:'Changed',updatedAt:new Date(Date.now()+1000)},$inc:{version:1}});
  await indexedCatalogRows(db,owner,build);assert.equal(builds,2);
  await db.collection('catalogReadRows').deleteOne({ownerId:owner});await indexedCatalogRows(db,owner,build);assert.equal(builds,3);
  await indexedCatalogRows(db,other,build);assert.equal(builds,4);
  assert.equal(await db.collection('catalogReadHeads').countDocuments({ownerId:{$in:[owner,other]}}),2);
 }finally{for(const col of await db.listCollections().toArray())await db.collection(col.name).deleteMany({ownerId:{$in:[owner,other]}});await client.close();}
});
