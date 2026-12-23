import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {reviewedRepositories} from './reviewed-metadata.mjs';
export function retryAt(value,now=Date.now()){
 const parsed=/^\d+$/.test(value??'')?now+Number(value)*1000:Date.parse(value??'');
 return Math.max(now+60000,Number.isFinite(parsed)?parsed:now+300000);
}
export class ProviderPause extends Error{constructor(nextAttemptAt){super('provider_rate_limit');this.nextAttemptAt=nextAttemptAt;}}
export function createRequester({root,interval=7000,fetcher=fetch,now=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms))}){
 let last=0;
 async function atomic(file,data){await writeFile(file+'.next',JSON.stringify(data),{mode:0o600});await rename(file+'.next',file);}
 return async function request(url,{binary=false}={}){
  const u=new URL(url),family=u.hostname==='art.gametdb.com'?'gametdb':u.hostname==='api.github.com'?'github-api':u.hostname.endsWith('wikipedia.org')||u.hostname==='www.wikidata.org'?'wikimedia':'github';
  const allowedTree=/^\/repos\/libretro-thumbnails\/(?:Nintendo_-_(?:Nintendo_Entertainment_System|Super_Nintendo_Entertainment_System|GameCube|Wii)|Commodore_-_64|Sega_-_Naomi)\/git\/trees\/(?:master|main|[a-f0-9]{40})$/;
  const rawAllowed=u.pathname.startsWith('/libretro-thumbnails/')||(['/libretro/libretro-database/master/metadat/fbneo-split/FBNeo%20-%20Arcade%20Games.dat','/libretro/libretro-database/master/metadat/mame/MAME.dat'].includes(u.pathname)&&!u.search&&!u.hash);
  const reviewedTree=u.pathname.match(/^\/repos\/libretro-thumbnails\/([^/]+)\/git\/trees\/(?:master|main|[a-f0-9]{40})$/);
  const coreRepositories=new Set(['Sony_-_PlayStation','Sony_-_PlayStation_2','Sony_-_PlayStation_3','Sony_-_PlayStation_Portable','Nintendo_-_Nintendo_64','Nintendo_-_Game_Boy','Nintendo_-_Game_Boy_Color','Nintendo_-_Game_Boy_Advance','Nintendo_-_Wii_U','Nintendo_-_Nintendo_DS','Nintendo_-_Nintendo_3DS','Sega_-_Mega_Drive_-_Genesis','Sega_-_Master_System_-_Mark_III','Sega_-_Dreamcast','Microsoft_-_Xbox','Microsoft_-_Xbox_360','Atari_-_2600','Atari_-_5200','Atari_-_7800','Atari_-_Jaguar','Atari_-_Lynx','Commodore_-_Amiga','Amstrad_-_CPC','Nintendo_-_Family_Computer_Disk_System','SNK_-_Neo_Geo','SNK_-_Neo_Geo_CD','Nintendo_-_Pokemon_Mini','Handheld_Electronic_Game','FBNeo_-_Arcade_Games','Atomiswave','The_3DO_Company_-_3DO']);
  const allowedReviewedTree=!!reviewedTree&&(['mame2003-plus-thumbnail-sources','mame2003-thumbnail-sources','mame2010-thumbnail-sources','mame2015-thumbnail-sources'].includes(reviewedTree[1])||reviewedRepositories.has(reviewedTree[1])||coreRepositories.has(reviewedTree[1]));
  // A daily cache identity may refresh trusted roots, never arbitrary endpoints.
  if(u.hostname==='api.github.com'&&u.searchParams.has('refresh')){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(u.searchParams.get('refresh'))||!reviewedTree)throw Error('provider_url_rejected');
   u.searchParams.delete('refresh');
  }
  const gameTdbCover=/^\/wii\/cover\/(?:ES|US|EN|JA|DE|FR|IT|KO)\/[GDRSP][A-Z0-9]{5}\.png$/.test(u.pathname)||/^\/ps3\/cover\/(?:US|ES|EN)\/BC(?:US|ES)[0-9]{5}\.jpg$/.test(u.pathname);
  if(u.protocol!=='https:'||u.port||!['en.wikipedia.org','es.wikipedia.org','www.wikidata.org','raw.githubusercontent.com','api.github.com','art.gametdb.com'].includes(u.hostname)||u.username||u.password||(u.hostname==='art.gametdb.com'&&(!gameTdbCover||u.search))||(u.hostname==='raw.githubusercontent.com'&&!rawAllowed)||(u.hostname==='api.github.com'&&(!(allowedTree.test(u.pathname)||allowedReviewedTree)||![...u.searchParams].every(([k,v])=>k==='recursive'&&v==='1'))))throw Error('provider_url_rejected');
  // maxlag changes admission under load, not the successful query result/cache identity.
  const networkUrl=new URL(url);if(networkUrl.hostname==='www.wikidata.org'&&networkUrl.pathname==='/w/api.php')networkUrl.searchParams.set('maxlag','5');
  await mkdir(root,{recursive:true,mode:0o700});
  const digest=createHash('sha256').update(url).digest('hex'),file=root+'/'+digest+'.json',cooldown=root+'/'+family+'-cooldown.json';
  if(!binary)try{const cached=JSON.parse(await readFile(file,'utf8'));if(now()-cached.at<30*86400000)return cached.data;}catch{}
  try{const c=JSON.parse(await readFile(cooldown,'utf8'));if(c.nextAttemptAt>now())throw new ProviderPause(c.nextAttemptAt);}catch(e){if(e instanceof ProviderPause)throw e;}
  const paceFile=root+'/'+family+'-last-request.json';
  try{last=Math.max(last,JSON.parse(await readFile(paceFile,'utf8')).at??0);}catch{}
  await sleep(Math.max(0,last+interval-now()));last=now();await atomic(paceFile,{at:last});
  const transportError=(cause,stage)=>Object.assign(new Error('provider_unavailable',{cause}),{stage,apiCode:cause.apiCode,provider:u.hostname,requestDigest:digest});
  const recover=async(cause,stage,attempt)=>{if(attempt===1)throw transportError(cause,stage);await sleep(Math.max(30000,interval));last=now();await atomic(paceFile,{at:last});};
  let bytes,data;
  for(let attempt=0;attempt<2;attempt++){
   let r;
   try{r=await fetcher(networkUrl.href,{signal:AbortSignal.timeout(45000),redirect:'error',headers:{'User-Agent':'apiRomsMetadata/1.1 (https://acg.moir.cl; private catalog; exact matching)'}});}
   catch(cause){await recover(cause,'connect',attempt);continue;}
   if([403,429,503].includes(r.status)){
    const nextAttemptAt=r.status===403?Math.max(now()+3600000,retryAt(r.headers.get('retry-after'),now())):retryAt(r.headers.get('retry-after'),now());
    await r.body?.cancel().catch(()=>{});await atomic(cooldown,{nextAttemptAt,status:r.status});throw new ProviderPause(nextAttemptAt);
   }
   if(!r.ok){await r.body?.cancel().catch(()=>{});throw Object.assign(Error('provider_unavailable'),{httpStatus:r.status});}
   const chunks=[];let size=0;
   try{for await(const b of r.body){size+=b.length;if(size>8*1024*1024)throw Error('provider_response_limit');chunks.push(b);}}
   catch(cause){if(cause.message==='provider_response_limit')throw cause;await recover(cause,'body',attempt);continue;}
   bytes=Buffer.concat(chunks);if(binary)break;
   try{data=JSON.parse(bytes.toString());}catch(cause){await recover(cause,'json',attempt);continue;}
   if(!data||typeof data!=='object'||Array.isArray(data)){await recover(Error('Invalid provider response'),'json',attempt);continue;}
   if(data.error){
    const apiCode=typeof data.error.code==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(data.error.code)?data.error.code:'invalid_response';
    if(['ratelimited','maxlag','readonly'].includes(apiCode)){const nextAttemptAt=retryAt(r.headers.get('retry-after'),now());await atomic(cooldown,{nextAttemptAt,status:r.status,apiCode});throw Object.assign(new ProviderPause(nextAttemptAt),{apiCode});}
    const error=Object.assign(Error('provider_unavailable'),{stage:'api',apiCode,provider:u.hostname,requestDigest:digest});
    if(apiCode.startsWith('internal_api_error_')||['internalerror','timeout'].includes(apiCode)){await recover(error,'api',attempt);continue;}
    throw error;
   }
   break;
  }
  if(binary)return bytes;
  await atomic(file,{at:now(),data});return data;
 };
}
