import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {reviewedMetadata,reviewedMetadataKey,reviewedRepositories} from './lib/reviewed-metadata.mjs';
import {coverRepository,createCoverMatcher} from './lib/missing-covers.mjs';
import {createRequester} from './lib/provider-request.mjs';
import {descriptionPlatformNames} from './lib/descriptions.mjs';
import {cleanTitle} from './lib/enrichment.mjs';
test('all newly imported consoles have explicit metadata support or remain pending',()=>{
 assert.equal(reviewedMetadata.length,23);assert.equal(reviewedRepositories.size,19);
 for(const row of reviewedMetadata){assert.equal(reviewedMetadataKey(row.name),row.key);assert.equal(coverRepository(row.name)??null,row.repo);if(row.descriptionName)assert.equal(descriptionPlatformNames[row.key],row.descriptionName);}
 assert.equal(coverRepository('Unknown console'),undefined);
 assert.equal(descriptionPlatformNames.mame,undefined);
});
test('new console covers use exact identities, keeping ambiguous annotations pending',()=>{
 assert.equal(cleanTitle('Mario Clash (Japan, USA).vb','vb'),'Mario Clash');
 assert.equal(cleanTitle('Game (USA, Europe) (En,Es).gg','gg'),'Game');
 assert.equal(cleanTitle('Game (USA, Unknown Hack).gg','gg'),null);
 const matcher=createCoverMatcher([{path:'Named_Boxarts/Mario Clash (Japan, USA).png'}]);
 assert.ok(matcher('Mario Clash (Japan, USA).vb','vb','vb'));
 assert.equal(matcher('Mario Clash (Unknown Hack).vb','vb','vb'),null);
 assert.equal(matcher('Mario Tennis.vb','vb','vb'),null);
});
test('provider allowlist admits only verified repositories and fixed tree routes',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-reviewed-provider-'));let calls=0;
 try{const request=createRequester({root,interval:0,fetcher:async()=>{calls++;return new Response(JSON.stringify({sha:'a'.repeat(40),tree:[],truncated:false}),{status:200});}});
  for(const repo of reviewedRepositories)await request('https://api.github.com/repos/libretro-thumbnails/'+repo+'/git/trees/master');
  assert.equal(calls,19);
  for(const url of ['https://api.github.com/repos/libretro-thumbnails/Other/git/trees/master','https://api.github.com/repos/other/MAME/git/trees/master','https://api.github.com/repos/libretro-thumbnails/MAME/issues','https://api.github.com/repos/libretro-thumbnails/MAME/git/trees/master?unexpected=1'])await assert.rejects(request(url),/provider_url_rejected/);
  assert.equal(calls,19);
 }finally{await rm(root,{recursive:true,force:true});}
});
