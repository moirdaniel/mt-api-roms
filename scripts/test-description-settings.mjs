import test from 'node:test';import assert from 'node:assert/strict';import {platformDescriptionSettings} from './lib/description-settings.mjs';import {createDescriber} from './lib/descriptions.mjs';
test('description settings preserve floors, bounds and Wikidata identity dependency',()=>{
 const s=platformDescriptionSettings({},'NES');assert.equal(s.maxPerBatch,20);assert.equal(s.intervalSeconds,7);
 for(const bad of [{intervalSeconds:1},{maxPerBatch:21},{providers:{wikidata:false,wikipedia:true,gametdb:true}}])assert.throws(()=>platformDescriptionSettings({platforms:{NES:{...s,...bad}}},'NES'));
});
test('disabled identity provider makes no external calls',async()=>{let calls=0;const describe=createDescriber(async()=>{calls++;throw Error('unexpected');},{wikidata:false});assert.equal(await describe('Game','nes'),null);assert.equal(calls,0);});
test('Wikipedia disabled retains exact identity checks and Wikidata text without requesting Wikipedia',async()=>{
 const calls=[],request=async url=>{calls.push(url);const u=new URL(url);assert.equal(u.hostname,'www.wikidata.org');if(u.searchParams.get('ids')==='Q172742')return {entities:{Q172742:{labels:{en:{value:'Nintendo Entertainment System'}}}}};if(u.searchParams.get('action')==='wbsearchentities')return {search:[{id:'Q1'}]};return {entities:{Q1:{id:'Q1',labels:{en:{value:'Game'}},claims:{P400:[{mainsnak:{datavalue:{value:{id:'Q172742'}}}}]},descriptions:{es:{value:'Descripcion de prueba'}},sitelinks:{eswiki:{title:'Game'}}}}};};
 const result=await createDescriber(request,{wikipedia:false})('Game','nes');assert.equal(result.provider,'Wikidata');assert.equal(calls.length,4);
});
