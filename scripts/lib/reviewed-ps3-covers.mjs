const references=new Map([
 ['God of War - Ascension (USA) (En,Fr,Es,Pt).iso',['BCUS98232','US']],
 ['God of War Collection (Europe) (En,Fr,De,Es,It,Ru).iso',['BCES00791','ES']],
 ['God of War Collection - Volume II (Europe) (En,Fr,De,Es,It,Pl,Ru).iso',['BCES01278','EN']],
]);
export function ps3Reference(c){
 if(c.platformCandidate!=='PlayStation 3'||c.format!=='iso')return null;const pair=references.get(c.filename);if(!pair)return null;
 return {id:pair[0],url:'https://art.gametdb.com/ps3/cover/'+pair[1]+'/'+pair[0]+'.jpg',page:'https://www.gametdb.com/PS3/'+pair[0]};
}
export async function* reviewedPs3Covers(candidates,existing,request,{limit=3}={}){
 let found=0;for(const c of candidates){if(found>=limit)return;if(existing.has(c.legacyId))continue;const reference=ps3Reference(c);if(!reference)continue;
 let bytes;try{bytes=await request(reference.url,{binary:true});}catch(e){if([404,410].includes(e.httpStatus))continue;throw e;}
 if(bytes.length<4||bytes[0]!==255||bytes[1]!==216)throw Error('image_rejected');
 found++;yield {candidate:c,bytes,url:reference.url,provider:'GameTDB',matchEvidence:'reviewed-ps3-title-and-reference-cover-'+reference.id,referenceOnly:true,attribution:'Portada: sus titulares. Fuente: GameTDB '+reference.id+'. Referencia del titulo; serial, region e idioma de la ROM no verificados.'};
 }
}
