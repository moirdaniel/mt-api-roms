import test from 'node:test';
import assert from 'node:assert/strict';
import {consoles,eligibleFile} from './lib/reviewed-console-policy.mjs';
test('reviewed consoles have unique paths and keys, excluding ambiguous packages',()=>{
 assert.equal(consoles.length,23);
 assert.equal(new Set(consoles.map(c=>c.key)).size,23);
 assert.equal(new Set(consoles.map(c=>c.path)).size,23);
 assert.ok(!consoles.some(c=>['ps4','ps5','sega32x','windows','scummvm'].includes(c.key)));
});
test('save and configuration files never become games',()=>{
 for(const c of consoles)for(const path of ['save.srm','save.sav','gamelist.xml','gamelist.xml.old','game.cfg','game.ini','state.fs','nvram/data.zip','saves/game.'+c.formats[0],'config/game.'+c.formats[0],'../game.'+c.formats[0]])assert.equal(eligibleFile({Path:path},c),false,path);
});
test('platform-specific formats are accepted without crossing platforms',()=>{
 for(const c of consoles)for(const ext of c.formats)assert.equal(eligibleFile({Path:'Game (Europe).'+ext.toUpperCase()},c),true);
 assert.equal(eligibleFile({Path:'Color.wsc'},consoles.find(c=>c.key==='wonderswan')),false);
 assert.equal(eligibleFile({Path:'game.bin'},consoles.find(c=>c.key==='ngpc')),false);
 for(const name of ['neogeo.zip','neogeo (3).zip','konamigx.zip','skns.zip'])assert.equal(eligibleFile({Path:name},consoles.find(c=>c.key==='mame')),false);
});
