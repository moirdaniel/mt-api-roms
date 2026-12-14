export function externalQuery(title:string,platform:string){
 if(!title.trim()||title.length>100||platform.length>256)throw Error('Invalid search');
 return 'https://www.wikidata.org/w/api.php?'+new URLSearchParams({action:'wbsearchentities',search:title.trim(),language:'es',uselang:'es',type:'item',limit:'8',format:'json'});
}
export async function externalMatches(title:string,platform:string){
 const path='../../scripts/lib/provider-request.mjs';
 const {createRequester}=await import(path);
 const request=createRequester({root:process.env.METADATA_PROVIDER_CACHE??'/tmp/apiroms-manual-provider-cache',interval:7000});
 let data;try{data=await request(externalQuery(title,platform));}catch{data={search:[]};}
 const covers=await coverMatches(title,platform);
 if(!data.search?.length&&covers.items.length)return covers;
 return {platform,platformVerified:false,items:(data.search??[]).filter((r:{id?:string;label?:string})=>/^Q\d+$/.test(r.id??'')&&typeof r.label==='string').map((r:{id:string;label:string;description?:string})=>({id:r.id,title:r.label.slice(0,256),description:(r.description??'').slice(0,8000),sourceUrl:'https://www.wikidata.org/wiki/'+r.id,provider:'Wikidata',platformVerified:false}))};
}
import {readFile,mkdir,writeFile,readdir,statfs} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const approved=new Map<string,string>();
export async function coverMatches(title:string,platform:string){
 externalQuery(title,platform);
 const modulePath='../../scripts/lib/missing-covers.mjs';const {coverRepository}=await import(modulePath);
 const repo=coverRepository(platform);if(!repo)return {platform,platformVerified:true,items:[]};
 let index;try{index=JSON.parse(await readFile('/provider-indices/'+repo+'.json','utf8'));}catch{return {platform,platformVerified:true,items:[]};}
 if(index.truncated||!/^[a-f0-9]{40}$/.test(index.sha))throw Error('Invalid index');
 const normalize=(v:string)=>v.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const tokens=normalize(title).split(' ').filter(Boolean);
 const items=index.tree.filter((e:{path:string;type:string;mode:string;size:number})=>e.type==='blob'&&e.mode==='100644'&&/^Named_Boxarts\/[^/]+\.png$/i.test(e.path)&&e.size<8388608&&tokens.every(t=>normalize(e.path.slice(14)).includes(t))).slice(0,12).map((e:{path:string})=>{
  const url='https://raw.githubusercontent.com/libretro-thumbnails/'+repo+'/'+index.sha+'/'+e.path.split('/').map(encodeURIComponent).join('/');const token=createHash('sha256').update(url).digest('hex');approved.set(token,url);
  return {id:token,title:e.path.split('/').at(-1)!.replace(/\.png$/i,''),description:'',provider:'Libretro thumbnails',platformVerified:true,sourceUrl:url,coverToken:token,coverUrl:'/api/v1/catalog/manual-covers/'+token};
 });if(approved.size>2000)approved.clear();return {platform,platformVerified:true,items};
}
export async function manualCover(token:string){
 if(!/^[a-f0-9]{64}$/.test(token))throw Error('Invalid token');const root=process.env.MANUAL_COVERS_ROOT??'/tmp/apiroms-manual-covers';
 try{return await readFile(root+'/'+token+'.png');}catch{}
 const url=approved.get(token);if(!url)throw Error('Search again');
 try{const manifest=JSON.parse(await readFile((process.env.CATALOG_MEDIA_ROOT??'/catalog-media')+'/manifest.json','utf8'));const existing=manifest.items.find((i:{sourceUrl?:string})=>i.sourceUrl===url);if(existing&&/^[a-f0-9]{64}$/.test(existing.alias)){const cached=await readFile((process.env.CATALOG_MEDIA_ROOT??'/catalog-media')+'/'+existing.alias+'.png');await mkdir(root,{recursive:true});await writeFile(root+'/'+token+'.png',cached,{flag:'wx',mode:0o600}).catch((e:NodeJS.ErrnoException)=>{if(e.code!=='EEXIST')throw e;});return cached;}}catch{}
 const modulePath='../../scripts/lib/provider-request.mjs';const {createRequester}=await import(modulePath);
 const bytes=await createRequester({root:process.env.METADATA_PROVIDER_CACHE??'/tmp/apiroms-manual-provider-cache',interval:7000})(url,{binary:true});
 if(bytes.length>8388608||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Invalid PNG');
 await mkdir(root,{recursive:true});const disk=await statfs(root);if((await readdir(root)).length>=128||disk.bavail*disk.bsize-bytes.length<2147483648)throw Error('Manual artwork budget');await writeFile(root+'/'+token+'.png',bytes,{flag:'wx',mode:0o600}).catch((e:NodeJS.ErrnoException)=>{if(e.code!=='EEXIST')throw e;});return bytes;
}
