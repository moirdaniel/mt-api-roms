export function reviewPsxDuplicates(records,sources,existing){
 const known=new Map();
 const fingerprint=s=>/^[a-f0-9]{32}$/i.test(s.md5??'')?s.byteSize+':'+s.md5.toLowerCase():null;
 for(const s of existing.filter(s=>s.consoleKey==='ps1')){const k=fingerprint(s);if(k&&!known.has(k))known.set(k,s.artifactId);}
 const byFile=new Map(sources.map(s=>[s.fileId,s])),accepted=[],pending=[];
 for(const r of records){const s=byFile.get(r.fileId);if(!s)throw Error('Missing verified Drive location');
  if(s.consoleKey!=='ps1'){accepted.push(r);continue;}
  const k=fingerprint(s);if(k&&known.has(k)){pending.push({name:r.name,fileId:r.fileId,reason:'same-size-and-md5',reference:known.get(k)});continue;}
  if(k)known.set(k,s.artifactId);accepted.push(r);
 }
 return {accepted,pending};
}
