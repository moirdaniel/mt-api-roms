import {createHash} from 'node:crypto';
import type {Document} from 'mongodb';
import {isSega16} from './organization.js';

export interface CatalogEdit {artifactId:string;displayTitle?:string|null;description?:string|null;coverArtifactId?:string|null;manualCoverSha?:string|null;groupWithArtifactId?:string|null;separate?:boolean;version:number;_id:string}
export function canonicalRomTitle(filename:string,format:string):string|null{
 let title=filename;
 if(format&&title.toLowerCase().endsWith('.'+format.toLowerCase()))title=title.slice(0,-format.length-1);
 const known=/^(?:USA|Europe|Japan|Spain|France|Germany|Italy|Australia|World|Brazil|Korea|Canada|En|Es|Fr|De|It|Pt|Ja|Nl|Ko|Zh|Rev\s*[A-Z0-9.]+|v\d+(?:\.\d+)*|Disc\s*\d+(?:\s*of\s*\d+)?|Disk\s*\d+|!)$/i;
 let unknown=false;
 title=title.replace(/[([]([^()[\]]+)[)\]]/g,(tag,contents:string)=>{if(contents.split(/[,;]/).map(x=>x.trim()).every(x=>known.test(x)))return '';unknown=true;return tag;});
 if(unknown||/[()[\]]/.test(title))return null;
 title=title.normalize('NFKC').replace(/\s+/g,' ').trim();return title||null;
}
export function groupCatalogRows(rows:Document[],edits:CatalogEdit[]=[],automaticTitles:ReadonlyMap<string,string>=new Map()){
 const byEdit=new Map(edits.map(e=>[e.artifactId,e])),byId=new Map(rows.map(r=>[String(r._id),r]));
 const platform=(r:Document)=>isSega16(r.p.name)?'sega16':String(r.p._id);
 const keys=new Map<string,string>(),parent=new Map<string,string>();
 const root=(k:string):string=>{const p=parent.get(k);if(!p||p===k)return k;const found=root(p);parent.set(k,found);return found;};
 for(const r of rows){const edit=byEdit.get(String(r._id)),title=canonicalRomTitle(r.label,r.format);
  const key=platform(r)+':'+(!edit?.separate&&title&&['original','unknown'].includes(r.v.kind)?title.toLocaleLowerCase('en'):'artifact:'+r._id);
  keys.set(String(r._id),key);parent.set(key,key);
 }
 for(const e of edits){const a=byId.get(e.artifactId),b=byId.get(e.groupWithArtifactId??'');if(!a||!b||e.separate||byEdit.get(String(b._id))?.separate)continue;
  const x=root(keys.get(e.artifactId)!),y=root(keys.get(String(b._id))!);if(x!==y)parent.set(x<y?y:x,x<y?x:y);
 }
 const groups=new Map<string,Document[]>();for(const r of rows){const key=root(keys.get(String(r._id))!);if(!groups.has(key))groups.set(key,[]);groups.get(key)!.push(r);}
 return [...groups].map(([key,members])=>{members.sort((a,b)=>String(a._id).localeCompare(String(b._id)));const edit=members.map(r=>byEdit.get(String(r._id))).find(e=>e?.displayTitle||e?.description||e?.coverArtifactId||e?.manualCoverSha);
  const manualTitle=members.map(r=>byEdit.get(String(r._id))?.displayTitle).find(Boolean);
  return {id:createHash('sha256').update(key).digest('hex'),title:manualTitle??automaticTitles.get(String(members[0]._id))??canonicalRomTitle(members[0].label,members[0].format)??members[0].g.title,members,edit};});
}
