import {readFile} from 'node:fs/promises';import {gameTdbIdentity} from './gametdb-description-match.mjs';
const filenames=new Set([
 'X-Men Origins Wolverine [RWUX52].rvz',
 'Pac-Man Vs [PRJP01].rvz',
 'The Legend of Zelda Ocarina of Time & Master Quest [D43P01].rvz',
 "The Legend of Zelda Collector's Edition [PZLP01].rvz",
 "X-Men 2 Wolverine's Revenge [GWVX52].rvz",
]);
export function reviewedNintendoIdentity(c,index){return filenames.has(c.filename)?gameTdbIdentity(c,index):null;}
export async function* reviewedNintendoCovers(candidates,existing,request,{limit=5,indexPath='.local/provider-indices/gametdb-descriptions.json'}={}){
 if(limit<=0||!candidates.some(c=>filenames.has(c.filename)&&!existing.has(c.legacyId)))return;let index;try{index=JSON.parse(await readFile(indexPath,'utf8'));}catch(e){if(e.code==='ENOENT')return;throw e;}
 let found=0;for(const c of candidates){if(found>=limit)return;if(existing.has(c.legacyId))continue;const match=reviewedNintendoIdentity(c,index);if(!match)continue;
 for(const language of ['ES','EN']){const url=`https://art.gametdb.com/wii/cover/${language}/${match.id}.png`;let bytes;
 try{bytes=await request(url,{binary:true});}catch(e){if([404,410].includes(e.httpStatus))continue;throw e;}
 if(!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('image_rejected');
 found++;yield {candidate:c,bytes,url,provider:'GameTDB',matchEvidence:'reviewed-game-id-title-platform-reference-'+match.id,referenceOnly:true,attribution:'Portada de referencia: sus titulares. Fuente: GameTDB '+match.id+'. Identificacion por metadatos; contenido, region e idioma de la ROM no verificados.'};break;
 }
 }
}
