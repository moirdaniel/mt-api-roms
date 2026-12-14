import test from 'node:test';import assert from 'node:assert/strict';import {externalQuery} from '../src/catalog/external-matches.js';
test('external search has a fixed provider, encoded title and bounded input',()=>{
 const u=new URL(externalQuery('Mario & Luigi','GBA'));assert.equal(u.hostname,'www.wikidata.org');assert.equal(u.searchParams.get('search'),'Mario & Luigi');assert.equal(u.searchParams.get('limit'),'8');assert.throws(()=>externalQuery('x'.repeat(101),'GBA'));assert.throws(()=>externalQuery(' ','GBA'));
});
