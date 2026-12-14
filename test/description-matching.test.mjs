import test from 'node:test';import assert from 'node:assert/strict';
import {descriptionTitle} from '../scripts/lib/description-title.mjs';
import {createDescriber} from '../scripts/lib/descriptions.mjs';
test('Nintendo base titles strip only translation hints and console-specific disc IDs',()=>{
 assert.equal(descriptionTitle('Platoon (ESP) (Rev A).nes','nes','nes'),'Platoon');
 assert.equal(descriptionTitle('Shin Megami Tensei (ESP).sfc','sfc','snes'),'Shin Megami Tensei');
 assert.equal(descriptionTitle('F-Zero GX [GFZP01].rvz','rvz','gc'),'F-Zero GX');
 assert.equal(descriptionTitle('Mini Ninjas [RNJE4F].rvz','rvz','wii'),'Mini Ninjas');
 for(const name of ['Game [hack].nes','Game [HACKED].nes','Game [NOTANID].nes'])assert.equal(descriptionTitle(name,'nes','nes'),null);
 assert.equal(descriptionTitle('Mini Ninjas [RNJE4F].rvz','rvz','snes'),null);
 assert.equal(descriptionTitle('Game (ESP).gba','gba','gba'),null);
});
test('canonical console and multilingual exact game identity remain mandatory',async()=>{
 const entity={id:'Q1',labels:{es:{value:'Juego'}},aliases:{es:[{value:'Mi juego'}]},claims:{P400:[{mainsnak:{datavalue:{value:{id:'Q172742'}}}}]},descriptions:{es:{value:'Descripcion real de prueba'}}};let searches=0;
 const describe=createDescriber(async url=>{const q=new URL(url).searchParams;if(q.get('ids')==='Q172742')return {entities:{Q172742:{labels:{mul:{value:'Nintendo Entertainment System'}}}}};if(q.get('action')==='wbsearchentities'){searches++;return {search:[{id:'Q1'}]};}return {entities:{Q1:entity}};});
 const result=await describe('Mi juego','nes');assert.equal(result?.entityId,'Q1');assert.equal(result?.platformId,'Q172742');assert.equal(result?.language,'es');assert.ok(searches>=1);
 assert.equal(await describe('Otro juego','nes'),null);
});
test('rate pauses propagate and Wikipedia fallback is limited to absent articles',async()=>{
 const pause=Object.assign(new Error('provider_rate_limit'),{nextAttemptAt:123});await assert.rejects(()=>createDescriber(async()=>{throw pause;})('Game','nes'),e=>e===pause);
});
test('wrong platforms and ambiguous entities remain unmatched',async()=>{
 const game=id=>({id,labels:{en:{value:'Game'}},claims:{P400:[{mainsnak:{datavalue:{value:{id:'Q172742'}}}}]},descriptions:{en:{value:'Video game'}}});
 const describe=createDescriber(async url=>{const q=new URL(url).searchParams;if(q.get('ids')==='Q172742')return {entities:{Q172742:{labels:{en:{value:'Nintendo Entertainment System'}}}}};if(q.get('action')==='wbsearchentities')return {search:[{id:'Q1'},{id:'Q2'}]};return {entities:{Q1:game('Q1'),Q2:game('Q2')}};});assert.equal(await describe('Game','nes'),null);
 const wrong=game('Q1');wrong.claims.P400[0].mainsnak.datavalue.value.id='Q8079';
 const other=createDescriber(async url=>{const q=new URL(url).searchParams;if(q.get('ids')==='Q172742')return {entities:{Q172742:{labels:{en:{value:'Nintendo Entertainment System'}}}}};if(q.get('action')==='wbsearchentities')return {search:[{id:'Q1'}]};return {entities:{Q1:wrong}};});assert.equal(await other('Game','nes'),null);
});
test('missing Wikipedia summary uses verified Wikidata, but HTTP limits stop the batch',async()=>{
 const entity={id:'Q1',labels:{en:{value:'Game'}},claims:{P400:[{mainsnak:{datavalue:{value:{id:'Q172742'}}}}]},descriptions:{es:{value:'Videojuego'}},sitelinks:{eswiki:{title:'Game'}}};
 const requester=status=>async url=>{if(new URL(url).hostname==='es.wikipedia.org')throw Object.assign(Error(status===429?'provider_rate_limit':'provider_unavailable'),{httpStatus:status});const q=new URL(url).searchParams;if(q.get('ids')==='Q172742')return {entities:{Q172742:{labels:{en:{value:'Nintendo Entertainment System'}}}}};if(q.get('action')==='wbsearchentities')return {search:[{id:'Q1'}]};return {entities:{Q1:entity}};};
 assert.equal((await createDescriber(requester(404))('Game','nes')).provider,'Wikidata');await assert.rejects(()=>createDescriber(requester(429))('Game','nes'),/provider_rate_limit/);
});
