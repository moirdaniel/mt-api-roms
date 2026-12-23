import {readFile} from 'node:fs/promises';
export function platformProviderSettings(data,name){
 const s=data?.platforms?.[name];if(!s)return {enabled:true,maxPerBatch:12,intervalSeconds:7,providers:{}};
 if(typeof s.enabled!=='boolean'||!Number.isInteger(s.maxPerBatch)||s.maxPerBatch<1||s.maxPerBatch>12||!Number.isInteger(s.intervalSeconds)||s.intervalSeconds<7||s.intervalSeconds>60||!s.providers||Object.values(s.providers).some(v=>typeof v!=='boolean'))throw Error('invalid_provider_settings');
 return s;
}
export async function loadProviderSettings(){try{const d=JSON.parse(await readFile('.local/provider-settings/settings.json','utf8'));if(d.version!==1||!d.platforms)throw Error('invalid_provider_settings');return d;}catch(e){if(e.code==='ENOENT')return {version:1,platforms:{}};throw e;}}
