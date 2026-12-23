import {readFile} from 'node:fs/promises';
import {cleanTitle,titleKey,platformKey} from './enrichment.mjs';
import {resolveCoverImage} from './cover-image.mjs';
import {loadArcadeNames,arcadeCoverMatch} from './arcade-dat.mjs';
import {reviewedMetadataKey,reviewedRepositoryByKey} from './reviewed-metadata.mjs';
import {psxCoverReference} from './psx-cover-reference.mjs';
import {reviewedSmallGap} from './reviewed-small-gaps.mjs';
import {approvedX68000Match} from './x68000-review.mjs';
function coverIdentity(filename,format,key){
 let name=filename;if(format&&name.toLowerCase().endsWith('.'+format.toLowerCase()))name=name.slice(0,-format.length-1);
 let invalid=false;const regions=new Set();let idRegion=null;
 const regionNames=new Map(['USA','Europe','Japan','World','Australia','Canada','Spain','France','Germany','Italy','Korea','China','Taiwan','Brazil','UK'].map(x=>[x.toLowerCase(),x]));
 name=name.replace(/[([]([^()[\]]+)[)\]]/g,(whole,tag)=>{
  if(['cpc','a2600','a5200','a7800','jaguar'].includes(key)&&/^(?:19|20)\d{2}$/.test(tag))return ' ';
  if(key==='c64'&&/^Side \d+$/i.test(tag))return ' ';
  if(['gb','gbc','gba'].includes(key)){
   const region=({U:'USA',E:'Europe',J:'Japan',W:'World'})[tag.toUpperCase()];if(region){regions.add(region);return ' ';}
   if(/^(?:M\d{1,2}|C|S|SGB Enhanced|GB Compatible)$/i.test(tag))return ' ';
  }
  if((key==='gc'&&/^[GD][A-Z0-9]{5}$/.test(tag))||(key==='wii'&&/^[RSHW][A-Z0-9]{5}$/.test(tag))){idRegion=({P:'Europe',E:'USA',J:'Japan',K:'Korea',D:'Germany',F:'France',I:'Italy',S:'Spain',A:'World',U:'Australia',T:'Korea',Q:'Korea',H:'Netherlands',R:'Russia',L:'Europe',M:'Europe',V:'Europe',B:'USA',N:'USA'})[tag[3]]??null;if(!idRegion)invalid=true;return ' ';}
  const tokens=tag.split(/[,;]/).map(x=>x.trim());if(tokens.every(t=>regionNames.has(t.toLowerCase())||/^(?:En|Es|ESP|Spa|Fr|De|It|Pt|Ja|Nl|Ko|Zh|Rev [0-9A-Z.]+|Disc \d+|v\d+(?:\.\d+)*|!)$/i.test(t))){for(const t of tokens)if(regionNames.has(t.toLowerCase()))regions.add(regionNames.get(t.toLowerCase()));return ' ';}
  invalid=true;return whole;
 });
 if(invalid||/[()[\]]/.test(name))return null;
 if(idRegion){if(regions.size&&!regions.has(idRegion)&&!regions.has('World'))return null;regions.add(idRegion);}
 // Move articles to a common position without dropping them from the identity.
 name=name.trim();const suffix=name.match(/,\s*(The|A|An)$/i);if(suffix)name=suffix[1]+' '+name.slice(0,suffix.index).trim();
 const normalized=titleKey(name);return normalized.length>=3?{key:normalized,regions:[...regions]}:null;
}
export function createCoverMatcher(entries){
 const full=new Map(),base=new Map();
 for(const e of entries){const name=e.path.split('/').at(-1).replace(/\.png$/i,''),f=titleKey(name);if(!full.has(f))full.set(f,[]);full.get(f).push(e);const id=coverIdentity(name,'','');if(!id)continue;if(!base.has(id.key))base.set(id.key,[]);base.get(id.key).push({entry:e,regions:id.regions});}
 const matchFile=(filename,format,key)=>{
  const exact=full.get(titleKey(filename.replace(/\.[a-z0-9]+$/i,'')))??[];if(exact.length===1)return {entry:exact[0],referenceOnly:false,evidence:'exact-filename'};if(exact.length>1)return null;
  const id=coverIdentity(filename,format,key);if(!id)return null;
  let matches=base.get(id.key)??[];if(id.regions.length)matches=matches.filter(e=>!e.regions.length||e.regions.some(r=>id.regions.includes(r)||r==='World'));
  if(!matches.length)return null;
  const rank=e=>Math.min(...e.regions.map(r=>({World:0,Europe:1,USA:2,Japan:3})[r]??4),5);
  matches=[...matches].sort((a,b)=>rank(a)-rank(b)||a.entry.path.localeCompare(b.entry.path));
  return {...matches[0],referenceOnly:true,evidence:id.regions.length?'exact-title-region-hint':'exact-title-reference-cover'};
 };
 return (filename,format,key)=>{
  const direct=matchFile(filename,format,key);if(direct)return direct;
  const sanitized=filename.replace(/[&*\/:`<>?\\|"]/g,'_');
  if(sanitized!==filename){const match=matchFile(sanitized,format,key);if(match)return {...match,referenceOnly:true,evidence:'exact-provider-filename-sanitization'};}
  // Some exporters replace apostrophes with underscores; require an exact title match.
  if(!/[\p{L}]_[\p{L}]/u.test(filename))return null;
  const restored=filename.replace(/(?<=[\p{L}])_(?=[\p{L}])/gu,"'");
  const match=matchFile(restored,format,key);
  return match?{...match,referenceOnly:true,evidence:'exact-title-restored-apostrophe'}:null;
 };
}
const repos={nes:'Nintendo_-_Nintendo_Entertainment_System',snes:'Nintendo_-_Super_Nintendo_Entertainment_System',n64:'Nintendo_-_Nintendo_64',gb:'Nintendo_-_Game_Boy',gbc:'Nintendo_-_Game_Boy_Color',gba:'Nintendo_-_Game_Boy_Advance',gc:'Nintendo_-_GameCube',wii:'Nintendo_-_Wii',wiiu:'Nintendo_-_Wii_U',nds:'Nintendo_-_Nintendo_DS','3ds':'Nintendo_-_Nintendo_3DS',ps1:'Sony_-_PlayStation',ps2:'Sony_-_PlayStation_2',ps3:'Sony_-_PlayStation_3',psp:'Sony_-_PlayStation_Portable',megadrive:'Sega_-_Mega_Drive_-_Genesis',mastersystem:'Sega_-_Master_System_-_Mark_III',dreamcast:'Sega_-_Dreamcast',xbox:'Microsoft_-_Xbox',xbox360:'Microsoft_-_Xbox_360',a2600:'Atari_-_2600',a5200:'Atari_-_5200',a7800:'Atari_-_7800',jaguar:'Atari_-_Jaguar',lynx:'Atari_-_Lynx'};
const extraRepos={amiga:'Commodore_-_Amiga',cpc:'Amstrad_-_CPC',c64:'Commodore_-_64',naomi:'Sega_-_Naomi',fds:'Nintendo_-_Family_Computer_Disk_System',neogeo:'SNK_-_Neo_Geo',neogeocd:'SNK_-_Neo_Geo_CD',pokemini:'Nintendo_-_Pokemon_Mini',gameandwatch:'Handheld_Electronic_Game',fbneo:'FBNeo_-_Arcade_Games',atomiswave:'Atomiswave','3do':'The_3DO_Company_-_3DO'};
export function coverPlatformKey(name){const n=name.toLowerCase().replace(/[^a-z0-9]/g,'');return platformKey(name)??({amiga1200:'amiga',amstardcpc:'cpc',amstradcpc:'cpc',comodore64:'c64',commodore64:'c64',naomi:'naomi',familydisk:'fds',neogeo:'neogeo',neogeocd:'neogeocd',pokemini:'pokemini',gameandwatch:'gameandwatch',fbneo:'fbneo',atomiswave:'atomiswave','3do':'3do'})[n]??null;}
export function coverRepository(name){const key=coverPlatformKey(name)??reviewedMetadataKey(name);return repos[key]??extraRepos[key]??reviewedRepositoryByKey[key];}
export function exactCover(entries,filename,format){
 const full=titleKey(filename.replace(/\.[a-z0-9]+$/i,''));
 const exact=entries.filter(e=>titleKey(e.path.split('/').at(-1).replace(/\.png$/i,''))===full);
 if(exact.length===1)return exact[0];if(exact.length>1)return null;
 const clean=cleanTitle(filename,format);if(!clean)return null;
 const region=value=>value.match(/\((USA|Europe|Japan|Spain|France|Germany|Australia|Korea|Brazil)\)/i)?.[1].toLowerCase();
 const expectedRegion=region(filename);
 const same=entries.filter(e=>{const candidateRegion=region(e.path);if(expectedRegion&&candidateRegion&&expectedRegion!==candidateRegion)return false;const c=cleanTitle(e.path.split('/').at(-1).replace(/\.png$/i,''));return c&&titleKey(c)===titleKey(clean);});
 return same.length===1?same[0]:null;
}
export async function* missingCovers(candidates,existing,request,{limit=12,indexRoot='.local/provider-indices',fallbackRoot='/home/dmoir/aurora-artwork-worker/output/real-catalog/provider',smallestFirst=false}={}){
 let x68000Approval;try{x68000Approval=JSON.parse(await readFile('.local/reviews/x68000-approved.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const cache=new Map(),queues=new Map(),arcadeNames=await loadArcadeNames(),mameNames=await loadArcadeNames('.local/provider-indices/mame-names.json','https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/mame/MAME.dat');let found=0;
 for(const c of candidates){if(existing.has(c.legacyId))continue;
  const repo=coverRepository(c.platformCandidate);if(!repo)continue;
  if(!cache.has(repo)){
   try{let bytes;try{bytes=await readFile(indexRoot+'/'+repo+'.json','utf8');}catch(e){if(e.code!=='ENOENT')throw e;bytes=await readFile(fallbackRoot+'/'+repo+'.json','utf8');}const j=JSON.parse(bytes);if(j.truncated||!/^[a-f0-9]{40}$/.test(j.sha))throw Error('Incomplete source index');const entries=j.tree.filter(e=>e.type==='blob'&&e.mode==='100644'&&/^Named_Boxarts\/[^/]+\.png$/i.test(e.path)&&e.size<8*1024*1024);cache.set(repo,{revision:j.sha,entries:new Map(entries.map(e=>[e.path,e])),match:createCoverMatcher(entries)});}catch{cache.set(repo,null);}
  }
  const index=cache.get(repo);if(!index)continue;const key=coverPlatformKey(c.platformCandidate)??reviewedMetadataKey(c.platformCandidate);const match=index.match(c.filename,c.format,key)??arcadeCoverMatch(c,index.match,arcadeNames)??arcadeCoverMatch(c,index.match,mameNames,'mame')??psxCoverReference(c,index.match)??reviewedSmallGap(c,index.match,index.entries)??approvedX68000Match(c,index,x68000Approval);if(!match)continue;
  if(!queues.has(key))queues.set(key,[]);queues.get(key).push({c,index,match,repo});
 }
 while(found<limit){const focus=['nes','snes','gc','wii'].filter(k=>queues.get(k)?.length),keys=smallestFirst?[...queues.keys()].filter(k=>queues.get(k).length):focus.length?focus:[...queues.keys()].filter(k=>queues.get(k).length);if(!keys.length)break;
 for(const key of keys){if(found>=limit)break;const {c,index,match,repo}=queues.get(key).shift(),entry=match.entry;
  const sourceUrl=path=>`https://raw.githubusercontent.com/libretro-thumbnails/${repo}/${index.revision}/${path.split('/').map(encodeURIComponent).join('/')}`;
  const resolved=await resolveCoverImage(entry,index.entries,e=>request(sourceUrl(e.path),{binary:true}));if(!resolved)continue;
  const alias=resolved.chain.length>1;
  found++;yield {candidate:c,bytes:resolved.bytes,url:sourceUrl(resolved.entry.path),aliasChain:alias?resolved.chain.map(sourceUrl):undefined,matchEvidence:match.evidence+(alias?'-provider-alias':''),referenceOnly:match.referenceOnly||alias,nameSource:match.nameSource,matchedTitle:match.matchedTitle};
 }}
}
