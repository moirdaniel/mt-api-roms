import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gameTdbCandidate,missingGameTdbCovers} from './lib/gametdb-covers.mjs';
const candidate={legacyId:'a',platformCandidate:'GameCube',format:'rvz',filename:'Chibi-Robo! [GGTE01].rvz'};
assert.equal(gameTdbCandidate(candidate).id,'GGTE01');
assert.equal(gameTdbCandidate({...candidate,filename:'Game [GDDP41].rvz'}).languages[0],'ES');
for(const c of [{...candidate,platformCandidate:'NES'},{...candidate,filename:'Game [GGTE01] [GDDP41].rvz'},{...candidate,filename:'Hack [GGTE01].rvz'},{...candidate,format:'txt'},{...candidate,filename:'Game [../../].rvz'}])assert.equal(gameTdbCandidate(c),null);
const root=await mkdtemp(join(tmpdir(),'apiroms-gametdb-'));const png=Buffer.from([137,80,78,71,13,10,26,10,0]);let calls=0,checks=0;
try{
 const options={checksPath:join(root,'checks.json'),onCheck:()=>checks++};
 const result=[];for await(const x of missingGameTdbCovers([candidate],new Set(),async url=>{calls++;assert.match(url,/^https:\/\/art\.gametdb\.com\/wii\/cover\/US\/GGTE01\.png$/);return png;},options))result.push(x);
 assert.equal(result.length,1);assert.equal(result[0].provider,'GameTDB');assert.equal(result[0].referenceOnly,true);
 for await(const _ of missingGameTdbCovers([candidate],new Set(['a']),async()=>{throw Error('Existing cover must not be fetched');},options))assert.fail();
 const missing={...candidate,legacyId:'b',filename:'Game [GABC01].rvz'};
 const notFound=async()=>{calls++;throw Object.assign(Error('provider_unavailable'),{httpStatus:404});};
 for await(const _ of missingGameTdbCovers([missing],new Set(),notFound,options))assert.fail();const previous=calls;
 for await(const _ of missingGameTdbCovers([missing],new Set(),notFound,options))assert.fail();assert.equal(calls,previous);assert.ok(checks>0);
 await assert.rejects(async()=>{for await(const _ of missingGameTdbCovers([{...candidate,filename:'Game [GABD01].rvz'}],new Set(),async()=>{throw Error('provider_rate_limit');},options)){}},/provider_rate_limit/);
 console.log('GameTDB identity guards, preservation, negative cache and provider pause tests passed');
}finally{await rm(root,{recursive:true,force:true});}
