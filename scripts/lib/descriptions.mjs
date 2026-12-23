import {titleKey,uniqueEntity} from './enrichment.mjs';
import {descriptionFocus} from './description-title.mjs';
import {reviewedDescriptionNames} from './reviewed-metadata.mjs';
const names={nes:'Nintendo Entertainment System',snes:'Super Nintendo Entertainment System',n64:'Nintendo 64',gb:'Game Boy',gbc:'Game Boy Color',gba:'Game Boy Advance',gc:'Nintendo GameCube',wii:'Wii',wiiu:'Wii U',nds:'Nintendo DS','3ds':'Nintendo 3DS',ps1:'PlayStation',ps2:'PlayStation 2',ps3:'PlayStation 3',psp:'PlayStation Portable',megadrive:'Sega Genesis',mastersystem:'Master System',dreamcast:'Dreamcast',xbox:'Xbox',xbox360:'Xbox 360',switch:'Nintendo Switch',vita:'PlayStation Vita',vb:'Virtual Boy',jaguar:'Atari Jaguar',a2600:'Atari 2600',a5200:'Atari 5200',a7800:'Atari 7800',lynx:'Atari Lynx'};
Object.assign(names,reviewedDescriptionNames);
export const descriptionPlatformNames=names;
const canonical={nes:{id:'Q172742',names:['Nintendo Entertainment System']},snes:{id:'Q183259',names:['Super Nintendo Entertainment System']},gc:{id:'Q182172',names:['Nintendo GameCube','GameCube']},wii:{id:'Q8079',names:['Wii','Nintendo Wii']},megadrive:{id:'Q10676',names:['Sega Genesis/Mega Drive','Sega Genesis','Mega Drive']},mastersystem:{id:'Q209868',names:['Sega Master System','Master System']},ps2:{id:'Q10680',names:['PlayStation 2']}};
const wiki=params=>'https://www.wikidata.org/w/api.php?'+new URLSearchParams({format:'json',...params});
export function createDescriber(request,{wikipedia=true,wikidata=true}={}){
 const platforms=new Map(),cache=new Map();
 return async function describe(title,key){
  if(!wikidata)return null;
  const cacheKey=key+':'+titleKey(title);if(cache.has(cacheKey))return cache.get(cacheKey);if(!names[key])return null;
  if(!platforms.has(key)){
   const expected=canonical[key];
   if(expected){const data=await request(wiki({action:'wbgetentities',ids:expected.id,props:'labels',languages:'mul|es|en'})),entity=data.entities?.[expected.id];platforms.set(key,Object.values(entity?.labels??{}).some(l=>typeof l.value==='string'&&expected.names.some(n=>titleKey(l.value)===titleKey(n)))?expected.id:null);}
   else{const data=await request(wiki({action:'wbsearchentities',search:names[key],language:'en',limit:'5'}));const matches=(data.search??[]).filter(r=>titleKey(r.label??'')===titleKey(names[key])||titleKey(r.match?.text??'')===titleKey(names[key]));platforms.set(key,matches.length===1?matches[0].id:null);}
  }
  const platformId=platforms.get(key);if(!platformId)return null;
  const ids=new Set();for(const language of descriptionFocus.has(key)?['en','es']:['en']){const data=await request(wiki({action:'wbsearchentities',search:title,language,limit:'5'}));for(const r of data.search??[])if(/^Q\d+$/.test(r.id))ids.add(r.id);}
  if(!ids.size){cache.set(cacheKey,null);return null;}
  const data=await request(wiki({action:'wbgetentities',ids:[...ids].join('|'),props:'labels|aliases|claims|descriptions|sitelinks',languages:'mul|es|en',sitefilter:'eswiki|enwiki'}));
  const entity=uniqueEntity(Object.values(data.entities??{}),title,platformId);if(!entity){cache.set(cacheKey,null);return null;}
  let description=entity.descriptions?.es?.value??entity.descriptions?.en?.value,language=entity.descriptions?.es?'es':'en',sourceUrl='https://www.wikidata.org/wiki/'+entity.id,provider='Wikidata',license='CC0-1.0',revision=null;
  const link=entity.sitelinks?.eswiki??entity.sitelinks?.enwiki;
  if(link&&wikipedia){const lang=entity.sitelinks.eswiki?'es':'en';let summary;
   try{summary=await request(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(link.title)}`);}catch(e){if(e.message!=='provider_unavailable'||![404,410].includes(e.httpStatus))throw e;}
   if(summary?.wikibase_item===entity.id&&summary.type==='standard'&&typeof summary.extract==='string'&&summary.extract.length<8000){description=summary.extract;language=lang;sourceUrl=`https://${lang}.wikipedia.org/wiki/${encodeURIComponent(link.title)}`;provider='Wikipedia';license='CC-BY-SA-4.0';revision=summary.revision??null;}
  }
  const value=typeof description==='string'&&description.length>0&&description.length<8000?{description,language,sourceUrl,provider,license,revision,entityId:entity.id,platformId,matchEvidence:descriptionFocus.has(key)?'exact-base-title-and-platform':'exact-title-and-platform',retrievedAt:new Date().toISOString()}:null;
  cache.set(cacheKey,value);return value;
 };
}
