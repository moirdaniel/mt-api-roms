import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Local operator helper deliberately remains outside the production bundle.
import {cleanTitle,titleKey,uniqueEntity} from '../scripts/lib/enrichment.mjs';
test('metadata matching excludes hacks and unknown tags without inventing a match',()=>{
 assert.equal(cleanTitle('Super Mario 64 (USA) (En,Fr,De).z64'),'Super Mario 64');
 for(const f of ['Super Mario 64 (ESP).z64','Mario [hack].nes','Mario (Unl).zip','Mario [T+Spa].zip'])assert.equal(cleanTitle(f),null);
 assert.equal(titleKey('Link’s Awakening'),titleKey("Link's Awakening"));
 const e={id:'Q1',labels:{en:{value:'Test'}},claims:{P400:[{mainsnak:{datavalue:{value:{id:'Q2'}}}}]}};
 assert.equal(uniqueEntity([e],'Test','Q2')?.id,'Q1');assert.equal(uniqueEntity([e],'Test','Q3'),null);assert.equal(uniqueEntity([e,e],'Test','Q2'),null);
});
