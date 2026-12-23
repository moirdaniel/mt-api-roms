import test from 'node:test';import assert from 'node:assert/strict';import {safeX68000Candidate,approvedX68000Match} from './lib/x68000-review.mjs';
test('batch review requires exact title, one image, publisher and consistent index',()=>{
 const path='Named_Boxarts/Game (1990)(Publisher)(Disk 1 of 2).png',sha='a'.repeat(40),id='b'.repeat(64),e={path,sha,type:'blob',mode:'100644',size:100},index=new Map([[path,e]]),item={id,filename:'Game.zip',candidates:[{path,sha}]};
 assert.equal(safeX68000Candidate(item,index)?.path,path);
 assert.equal(safeX68000Candidate({...item,filename:'Other.zip'},index),null);
 assert.equal(safeX68000Candidate({...item,candidates:[{path,sha},{path,sha:'c'.repeat(40)}]},index),null);
 assert.equal(safeX68000Candidate(item,new Map([[path,{...e,mode:'120000'}]])),null);
 const a={revision:sha,items:[{id,filename:'Game.zip',path,sha}]},c={legacyId:id,filename:'Game.zip',platformCandidate:'Sharp X68000'};
 assert.equal(approvedX68000Match(c,{revision:sha,entries:index},a)?.referenceOnly,true);
 assert.equal(approvedX68000Match(c,{revision:'z',entries:index},a),null);
 assert.equal(approvedX68000Match({...c,platformCandidate:'MAME'},{revision:sha,entries:index},a),null);
});
