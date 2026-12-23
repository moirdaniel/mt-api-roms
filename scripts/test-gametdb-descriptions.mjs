import test from 'node:test';import assert from 'node:assert/strict';import {gameTdbDescription} from './lib/gametdb-description-match.mjs';
test('GameTDB requires exact ID, title and platform; mods and unknowns stay pending',()=>{
 const c={platformCandidate:'Wii',filename:'Super Mario Galaxy [RMGE01].rvz',format:'rvz'},index={source:{sha256:'a'.repeat(64)},games:{RMGE01:{name:'Super Mario Galaxy',type:'Wii',locales:{ES:{title:'Super Mario Galaxy',description:'Una descripcion suficientemente larga para probar el emparejamiento.'}}}}};
 assert.equal(gameTdbDescription(c,index).language,'es');assert.equal(gameTdbDescription({...c,platformCandidate:'GameCube'},index),null);
 assert.equal(gameTdbDescription({...c,filename:'Super Mario Galaxy Mod [RMGE01].rvz'},index),null);
 assert.equal(gameTdbDescription({...c,filename:'Super Mario Galaxy [RMGP01].rvz'},index),null);
});
