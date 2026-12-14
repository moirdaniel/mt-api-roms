import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequester,retryAt,ProviderPause} from '../scripts/lib/provider-request.mjs';
import {exactCover} from '../scripts/lib/missing-covers.mjs';
import {cleanTitle,uniqueEntity} from '../scripts/lib/enrichment.mjs';
test('transport and malformed-response recovery share a two-attempt bound',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-transport-'));let calls=0;
 try{for(const fetcher of [async()=>{calls++;throw new TypeError('fetch failed');},async()=>{calls++;return new Response('<html>unavailable</html>');},async()=>{calls++;return Response.json(null);},async()=>{calls++;return new Response(new ReadableStream({start(c){c.error(new Error('connection reset'));}}));}]){
 const request=createRequester({root,interval:0,fetcher,sleep:async()=>{}});await assert.rejects(()=>request('https://www.wikidata.org/w/api.php?test=transport'),{message:'provider_unavailable'});
 }assert.equal(calls,8);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('HTTP 200 API limits persist Retry-After and prevent another request',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-api-quota-'));let calls=0;
 try{const fetcher=async()=>{calls++;return Response.json({error:{code:'maxlag'}},{headers:{'Retry-After':'900'}});};const request=createRequester({root,interval:0,sleep:async()=>{},fetcher});await assert.rejects(()=>request('https://www.wikidata.org/w/api.php?test=maxlag'),ProviderPause);const resumed=createRequester({root,interval:0,fetcher});await assert.rejects(()=>resumed('https://www.wikidata.org/w/api.php?test=other'),ProviderPause);assert.equal(calls,1);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('noninteractive Wikidata requests use conservative maxlag admission',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-maxlag-'));
 try{const request=createRequester({root,interval:0,fetcher:async url=>{assert.equal(new URL(url).searchParams.get('maxlag'),'5');return Response.json({success:1});}});await request('https://www.wikidata.org/w/api.php?test=admission');}
 finally{await rm(root,{recursive:true,force:true});}
});
test('transient API errors recover once but permanent API errors remain explicit',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-api-transient-'));let calls=0;const waits=[];
 try{const request=createRequester({root,interval:0,sleep:async ms=>waits.push(ms),fetcher:async()=>++calls===1?Response.json({error:{code:'internal_api_error_Test'}}):Response.json({success:1})});assert.deepEqual(await request('https://www.wikidata.org/w/api.php?test=api-recovery'),{success:1});assert.equal(calls,2);assert.ok(waits.includes(30000));
 const bad=createRequester({root,interval:0,sleep:async()=>{},fetcher:async()=>{calls++;return Response.json({error:{code:'badvalue'}});}});await assert.rejects(()=>bad('https://www.wikidata.org/w/api.php?test=badvalue'),e=>e.apiCode==='badvalue'&&e.stage==='api');assert.equal(calls,3);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('an interrupted response body is discarded and retried once before caching',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-body-recovery-'));let calls=0;const waits=[];
 try{const request=createRequester({root,interval:0,sleep:async ms=>waits.push(ms),fetcher:async()=>{
  if(++calls===1){let part=0;return new Response(new ReadableStream({pull(c){if(part++===0)c.enqueue(new TextEncoder().encode('{"incomplete":'));else c.error(new DOMException('timed out','TimeoutError'));}}));}
  return Response.json({complete:true});
 }});const url='https://www.wikidata.org/w/api.php?test=body-recovery';assert.deepEqual(await request(url),{complete:true});assert.ok(waits.includes(30000));assert.deepEqual(await request(url),{complete:true});assert.equal(calls,2);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('HTTP failures are not retried as transport errors',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-http-failure-'));let calls=0;
 try{const request=createRequester({root,interval:0,sleep:async()=>{},fetcher:async()=>{calls++;return new Response('not found',{status:404});}});await assert.rejects(()=>request('https://www.wikidata.org/w/api.php?test=404'),e=>e.message==='provider_unavailable'&&e.httpStatus===404);assert.equal(calls,1);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('a quota response on the recovery attempt persists its cooldown immediately',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-body-quota-'));let calls=0;
 try{const fetcher=async()=>{if(++calls===1)return new Response(new ReadableStream({start(c){c.error(new Error('connection reset'));}}));return new Response('limited',{status:429,headers:{'Retry-After':'900'}});};
  const request=createRequester({root,interval:0,sleep:async()=>{},fetcher});await assert.rejects(()=>request('https://www.wikidata.org/w/api.php?test=body-quota'),ProviderPause);
  const resumed=createRequester({root,interval:0,sleep:async()=>{},fetcher});await assert.rejects(()=>resumed('https://es.wikipedia.org/api/rest_v1/page/summary/Test'),ProviderPause);assert.equal(calls,2);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('one transient connection failure recovers only after a bounded backoff',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-recovery-'));let calls=0;const waits=[];
 try{const request=createRequester({root,interval:0,sleep:async ms=>waits.push(ms),fetcher:async()=>{if(++calls===1)throw new TypeError('fetch failed');return Response.json({ok:true});}});
 assert.deepEqual(await request('https://www.wikidata.org/w/api.php?test=recovery'),{ok:true});assert.equal(calls,2);assert.ok(waits.includes(30000));
 }finally{await rm(root,{recursive:true,force:true});}
});
test('shared multilingual labels retain exact title and platform requirements',()=>{
 const entity={id:'Q1',labels:{mul:{value:'Test game'}},claims:{P400:[{mainsnak:{datavalue:{value:{id:'Q2'}}}}]}};
 assert.equal(uniqueEntity([entity],'Test game','Q2'),entity);assert.equal(uniqueEntity([entity],'Test game','Q3'),null);
});
test('console extensions are removed from the real declared file format',()=>{
 assert.equal(cleanTitle('Donkey Kong (USA).a78','a78'),'Donkey Kong');
 assert.equal(cleanTitle('Donkey Kong [hack].a78','a78'),null);
});
test('covers require an exact unique filename or an unambiguous canonical title',()=>{
 const list=[{path:'Named_Boxarts/Game (USA).png'},{path:'Named_Boxarts/Game (Europe).png'}];
 assert.equal(exactCover(list,'Game (USA).zip'),list[0]);assert.equal(exactCover(list,'Game.zip'),null);
 assert.equal(exactCover(list,'Game [hack].zip'),null);assert.equal(exactCover([list[0]],'Game (Europe).zip'),null);
});
test('rate limits respect Retry-After and survive process restarts without another request',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-quota-'));let calls=0;
 try{const fetcher=async()=>{calls++;return new Response('limited',{status:429,headers:{'Retry-After':'900'}});};
  const request=createRequester({root,fetcher,interval:0});await assert.rejects(()=>request('https://www.wikidata.org/w/api.php?test=quota'),ProviderPause);
  const resumed=createRequester({root,fetcher,interval:0});await assert.rejects(()=>resumed('https://es.wikipedia.org/api/rest_v1/page/summary/Test'),ProviderPause);assert.equal(calls,1);
 }finally{await rm(root,{recursive:true,force:true});}
 assert.equal(retryAt('900',1000),901000);assert.equal(retryAt(null,1000),301000);
});
test('JSON cache avoids network calls and arbitrary providers are rejected',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-cache-'));let calls=0;
 try{const request=createRequester({root,interval:0,fetcher:async()=>{calls++;return Response.json({value:'real provider fixture'});}});
  const url='https://www.wikidata.org/w/api.php?test=cache';await request(url);await request(url);assert.equal(calls,1);
  await assert.rejects(()=>request('http://127.0.0.1/private'));await assert.rejects(()=>request('https://raw.githubusercontent.com/other/repo/file'));
 }finally{await rm(root,{recursive:true,force:true});}
});
test('GitHub tree access is restricted to official Nintendo cover indices',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-index-'));let calls=0;
 try{const request=createRequester({root,interval:0,fetcher:async()=>{calls++;return Response.json({sha:'a'.repeat(40),tree:[],truncated:false});}});
  await request('https://api.github.com/repos/libretro-thumbnails/Nintendo_-_Nintendo_Entertainment_System/git/trees/master');assert.equal(calls,1);
  for(const url of ['https://api.github.com/user','https://api.github.com/repos/other/Nintendo_-_Nintendo_Entertainment_System/git/trees/master','https://api.github.com/repos/libretro-thumbnails/Nintendo_-_Nintendo_Entertainment_System/git/trees/master?token=secret'])await assert.rejects(()=>request(url),/provider_url_rejected/);
  assert.equal(calls,1);
 }finally{await rm(root,{recursive:true,force:true});}
});
