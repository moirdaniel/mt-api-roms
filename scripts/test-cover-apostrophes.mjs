import assert from 'node:assert/strict';
import {createCoverMatcher} from './lib/missing-covers.mjs';
const match=createCoverMatcher([
 {path:"Named_Boxarts/Franklin's Great Adventures (USA).png"},
 {path:"Named_Boxarts/Super Ghouls'n Ghosts (USA, Europe).png"},
]);
assert.equal(match('Franklin_s Great Adventures (USA).gba','gba','gba')?.evidence,'exact-title-restored-apostrophe');
assert.equal(match('Super Ghouls_n Ghosts (USA, Europe).gba','gba','gba')?.referenceOnly,true);
assert.equal(match('Franklin_s Great Adventures (Japan).gba','gba','gba'),null);
assert.equal(match('Franklin_s Great Adventures (Hack).gba','gba','gba'),null);
assert.equal(match('Franklin_s Different Adventure (USA).gba','gba','gba'),null);
assert.equal(match("Franklin's Great Adventures (USA).gba",'gba','gba')?.evidence,'exact-filename');
console.log('6 cover apostrophe assertions passed');
