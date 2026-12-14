import assert from 'node:assert/strict';
import {coverPlatformKey,coverRepository,createCoverMatcher} from './lib/missing-covers.mjs';
for(const [name,key,repo]of [['Amiga 1200','amiga','Commodore_-_Amiga'],['Amstardcpc','cpc','Amstrad_-_CPC'],['Familydisk','fds','Nintendo_-_Family_Computer_Disk_System'],['Neogeo CD','neogeocd','SNK_-_Neo_Geo_CD'],['Pokemini','pokemini','Nintendo_-_Pokemon_Mini']]){assert.equal(coverPlatformKey(name),key);assert.equal(coverRepository(name),repo);}
assert.equal(coverRepository('Unknown console'),undefined);
assert.equal(coverRepository('Comodore 64'),'Commodore_-_64');
assert.equal(coverRepository('Commodore 64'),'Commodore_-_64');
assert.equal(coverRepository('C20'),undefined);
assert.equal(coverRepository('Naomi'),'Sega_-_Naomi');
const matcher=createCoverMatcher([{path:'Named_Boxarts/Ikari Warriors.png'},{path:'Named_Boxarts/Other Game (USA).png'}]);
assert.ok(matcher('Ikari Warriors (UK) (1986).dsk','dsk','cpc'));
assert.equal(matcher('Ikari Warriors (UK) (1986).dsk','dsk','nes'),null);
assert.equal(matcher('Other Game (Japan).zip','zip','nes'),null);
assert.equal(matcher('Ikari Warriors (Hack).dsk','dsk','cpc'),null);
assert.equal(matcher('Ikari Warrior.dsk','dsk','cpc'),null);
const c64=createCoverMatcher([{path:'Named_Boxarts/Defender of the Crown (USA, Europe).png'}]);
assert.ok(c64('Defender of the Crown (USA, Europe) (Side 2).nib','nib','c64'));
assert.equal(c64('Defender of the Crown (USA, Europe) (Hack).nib','nib','c64'),null);
assert.equal(c64('Defender of the Crown (USA, Europe) (Side 2).nes','nes','nes'),null);
console.log('Cover platform aliases and conservative matching passed');
