import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {createHash} from 'node:crypto';
import {copyVerified,validateSource} from '../src/downloads/transfer-file.js';

test('streams, reports progress and publishes only a verified copy',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-'));const file=join(root,'copy.bin');
 try{const bytes=Buffer.from('fixture owned by the test');const progress:number[]=[];
 const result=await copyVerified({stream:Readable.from([bytes.subarray(0,5),bytes.subarray(5)]),destination:file,expectedBytes:bytes.length,expectedMd5:createHash('md5').update(bytes).digest('hex'),signal:new AbortController().signal,onProgress:async n=>{progress.push(n);}});
 assert.deepEqual(await readFile(file),bytes);assert.equal(result.sha256,createHash('sha256').update(bytes).digest('hex'));assert.equal(progress.at(-1),bytes.length);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('checksum, truncation, oversized content, cancellation and existing output fail closed',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-'));
 try{for(const [size,md5,abort] of [[3,'0'.repeat(32),false],[4,undefined,false],[2,undefined,false],[3,undefined,true]] as const){
 const controller=new AbortController();if(abort)controller.abort();
 await assert.rejects(copyVerified({stream:Readable.from([Buffer.from('abc')]),destination:join(root,'bad.bin'),expectedBytes:size,expectedMd5:md5,signal:controller.signal,onProgress:async()=>{}}));
 assert.deepEqual(await readdir(root),[]);
 }
 const options={stream:Readable.from([Buffer.from('abc')]),destination:join(root,'ok.bin'),expectedBytes:3,expectedSha256:createHash('sha256').update('abc').digest('hex'),signal:new AbortController().signal,onProgress:async()=>{}};
 await copyVerified(options);await assert.rejects(copyVerified({...options,stream:Readable.from(['abc'])}));assert.equal((await readFile(options.destination)).toString(),'abc');
 }finally{await rm(root,{recursive:true,force:true});}
});
test('NAS source paths cannot inject smbclient commands or escape a share',()=>{
 const good={artifactId:'00000000-0000-4000-8000-000000000001',share:'NES',path:"Mario (ESP).nes",byteSize:3,md5:'a'.repeat(32)};
 assert.deepEqual(validateSource(good),good);
 for(const path of ['../bad','/absolute','bad;quit','bad";!x','bad\\path','bad\nname'])assert.throws(()=>validateSource({...good,path}));
 assert.throws(()=>validateSource({...good,share:'Private'}));assert.throws(()=>validateSource({...good,md5:null}));
});
