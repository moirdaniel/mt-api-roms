import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createRequester} from './lib/provider-request.mjs';
test('trusted PSX root refresh accepted; arbitrary repository and refresh rejected',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-recovery-'));let calls=0;
 try{
  const request=createRequester({root,interval:0,sleep:async()=>{},fetcher:async()=>{calls++;return new Response(JSON.stringify({tree:[]}));}});
  await request('https://api.github.com/repos/libretro-thumbnails/Sony_-_PlayStation/git/trees/master?refresh=2026-12-13');
  assert.equal(calls,1);
  await assert.rejects(request('https://api.github.com/repos/libretro-thumbnails/unknown/git/trees/master?refresh=2026-12-13'),/provider_url_rejected/);
  await assert.rejects(request('https://api.github.com/repos/libretro-thumbnails/Sony_-_PlayStation/git/trees/master?refresh=anything'),/provider_url_rejected/);
 }finally{await rm(root,{recursive:true,force:true});}
});
