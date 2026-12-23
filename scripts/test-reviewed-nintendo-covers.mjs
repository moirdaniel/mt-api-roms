import test from 'node:test';import assert from 'node:assert/strict';import {reviewedNintendoIdentity} from './lib/reviewed-nintendo-covers.mjs';
test('reviewed Nintendo cover requires known filename, database ID, title and platform',()=>{
 const c={platformCandidate:'GameCube',format:'rvz',filename:"The Legend of Zelda Collector's Edition [PZLP01].rvz"},index={games:{PZLP01:{type:'GameCube',name:"The Legend of Zelda: Collector's Edition",locales:{}}}};
 assert.equal(reviewedNintendoIdentity(c,index).id,'PZLP01');assert.equal(reviewedNintendoIdentity({...c,platformCandidate:'Wii'},index),null);
 assert.equal(reviewedNintendoIdentity({...c,filename:'Zelda Mod [PZLP01].rvz'},index),null);
 assert.equal(reviewedNintendoIdentity(c,{games:{PZLP01:{type:'GameCube',name:'Another title',locales:{}}}}),null);
});
