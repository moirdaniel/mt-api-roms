import test from 'node:test';
import assert from 'node:assert/strict';
import {CatalogSessions,sameLocalOrigin} from '../src/catalog/sessions.js';
test('catalog sessions and launch links are bounded, private and expire',()=>{
 let now=100;const sessions=new CatalogSessions(()=>now);
 const link=sessions.access();assert.equal(sessions.consumeAccess(link),true);assert.equal(sessions.consumeAccess(link),false);
 const cookie=sessions.create();assert.equal(sessions.valid('apiroms_catalog='+cookie),true);assert.equal(sessions.valid('other='+cookie),false);
 sessions.remove('apiroms_catalog='+cookie);assert.equal(sessions.valid('apiroms_catalog='+cookie),false);
 const expired=sessions.create(),expiredLink=sessions.access();now+=3600001;assert.equal(sessions.valid('apiroms_catalog='+expired),false);assert.equal(sessions.consumeAccess(expiredLink),false);
});
test('cross-site requests and nonlocal hosts cannot establish catalog sessions',()=>{
 assert.equal(sameLocalOrigin('127.0.0.1:18861','http://127.0.0.1:18861'),true);
 assert.equal(sameLocalOrigin('localhost:18861',undefined),true);
 assert.equal(sameLocalOrigin('evil.example','http://evil.example'),false);
 assert.equal(sameLocalOrigin('127.0.0.1:18861','http://evil.example'),false);
 assert.equal(sameLocalOrigin('127.0.0.1:18861','null'),false);
 assert.equal(sameLocalOrigin('100.84.14.87:18861','http://100.84.14.87:18861','http://100.84.14.87:18861'),true);
 assert.equal(sameLocalOrigin('100.84.14.87:18861','https://evil.example','http://100.84.14.87:18861'),false);
 assert.equal(sameLocalOrigin('evil.example','http://evil.example','http://100.84.14.87:18861'),false);
});
