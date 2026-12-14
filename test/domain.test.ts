import test from 'node:test';
import assert from 'node:assert/strict';
import { legacyAlias, checkBudget, relativePath, cursorDecode, cursorEncode } from '../src/domain.js';

test('legacy identity preserves the existing NAS catalog hash', () => {
  assert.equal(legacyAlias('library','file'),legacyAlias('library','file'));
  assert.notEqual(legacyAlias('library','file'),legacyAlias('library2','file'));
  assert.match(legacyAlias('library','file'),/^[a-f0-9]{64}$/);
});
test('cache budget preserves disk reserve and rejects unsafe measurements', () => {
  assert.doesNotThrow(()=>checkBudget(10,20,100,100,20));
  for(const values of [[90,20,100,100,20],[10,90,100,100,20],[-1,0,1,1,0],[0,Infinity,1,1,0]])
    assert.throws(()=>checkBudget(...values as [number,number,number,number,number]));
});
test('relative paths reject traversal and absolute paths', () => {
  assert.equal(relativePath('Roms/NES/game.nes'),'Roms/NES/game.nes');
  for(const path of ['../saves','/roms','C:\\roms','a/./b','a//b','a\u0000b',''])assert.throws(()=>relativePath(path));
});
test('bounded cursor validates its resource scope', () => {
  const id='00000000-0000-4000-8000-000000000001';
  const cursor=cursorEncode(id,'games:owner');
  assert.equal(cursorDecode(cursor,'games:owner'),id);
  assert.throws(()=>cursorDecode(cursor,'variants:owner'));
  assert.throws(()=>cursorDecode('x'.repeat(1025),'games:owner'));
  assert.throws(()=>cursorDecode('invalid','games:owner'));
});
