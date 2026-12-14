import test from 'node:test';
import assert from 'node:assert/strict';
import {planConsoleDownload} from '../scripts/lib/console-download-plan.mjs';
test('batch tests select real game formats, not saves or tiny metadata',()=>{
 const files=[{artifactId:'save',path:'save.srm',byteSize:100},{artifactId:'game',path:'real.gb',byteSize:1024},{artifactId:'text',path:'readme.txt',byteSize:200}];
 assert.equal(planConsoleDownload('gb',files,new Set(),2000,5000).source.artifactId,'game');
});
test('large images are blocked by policy, not presented as verified downloads',()=>{
 const p=planConsoleDownload('ps3',[{artifactId:'large',path:'real.iso',byteSize:1000000}],new Set(),2000,5000);
 assert.equal(p.state,'blocked_file_limit');assert.equal(p.source.artifactId,'large');
 assert.equal(planConsoleDownload('wii',[{artifactId:'disc',path:'disc.rvz',byteSize:4000}],new Set(),5000,3000).state,'blocked_cache_budget');
});
test('cached files, empty catalogs and unknown consoles never produce fictitious work',()=>{
 assert.equal(planConsoleDownload('gb',[],new Set(),2000,5000).state,'no_supported_source');
 assert.equal(planConsoleDownload('unknown',[],new Set(),2000,5000).state,'unsupported_console');
 assert.equal(planConsoleDownload('constructor',[],new Set(),2000,5000).state,'unsupported_console');
 assert.equal(planConsoleDownload('gb',[{artifactId:'a',path:'a.gb',byteSize:20}],new Set(['a']),2000,5000).state,'already_cached');
});
