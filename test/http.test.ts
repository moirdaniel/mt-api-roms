import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import type {Db} from 'mongodb';
import {buildApp} from '../src/app.js';

test('HTTP failures are bounded and redact internal details even when Mongo is unavailable',async()=>{
  const adminKey=randomBytes(32).toString('hex'),deviceKey=randomBytes(32).toString('hex');
  const db={databaseName:'apiroms_test',command:async()=>{throw Error('private database detail');},collection:()=>{throw Error('private database detail');}} as unknown as Db;
  const app=await buildApp({db,ownerId:'00000000-0000-4000-8000-000000000001',adminKey,deviceKey,initialize:false});
  try{
    assert.equal((await app.inject('/health/ready')).statusCode,503);
    const error=await app.inject({url:'/api/v1/games',headers:{authorization:'Bearer '+deviceKey}});
    assert.equal(error.statusCode,500);assert.ok(!error.body.includes('private database detail'));assert.ok(error.json().requestId);
    const malformed=await app.inject({method:'POST',url:'/api/v1/admin/games',headers:{authorization:'Bearer '+adminKey,'content-type':'application/json'},payload:'{'});assert.equal(malformed.statusCode,400);
    const huge=await app.inject({method:'POST',url:'/api/v1/admin/games',headers:{authorization:'Bearer '+adminKey,'content-type':'application/json'},payload:'x'.repeat(40000)});assert.equal(huge.statusCode,413);
    assert.equal((await app.inject('/not-a-route')).statusCode,404);
  }finally{await app.close();}
  await assert.rejects(()=>buildApp({db,ownerId:'bad',adminKey,deviceKey,initialize:false}));
});
