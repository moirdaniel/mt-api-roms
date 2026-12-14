import test from 'node:test';import assert from 'node:assert/strict';
import {createCoverMatcher} from '../scripts/lib/missing-covers.mjs';
const entry=name=>({path:'Named_Boxarts/'+name+'.png',mode:'100644',type:'blob',sha:'a'.repeat(40),size:100});
test('reference covers match translated labels but never claim a verified ROM region',()=>{
 const match=createCoverMatcher([entry('Shin Megami Tensei (Japan)'),entry('Sonic Blast Man II (USA)'),entry('Sonic Blast Man II (Europe)')]);
 assert.equal(match('Shin Megami Tensei (ESP).sfc','sfc','snes')?.referenceOnly,true);
 assert.match(match('Sonic Blast Man II (ESP).sfc','sfc','snes')?.entry.path??'',/Europe/);
 assert.equal(match('Sonic Blast Man II [hack].sfc','sfc','snes'),null);
 assert.equal(match('Sonic Blast Man 2 (ESP).sfc','sfc','snes'),null);
});
test('Nintendo filename IDs constrain region and article order without fuzzy matching',()=>{
 const match=createCoverMatcher([entry('Ant Bully, The (Europe)'),entry('Ant Bully, The (USA)'),entry('Mini Ninjas (USA)'),entry('Mario Kart Wii (USA)')]);
 assert.match(match('The Ant Bully [GAXP5D].rvz','rvz','gc')?.entry.path??'',/Europe/);
 assert.match(match('Mini Ninjas [RNJE4F].rvz','rvz','wii')?.entry.path??'',/USA/);
 assert.equal(match('The Ant Bully [GAXJ5D].rvz','rvz','gc'),null);
 assert.equal(match('Mini Ninjas [NOTANID].rvz','rvz','wii'),null);
 assert.equal(match('Mario Kart Wii CTGP Revolution [RMCEG2].rvz','rvz','wii'),null);
 assert.equal(match('The Ant Bully [GAXP5D].rvz','rvz','snes'),null);
});
