import test from 'node:test';
import assert from 'node:assert/strict';
import {isSega16,switchRole} from '../src/catalog/organization.js';
test('Genesis aliases exclude separate hardware and collections',()=>{
 for(const name of ['Genesis','Megadrive','Sega Mega Drive'])assert.equal(isSega16(name),true);
 for(const name of ['Sega CD','Mega Drive 32X','Mega Drive Mini'])assert.equal(isSega16(name),false);
});
test('Switch filename hints never assert a verified base game or package identity',()=>{
 assert.equal(switchRole('MrStrkrsBttlLg V1.0.2.nsp'),'possible-update');
 assert.equal(switchRole('Game [Update].nsp'),'possible-update');
 assert.equal(switchRole('Game DLC.nsp'),'possible-dlc');
 for(const name of ['Game.nsp','Game [0100000000000800].nsp','Patchwork.nsp'])assert.equal(switchRole(name),'unknown');
});
