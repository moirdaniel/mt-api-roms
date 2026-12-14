import {readFile} from 'node:fs/promises';
export const arcadeDatUrl='https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/fbneo-split/FBNeo%20-%20Arcade%20Games.dat';
const zipName=/^[a-z0-9_+-]{1,64}\.zip$/i;
export function parseArcadeDat(text){
 if(text.length>8*1024*1024)throw Error('DAT size limit');let at=0,count=0;
 function token(){
  if(++count>1000000)throw Error('DAT token limit');
  while(at<text.length){if(/\s/.test(text[at])){at++;continue;}if(text[at]==='#'||text.slice(at,at+2)==='//'){while(at<text.length&&text[at]!=='\n')at++;continue;}break;}
  if(at===text.length)return null;const ch=text[at++];if(ch==='('||ch===')')return {type:ch};
  if(ch==='"'){let value='';while(at<text.length){const c=text[at++];if(c==='"')return {type:'value',value};if(c==='\\'){const next=text[at++];if(next!=='"'&&next!=='\\')throw Error('DAT invalid escape');value+=next;}else value+=c;if(value.length>8192)throw Error('DAT string limit');}throw Error('DAT unterminated string');}
  let value=ch;while(at<text.length&&!/[\s()]/.test(text[at]))value+=text[at++];if(value.length>8192)throw Error('DAT atom limit');return {type:'word',value};
 }
 function fields(depth=0){if(depth>12)throw Error('DAT nesting limit');const entries=[];while(true){const key=token();if(!key){if(depth)throw Error('DAT unclosed group');return entries;}if(key.type===')'){if(!depth)throw Error('DAT unexpected close');return entries;}if(key.type!=='word')throw Error('DAT invalid field');const value=token();if(!value||value.type===')')throw Error('DAT missing value');entries.push([key.value,value.type==='('?fields(depth+1):value.value]);}}
 const names=new Map(),ambiguous=new Set();
 for(const [kind,game]of fields()){if(kind!=='game'||!Array.isArray(game))continue;const titles=game.filter(([k,v])=>k==='name'&&typeof v==='string');if(titles.length!==1)continue;const title=titles[0][1];if(!title||title.length>256||/[\u0000-\u001f]/.test(title))continue;
  for(const [field,rom]of game){if(field!=='rom'||!Array.isArray(rom))continue;const values=rom.filter(([k,v])=>k==='name'&&typeof v==='string');if(values.length!==1||!zipName.test(values[0][1]))continue;const key=values[0][1].toLowerCase();if(names.has(key)&&names.get(key)!==title)ambiguous.add(key);else names.set(key,title);}
 }
 for(const key of ambiguous)names.delete(key);return names;
}
export async function loadArcadeNames(path='.local/provider-indices/fbneo-names.json',expectedUrl=arcadeDatUrl){
 let data;try{data=JSON.parse(await readFile(path,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}
 if(data.version!==1||data.source?.url!==expectedUrl||!/^[a-f0-9]{64}$/.test(data.source?.sha256)||!data.names||typeof data.names!=='object'||Array.isArray(data.names))throw Error('Invalid arcade mapping');
 const entries=Object.entries(data.names);if(entries.length>30000||entries.some(([k,v])=>!zipName.test(k)||typeof v!=='string'||!v||v.length>256||/[\u0000-\u001f]/.test(v)))throw Error('Invalid arcade identities');
 return {source:data.source,names:new Map(entries)};
}
export function arcadeCoverMatch(c,matcher,mapping,platform='fbneo'){
 if(!mapping||c.platformCandidate?.toLowerCase()!==platform||c.format?.toLowerCase()!=='zip'||!zipName.test(c.filename))return null;
 const title=mapping.names.get(c.filename.toLowerCase());if(!title)return null;const match=matcher(title+'.zip','zip','fbneo');
 return match?{...match,referenceOnly:true,evidence:'official-dat-shortname-'+match.evidence,matchedTitle:title,nameSource:mapping.source}:null;
}
