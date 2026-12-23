import test from 'node:test';import assert from 'node:assert/strict';
import {downloadFilename,attachmentHeader} from '../src/downloads/filename.js';
test('downloads keep readable original names and RFC5987 Unicode without path or header injection',()=>{
 assert.equal(downloadFilename('1942 (ESP).nes','nes'),'1942 (ESP).nes');
 assert.equal(downloadFilename('../private/Juego España.nes','nes'),'Juego España.nes');
 assert.equal(downloadFilename('C:\\secret\\Mario.nes','nes'),'Mario.nes');
 assert.match(attachmentHeader('Juego España.nes','nes'),/filename\*=UTF-8''Juego%20Espa%C3%B1a.nes/);
 for(const bad of ['a"\r\nX-Bad: yes.nes','NUL.nes','../../..','漢'.repeat(300)+'.nes']){const name=downloadFilename(bad,'nes'),header=attachmentHeader(bad,'nes');assert.ok(!/[\r\n\\/:"<>|?*]/.test(name));assert.ok(Buffer.byteLength(name)<180);assert.ok(!/[\r\n]/.test(header));}
});
