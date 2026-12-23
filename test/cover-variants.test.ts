import {test} from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,symlink} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createHash} from 'node:crypto';
import sharp from 'sharp';import {coverVariant} from '../src/catalog/cover-variants.js';
test('WebP derivatives validate integrity, reject unsafe paths and leave source untouched',async()=>{
 const root=await mkdtemp(join(tmpdir(),'apiroms-webp-'));try{
  await mkdir(join(root,'optimized-v1'));const source=await sharp({create:{width:480,height:640,channels:3,background:'#20ab77'}}).png().toBuffer(),sha=createHash('sha256').update(source).digest('hex');
  await writeFile(join(root,'original.png'),source);const bytes=await sharp(source).resize({width:240}).webp({quality:82}).toBuffer(),etag=createHash('sha256').update(bytes).digest('hex'),file=join(root,'optimized-v1',sha+'.thumbnail.webp');
  await writeFile(file,bytes);await writeFile(file+'.json',JSON.stringify({sourceSha256:sha,sha256:etag,byteSize:bytes.length}));
  assert.equal((await coverVariant(root,sha,'thumbnail'))?.etag,etag);assert.equal(await coverVariant(root,sha,'detail'),null);assert.equal(await coverVariant(root,'../bad','thumbnail'),null);
  await writeFile(file,Buffer.from('corrupted'));assert.equal(await coverVariant(root,sha,'thumbnail'),null);
  await rm(file);await symlink(join(root,'original.png'),file);assert.equal(await coverVariant(root,sha,'thumbnail'),null);
 }finally{await rm(root,{recursive:true,force:true});}
});
