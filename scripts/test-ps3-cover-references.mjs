import test from 'node:test';import assert from 'node:assert/strict';import {ps3Reference,reviewedPs3Covers} from './lib/reviewed-ps3-covers.mjs';
import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createRequester} from './lib/provider-request.mjs';
test('PS3 references never infer serials or match a different platform or collection',async()=>{
 const c={platformCandidate:'PlayStation 3',format:'iso',filename:'God of War Collection - Volume II (Europe) (En,Fr,De,Es,It,Pl,Ru).iso',legacyId:'example'};
 assert.equal(ps3Reference(c).id,'BCES01278');assert.equal(ps3Reference({...c,platformCandidate:'PSP'}),null);assert.equal(ps3Reference({...c,filename:'God of War III.iso'}),null);
 const items=[];for await(const x of reviewedPs3Covers([c],new Set(),async()=>Buffer.from([255,216,255,217])))items.push(x);assert.equal(items[0].referenceOnly,true);
 for await(const x of reviewedPs3Covers([c],new Set(['example']),async()=>{assert.fail('Existing image requested');}))assert.fail();
});
test('PS3 provider permits only bounded cover paths on the trusted host',async()=>{
 const root=await mkdtemp(join(tmpdir(),'ps3-cover-test-'));try{const request=createRequester({root,interval:0,sleep:async()=>{},fetcher:async()=>new Response(Buffer.from([255,216,255,217]))});
 assert.equal((await request('https://art.gametdb.com/ps3/cover/ES/BCES00791.jpg',{binary:true})).length,4);
 for(const url of ['https://art.gametdb.com/ps3/back/ES/BCES00791.jpg','https://evil.example/ps3/cover/ES/BCES00791.jpg','https://art.gametdb.com/ps3/cover/ES/BCES00791.jpg?redirect=1'])await assert.rejects(request(url,{binary:true}),/provider_url_rejected/);
 }finally{await rm(root,{recursive:true,force:true});}
});
