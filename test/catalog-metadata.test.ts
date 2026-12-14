import test from 'node:test';
import assert from 'node:assert/strict';
import {filenameLanguages} from '../src/catalog/metadata.js';
test('language hints require explicit language tags, never countries or title words',()=>{
 assert.deepEqual(filenameLanguages('Aladdin (USA) (En,Fr,De,Es).gba'),['en','fr','de','es']);
 assert.deepEqual(filenameLanguages('Game [ESP] (Spanish).zip'),['es']);
 for(const name of ['Spanish Adventure.zip','Game (Europe) (M5).zip','Game (Spain).zip','Game (Japan).zip','Game (USA, Europe).zip','Game (Esp hack).zip'])assert.deepEqual(filenameLanguages(name),[]);
});
