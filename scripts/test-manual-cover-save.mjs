import assert from 'node:assert/strict';import {randomUUID,randomBytes} from 'node:crypto';import {MongoClient} from 'mongodb';import {configuration} from '../dist/config.js';import {buildApp} from '../dist/app.js';
if(process.env.MONGO_DB!=='apiroms_test')throw Error('Isolated database required');
const c=await configuration(),client=new MongoClient(c.uri),owner=randomUUID(),key=randomBytes(32).toString('hex');await client.connect();const db=client.db('apiroms_test');let app;
try{app=await buildApp({db,ownerId:owner,adminKey:key,deviceKey:randomBytes(32).toString('hex')});
const request=(method,url,payload,version)=>app.inject({method,url,payload,headers:{authorization:'Bearer '+key,...(version?{'if-match':'"'+version+'"'}:{})}});
const create=async(n,p)=>{const r=await request('POST','/api/v1/admin/'+n,p);assert.equal(r.statusCode,201,r.body);return r.json();};
const p=await create('platforms',{slug:'isolated-cover-test',name:'Virtual Boy',manufacturer:'Nintendo',extensions:['vb'],enabled:true});const g=await create('games',{title:'Isolated cover test',published:true});const r=await create('releases',{gameId:g.id,platformId:p.id,edition:'Test',published:true});const v=await create('variants',{releaseId:r.id,label:'Test',kind:'original',languageEvidence:'unknown'});const a=await create('artifacts',{variantId:v.id,format:'vb',byteSize:12,label:'Isolated.vb',verification:'unverified'});
const token='a'.repeat(64),edit=await create('catalog-edits',{artifactId:a.id,manualCoverSha:token,separate:false});
let detail=await request('GET','/api/v1/catalog/grouped/'+a.id);assert.equal(detail.json().cover.url,'/api/v1/catalog/manual-covers/'+token);assert.equal(detail.json().manualCoverSha,token);
const list=await request('GET','/api/v1/catalog/grouped?page=1&limit=24');assert.equal(list.json().items[0].cover.url,'/api/v1/catalog/manual-covers/'+token);
const reset=await request('PATCH','/api/v1/admin/catalog-edits/'+edit.id,{manualCoverSha:null},edit.version);assert.equal(reset.statusCode,200,reset.body);detail=await request('GET','/api/v1/catalog/grouped/'+a.id);assert.equal(detail.json().cover,null);console.log('Isolated manual cover save, list, reopen and reset passed');
}finally{for(const col of await db.listCollections().toArray())await db.collection(col.name).deleteMany({ownerId:owner});await app?.close();await client.close();}
