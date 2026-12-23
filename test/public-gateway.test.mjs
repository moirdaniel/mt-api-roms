import test from 'node:test';import assert from 'node:assert/strict';import {permitted,publicOrigin} from '../deploy/public-gateway.mjs';
test('public gateway admits only exact approved identities and same-origin writes',()=>{
 assert.equal(permitted('GET','/catalog/',undefined,'moirdaniel@gmail.com'),200);
 assert.equal(permitted('GET','/api/v1/catalog',undefined,'daniel@moir.cl'),200);
 assert.equal(permitted('GET','/catalog/',undefined,''),403);
 assert.equal(permitted('GET','/catalog/',undefined,'other@moir.cl'),403);
 assert.equal(permitted('POST','/catalog/login','https://evil.example','daniel@moir.cl'),403);
 assert.equal(permitted('POST','/catalog/login',undefined,'daniel@moir.cl'),403);
 assert.equal(permitted('POST','/catalog/login',publicOrigin,'daniel@moir.cl'),200);
 for(const p of ['/docs','/openapi.json','/catalog-media/manifest.json','/private/rclone/rclone.conf','/health/ready'])assert.equal(permitted('GET',p,undefined,'daniel@moir.cl'),404);
});
