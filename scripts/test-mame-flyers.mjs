import test from 'node:test';import assert from 'node:assert/strict';import {flyerMatch,flyerSources} from './lib/mame-flyers.mjs';
test('additional flyer sources use distinct immutable revisions and safe title identities',()=>{
 assert.equal(flyerSources.length,4);assert.equal(new Set(flyerSources.map(x=>x.repo)).size,4);
 for(const s of flyerSources){assert.match(s.revision,/^[a-f0-9]{40}$/);assert.match(s.tree,/^[a-f0-9]{40}$/);}
 const e={path:'Different Game.png',type:'blob',mode:'100644',size:100,sha:'a'.repeat(40)};
 assert.equal(flyerMatch({platformCandidate:'MAME',filename:'game.zip',format:'zip'},[e],new Map([['game.zip','Game']])),null);
});
test('flyers require MAME DAT identity and safe immutable image entries',()=>{
 const c={platformCandidate:'MAME',filename:'pacman.zip',format:'zip'},e={path:'pacman.png',type:'blob',mode:'100644',size:100,sha:'a'.repeat(40)},names=new Map([['pacman.zip','Pac-Man']]);
 assert.equal(flyerMatch(c,[e],names)?.title,'Pac-Man');assert.equal(flyerMatch(c,[e],new Map()),null);
 assert.equal(flyerMatch({...c,platformCandidate:'Sharp X68000'},[e],names),null);
 for(const bad of [{...e,mode:'120000'},{...e,path:'../pacman.png'},{...e,size:9000000}])assert.equal(flyerMatch(c,[bad],names),null);
});
