import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequester} from './lib/provider-request.mjs';
const root=await mkdtemp(join(tmpdir(),'apiroms-provider-gametdb-'));let calls=0;
try{
 const request=createRequester({root,interval:0,now:()=>100000,sleep:async()=>{},fetcher:async url=>{calls++;return new URL(url).hostname==='art.gametdb.com'?new Response('',{status:429,headers:{'Retry-After':'120'}}):new Response(JSON.stringify({sha:'a'.repeat(40),tree:[],truncated:false}));}});
 const url='https://art.gametdb.com/wii/cover/US/GGTE01.png';
 await assert.rejects(request(url,{binary:true}),e=>e.message==='provider_rate_limit'&&e.nextAttemptAt===220000);
 assert.equal(JSON.parse(await readFile(join(root,'gametdb-cooldown.json'),'utf8')).status,429);
 await assert.rejects(request(url,{binary:true}),/provider_rate_limit/);assert.equal(calls,1);
 await request('https://api.github.com/repos/libretro-thumbnails/Commodore_-_64/git/trees/master');assert.equal(calls,2);
 for(const rejected of ['http://art.gametdb.com/wii/cover/US/GGTE01.png',url+'?other=1','https://art.gametdb.com:8443/wii/cover/US/GGTE01.png','https://art.gametdb.com/other/GGTE01.png','https://evil.example/wii/cover/US/GGTE01.png'])await assert.rejects(request(rejected,{binary:true}),/provider_url_rejected/);
 assert.equal(calls,2);console.log('GameTDB paths, cooldown, Retry-After and provider isolation passed');
}finally{await rm(root,{recursive:true,force:true});}
