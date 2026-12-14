import {readFile,writeFile,rename} from 'node:fs/promises';
import {platformKey} from './enrichment.mjs';
export function gameTdbCandidate(c){
 const platform=platformKey(c.platformCandidate);if(!['gc','wii'].includes(platform)||!['rvz','iso','wbfs','gcm','ciso'].includes(c.format?.toLowerCase()))return null;
 if(/\b(?:hack|mod|modded|randomizer|patched|ctgp|regravitified|newer)\b|frozen edition|project m|super clash/i.test(c.filename))return null;
 const tags=[...c.filename.matchAll(/\[([^\]]*)\]/g)];if(tags.length!==1)return null;const id=tags[0][1];
 if(!(platform==='gc'?/^G[A-Z0-9]{5}$/:/^[RS][A-Z0-9]{5}$/).test(id))return null;
 const language=({P:'ES',S:'ES',E:'US',J:'JA',D:'DE',F:'FR',I:'IT',K:'KO'})[id[3]]??'EN';
 return {id,platform,languages:[...new Set([language,'EN'])]};
}
export async function* missingGameTdbCovers(candidates,existing,request,{limit=12,checksPath='.local/catalog-media/gametdb-checks.json',onCheck=()=>{}}={}){
 if(limit<=0)return;
 let state={version:1,checks:{}};try{state=JSON.parse(await readFile(checksPath,'utf8'));if(state.version!==1||!state.checks||typeof state.checks!=='object'||Array.isArray(state.checks))throw Error('Invalid GameTDB checks');}catch(e){if(e.code!=='ENOENT')throw e;}
 const save=async()=>{await writeFile(checksPath+'.next',JSON.stringify(state),{mode:0o600});await rename(checksPath+'.next',checksPath);};
 let found=0,requests=0;
 for(const c of candidates){if(existing.has(c.legacyId))continue;const identity=gameTdbCandidate(c);if(!identity)continue;
  for(const language of identity.languages){
   const key=identity.id+':'+language;if(state.checks[key]?.retryAt>Date.now())continue;if(requests>=48)return;requests++;
   const url=`https://art.gametdb.com/wii/cover/${language}/${identity.id}.png`;let bytes;
   try{bytes=await request(url,{binary:true});}catch(e){if(![404,410].includes(e.httpStatus))throw e;state.checks[key]={status:'not-found',retryAt:Date.now()+30*86400000};await save();onCheck();continue;}
   if(!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))){state.checks[key]={status:'not-png',retryAt:Date.now()+86400000};await save();onCheck();continue;}
   onCheck();found++;yield {candidate:c,bytes,url,provider:'GameTDB',matchEvidence:'filename-game-id-'+identity.id,referenceOnly:true,attribution:'Portada: sus respectivos titulares. Fuente: GameTDB. Referencia por identificador del nombre; ROM, region e idioma no verificados. Copia optimizada.'};
   break;
  }
  if(found>=limit)return;
 }
}
