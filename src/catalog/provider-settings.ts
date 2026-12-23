import {readFile,writeFile,rename,open,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
export const providerIds=['libretro','gametdb','mame2003','mame2010','mame2015'] as const;
export interface ProviderSettings {enabled:boolean;maxPerBatch:number;intervalSeconds:number;providers:Record<string,boolean>}
export const defaultProviderSettings=():ProviderSettings=>({enabled:true,maxPerBatch:12,intervalSeconds:7,providers:Object.fromEntries(providerIds.map(k=>[k,true]))});
export const descriptionProviderIds=['wikidata','wikipedia','gametdb'] as const;
export const defaultDescriptionSettings=():ProviderSettings=>({enabled:true,maxPerBatch:20,intervalSeconds:7,providers:{wikidata:true,wikipedia:true,gametdb:true}});
export async function readProviderSettings(root:string,kind:'covers'|'descriptions'='covers'){
 try{const data=JSON.parse(await readFile(resolve(root,kind==='covers'?'settings.json':'descriptions-settings.json'),'utf8'));if(data.version!==1||!Number.isSafeInteger(data.revision)||!data.platforms)throw Error('Invalid provider settings');return data as {version:number;revision:number;platforms:Record<string,ProviderSettings>};}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return {version:1,revision:0,platforms:{} as Record<string,ProviderSettings>};throw e;}
}
export async function saveProviderSettings(root:string,name:string,settings:ProviderSettings,revision:number,kind:'covers'|'descriptions'='covers'){
 const path=resolve(root,kind==='covers'?'settings.json':'descriptions-settings.json'),lockPath=path+'.lock';let lock;
 try{lock=await open(lockPath,'wx',0o600);}catch(e){if((e as NodeJS.ErrnoException).code==='EEXIST')return null;throw e;}
 try{const data=await readProviderSettings(root,kind);if(data.revision!==revision)return null;data.platforms[name]=settings;data.revision++;await writeFile(path+'.next',JSON.stringify(data),{mode:0o600});await rename(path+'.next',path);return data.revision;}finally{await lock.close();await unlink(lockPath);}
}
