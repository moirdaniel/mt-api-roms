import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequester} from './lib/provider-request.mjs';
const root=await mkdtemp(join(tmpdir(),'apiroms-provider-c64-'));let calls=0;
try{
 const request=createRequester({root,interval:0,fetcher:async()=>{calls++;return new Response(JSON.stringify({sha:'a'.repeat(40),tree:[],truncated:false}),{status:200});}});
 const url='https://api.github.com/repos/libretro-thumbnails/Commodore_-_64/git/trees/master';
 assert.equal((await request(url)).sha,'a'.repeat(40));await request(url);assert.equal(calls,1);
 for(const rejected of ['https://api.github.com/repos/other/Commodore_-_64/git/trees/master',url+'?untrusted=1','https://api.github.com/repos/libretro-thumbnails/Other/git/trees/master'])await assert.rejects(request(rejected),/provider_url_rejected/);
 assert.equal(calls,1);console.log('C64 index allowlist remains bounded and cached');
}finally{await rm(root,{recursive:true,force:true});}
