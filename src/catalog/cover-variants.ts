import {lstat,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
export async function coverVariant(root:string,sourceSha:string,variant:'thumbnail'|'detail'){
 if(!/^[a-f0-9]{64}$/.test(sourceSha)||!['thumbnail','detail'].includes(variant))return null;
 const path=resolve(root,'optimized-v1',sourceSha+'.'+variant+'.webp');
 try{
  const info=await lstat(path),metaInfo=await lstat(path+'.json');
  if(!info.isFile()||info.isSymbolicLink()||info.size>1048576||!metaInfo.isFile()||metaInfo.isSymbolicLink()||metaInfo.size>4096)return null;
  const meta=JSON.parse(await readFile(path+'.json','utf8')),bytes=await readFile(path);
  const etag=createHash('sha256').update(bytes).digest('hex');
  if(meta.sourceSha256!==sourceSha||meta.sha256!==etag||meta.byteSize!==bytes.length||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')return null;
  return {bytes,etag};
 }catch{return null;}
}
