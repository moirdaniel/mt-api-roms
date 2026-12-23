import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {loadArcadeNames} from './arcade-dat.mjs';
import {createCoverMatcher} from './missing-covers.mjs';
export const flyerSources=[
 {repo:'mame2003-plus-thumbnail-sources',revision:'d5ac27895b4ba136eb95c2da6e792d82a7ece7a5',tree:'f345377afc7e8c3d3c273a3128281ac2ff932ad1'},
 {repo:'mame2010-thumbnail-sources',revision:'b08fe2ec9d4eb45242c0d5c3260bd51c78b1d729',tree:'510fa7dd554d5aa80022cd083e19b915d049f299'},
 {repo:'mame2015-thumbnail-sources',revision:'95edcec02cdaf78df6ffee2b6664454be6a1b9f2',tree:'4d3a4431f7e86c659ef72e61582d0da212527297'},
 {repo:'mame2003-thumbnail-sources',revision:'596e5467e0047ace87fc8fee0289e31fbae9dbf3',tree:'4c638e672681c783e630cc0e32ba1cd00122b726'}
];
export function flyerMatch(c,entries,names){
 if(c.platformCandidate!=='MAME'||c.format?.toLowerCase()!=='zip'||!/^[a-z0-9_+-]{1,64}\.zip$/i.test(c.filename))return null;
 const title=names?.get(c.filename.toLowerCase());if(!title)return null;
 const valid=entries.filter(e=>e.type==='blob'&&e.mode==='100644'&&/^[^/\\]+\.png$/i.test(e.path)&&e.size>0&&e.size<8388608&&/^[a-f0-9]{40}$/.test(e.sha));
 const native=valid.filter(e=>e.path.toLowerCase()===c.filename.replace(/\.zip$/i,'.png').toLowerCase());
 const match=native.length===1?{entry:native[0]}:createCoverMatcher(valid)(title+'.zip','zip','mame');
 return match?{...match,title}:null;
}
export async function* missingMameFlyers(candidates,existing,request,{limit=12,enabledSources={}}={}){
 const pending=candidates.filter(c=>c.platformCandidate==='MAME'&&!existing.has(c.legacyId));if(!pending.length)return;
 const mapping=await loadArcadeNames('.local/provider-indices/mame-names.json','https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/mame/MAME.dat');if(!mapping)return;
 let count=0;const added=new Set();
 for(const {repo,revision,tree} of flyerSources){
 if(enabledSources[repo.includes('2003')?'mame2003':repo.includes('2010')?'mame2010':'mame2015']===false)continue;
 const index=await request(`https://api.github.com/repos/libretro-thumbnails/${repo}/git/trees/${tree}`);
 if(index.sha!==tree||index.truncated||!Array.isArray(index.tree))throw Error('invalid_flyer_index');
 for(const c of pending){if(count>=limit)return;if(added.has(c.legacyId))continue;const match=flyerMatch(c,index.tree,mapping.names);if(!match)continue;
  const e=match.entry,url=`https://raw.githubusercontent.com/libretro-thumbnails/${repo}/${revision}/Named_Boxarts-FLYERS/${encodeURIComponent(e.path)}`,bytes=await request(url,{binary:true});
  const hash=createHash('sha1').update(Buffer.from(`blob ${bytes.length}\0`)).update(bytes).digest('hex');
  if(bytes.length!==e.size||hash!==e.sha)throw Error('flyer_integrity_error');
  if(!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))continue;
  let meta;try{meta=await sharp(bytes,{limitInputPixels:4000000}).metadata();}catch{continue;}if(!meta.width||!meta.height||meta.width*meta.height>4000000)continue;
  count++;added.add(c.legacyId);yield {candidate:c,bytes,url,provider:'Libretro MAME flyers',referenceOnly:true,matchEvidence:'mame-dat-exact-flyer-reference',attribution:'Flyer promocional de referencia; no es una caja comercial. Derechos de sus titulares. Fuente: Libretro '+repo+'.'};
 }
 }
}
