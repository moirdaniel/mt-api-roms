import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequester} from './lib/provider-request.mjs';
import {arcadeDatUrl} from './lib/arcade-dat.mjs';
const root=await mkdtemp(join(tmpdir(),'apiroms-arcade-provider-'));let calls=0;
try{
 const request=createRequester({root,interval:0,fetcher:async()=>{calls++;return new Response('clrmamepro ( name "FBNeo" )');}});
 assert.ok((await request(arcadeDatUrl,{binary:true})).length>0);
 for(const url of [arcadeDatUrl+'?extra=1',arcadeDatUrl+'#extra',arcadeDatUrl.replace('fbneo-split','other'),arcadeDatUrl.replace('libretro/libretro-database','unknown/repository')])await assert.rejects(request(url,{binary:true}),/provider_url_rejected/);
 assert.equal(calls,1);console.log('Arcade DAT provider path is exact and bounded');
}finally{await rm(root,{recursive:true,force:true});}
