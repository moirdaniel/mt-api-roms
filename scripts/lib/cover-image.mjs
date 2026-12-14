import {createHash} from 'node:crypto';
const signature=Buffer.from([137,80,78,71,13,10,26,10]);
export async function resolveCoverImage(first,entries,request){
 const seen=new Set(),chain=[];let entry=first;
 for(let hop=0;hop<=4;hop++){
  if(!entry||seen.has(entry.path)||entry.type!=='blob'||entry.mode!=='100644'||!/^Named_Boxarts\/[^/\\]+\.png$/i.test(entry.path)||!/^[a-f0-9]{40}$/.test(entry.sha)||!Number.isSafeInteger(entry.size)||entry.size<1||entry.size>8*1024*1024)return null;
  seen.add(entry.path);chain.push(entry.path);const bytes=await request(entry);
  if(bytes.length!==entry.size||createHash('sha1').update(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])).digest('hex')!==entry.sha)return null;
  if(bytes.subarray(0,8).equals(signature))return {bytes,entry,chain};
  // Some thumbnail repositories store same-directory aliases as tiny text blobs.
  if(bytes.length>1024)return null;
  const target=bytes.toString('utf8').trim();if(!/^[^/\\\u0000-\u001f]+\.png$/iu.test(target))return null;
  entry=entries.get('Named_Boxarts/'+target);
 }
 return null;
}
