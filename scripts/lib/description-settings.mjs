import {readFile} from 'node:fs/promises';
export function platformDescriptionSettings(data,name){
 const s=data?.platforms?.[name];if(!s)return {enabled:true,maxPerBatch:20,intervalSeconds:7,providers:{wikidata:true,wikipedia:true,gametdb:true}};
 if(typeof s.enabled!=='boolean'||!Number.isInteger(s.maxPerBatch)||s.maxPerBatch<1||s.maxPerBatch>20||!Number.isInteger(s.intervalSeconds)||s.intervalSeconds<7||s.intervalSeconds>60||!s.providers||Object.values(s.providers).some(v=>typeof v!=='boolean')||s.providers.wikipedia&&!s.providers.wikidata)throw Error('invalid_description_settings');
 return s;
}
export async function loadDescriptionSettings(){try{const d=JSON.parse(await readFile('.local/provider-settings/descriptions-settings.json','utf8'));if(d.version!==1||!d.platforms)throw Error('invalid_description_settings');return d;}catch(e){if(e.code==='ENOENT')return {version:1,revision:0,platforms:{}};throw e;}}
