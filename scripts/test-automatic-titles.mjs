import test from 'node:test';import assert from 'node:assert/strict';import {arcadeDisplayTitle} from './lib/automatic-titles.mjs';
test('exact FBNeo names only, with no file mutation or cross-platform guessing',()=>{
 const mapping={names:new Map([['digdug.zip','Dig Dug'],['desertbr.zip','Desert Breaker']])};
 const c={platformCandidate:'FbNEO',format:'zip',filename:'digdug.zip'},before=JSON.stringify(c);
 assert.equal(arcadeDisplayTitle(c,mapping),'Dig Dug');assert.equal(JSON.stringify(c),before);
 assert.equal(arcadeDisplayTitle({...c,filename:'digdug2.zip'},mapping),null);
 assert.equal(arcadeDisplayTitle({...c,platformCandidate:'MAME'},mapping),null);
 assert.equal(arcadeDisplayTitle({...c,filename:'../digdug.zip'},mapping),null);
});
test('MAME mappings must be explicitly scoped, never reused as FBNeo',()=>{
 const c={platformCandidate:'MAME',format:'zip',filename:'pacman.zip'},m={names:new Map([['pacman.zip','Pac-Man']])};
 assert.equal(arcadeDisplayTitle(c,m),null);assert.equal(arcadeDisplayTitle(c,m,'mame'),'Pac-Man');
 assert.equal(arcadeDisplayTitle({...c,filename:'pacmn.zip'},m,'mame'),null);
});
