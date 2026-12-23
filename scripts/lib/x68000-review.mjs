export function safeX68000Candidate(item,index){
 if(!/^[a-f0-9]{64}$/.test(item.id??'')||!item.filename?.endsWith('.zip')||/[+]|proto|demo|sample|compilation/i.test(item.filename))return null;
 const title=item.filename.slice(0,-4),prefix='Named_Boxarts/'+title+' ',candidates=item.candidates??[];
 if(!candidates.length||new Set(candidates.map(e=>e.sha)).size!==1)return null;
 const publishers=new Set(),years=new Set();
 for(const c of candidates){
  const e=index.get(c.path);if(!e||!/^Named_Boxarts\/[^/\\]+\.png$/.test(c.path)||e.type!=='blob'||e.mode!=='100644'||e.sha!==c.sha||!/^[a-f0-9]{40}$/.test(c.sha)||!c.path.startsWith(prefix)||e.size<=0||e.size>=8388608)return null;
  let tail=c.path.slice(prefix.length).replace(/\.png$/,'');const tags=[...tail.matchAll(/\(([^()]*)\)/g)].map(x=>x[1]);
  if(!tags.length||tail.replace(/\([^()]*\)/g,'').trim())return null;
  if(/^19\d\d$/.test(tags[0]))years.add(tags.shift());
  const publisher=tags.shift();if(!publisher||/disk|alt|proto|demo|19xx/i.test(publisher))return null;publishers.add(publisher.toLowerCase());
  if(tags.some(t=>! /^(?:Disk \d+ of \d+|Disk [A-Z0-9]+|System|Program|Data|Alt \d+)$/i.test(t)))return null;
 }
 if(publishers.size!==1||years.size>1)return null;
 return {...candidates.slice().sort((a,b)=>a.path.localeCompare(b.path))[0],id:item.id,filename:item.filename};
}
export function approvedX68000Match(c,index,approval){
 if(c.platformCandidate!=='Sharp X68000'||approval?.revision!==index.revision)return null;
 const a=approval.items?.find(x=>x.id===c.legacyId&&x.filename===c.filename);if(!a)return null;
 const entry=index.entries.get(a.path);if(!entry||entry.sha!==a.sha||entry.mode!=='100644'||entry.type!=='blob')return null;
 return {entry,referenceOnly:true,evidence:'reviewed-x68000-exact-title-single-image',matchedTitle:c.filename.slice(0,-4)};
}
