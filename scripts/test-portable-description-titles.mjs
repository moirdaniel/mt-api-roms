import test from 'node:test';import assert from 'node:assert/strict';import {descriptionTitle,legacyDescriptionTitle} from './lib/description-title.mjs';
test('portable known tags preserve title, platform and ambiguous annotations',()=>{
 assert.equal(descriptionTitle('Game [E].gbc','gbc','gbc'),'Game');assert.equal(legacyDescriptionTitle('Game [E].gbc','gbc','gbc'),null);
 assert.equal(descriptionTitle('Game (USA) (SGB Enhanced).gb','gb','gb'),'Game');
 assert.equal(descriptionTitle('Game, The (Europe).gba','gba','gba'),'The Game');
 for(const file of ['Game [Hack].gbc','Game (Translation).gbc','Game (Proto).gbc'])assert.equal(descriptionTitle(file,'gbc','gbc'),null);
 assert.equal(descriptionTitle('Game [E].zip','zip','mame'),null);
});
