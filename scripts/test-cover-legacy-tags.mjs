import assert from 'node:assert/strict';
import {createCoverMatcher} from './lib/missing-covers.mjs';
const matcher=createCoverMatcher([
 {path:'Named_Boxarts/Mario Golf (Europe).png'},
 {path:'Named_Boxarts/Turok 2 - Seeds of Evil (USA).png'},
 {path:'Named_Boxarts/Nuts _ Milk (Japan).png'},
 {path:'Named_Boxarts/Tempest 2000 (World).png'},
]);
assert.ok(matcher('Mario Golf (E) [C][!].gbc','gbc','gbc'));
assert.ok(matcher('Turok 2 - Seeds of Evil (U) (M4) [C][!].gbc','gbc','gbc'));
assert.equal(matcher('Mario Golf (U) [C][!].gbc','gbc','gbc'),null);
assert.equal(matcher('Mario Golf (E) [h1].gbc','gbc','gbc'),null);
assert.equal(matcher('Mario Golf (E) [C][!].nes','nes','nes'),null);
assert.equal(matcher('Mario Golf (E) (Sunsoft).gbc','gbc','gbc'),null);
assert.equal(matcher('Nuts & Milk (Japan).nes','nes','nes')?.evidence,'exact-provider-filename-sanitization');
assert.ok(matcher('Tempest 2000 (1994).jag','jag','jaguar'));
assert.equal(matcher('Tempest 2000 (1994) (PD).jag','jag','jaguar'),null);
console.log('Legacy handheld tags, strict regions, provider filenames and year metadata passed');
