import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import {reviewedRepositories} from './lib/reviewed-metadata.mjs';
import {createRequester} from './lib/provider-request.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const request=createRequester({root:'.local/provider-cache',interval:7000}),rows=[];
await mkdir('.local/provider-indices',{recursive:true,mode:0o700});
for(const repo of reviewedRepositories){
 const path='.local/provider-indices/'+repo+'.json';
 try{const old=JSON.parse(await readFile(path,'utf8'));if(!old.truncated&&/^[a-f0-9]{40}$/.test(old.sha)&&old.tree?.length){rows.push({repo,entries:old.tree.length,cached:true});continue;}}catch(e){if(e.code!=='ENOENT')throw e;}
 try{
  const base='https://api.github.com/repos/libretro-thumbnails/'+repo+'/git/trees/';
  const parent=await request(base+'master'),box=parent.tree?.find(e=>e.path==='Named_Boxarts'&&e.type==='tree');
  if(parent.truncated||!/^[a-f0-9]{40}$/.test(parent.sha))throw Error('Incomplete parent');
  if(!box){rows.push({repo,status:'no-boxart-directory'});continue;}
  const subtree=await request(base+box.sha+'?recursive=1');
  if(subtree.truncated||subtree.sha!==box.sha||!Array.isArray(subtree.tree)||subtree.tree.length>30000)throw Error('Incomplete boxart tree');
  const index={sha:parent.sha,truncated:false,tree:subtree.tree.map(e=>({...e,path:'Named_Boxarts/'+e.path}))};
  await writeFile(path+'.next',JSON.stringify(index),{mode:0o600});await rename(path+'.next',path);
  const row={repo,entries:index.tree.length,cached:false};rows.push(row);console.log(JSON.stringify(row));
 }catch(e){
  if([404,410].includes(e.httpStatus)){rows.push({repo,status:'not-found'});continue;}
  await writeFile('.local/reviews/new-consoles-2026-12-09/index-progress.json',JSON.stringify({at:new Date().toISOString(),phase:'paused',problem:e.message,nextAttemptAt:e.nextAttemptAt??null,rows}),{mode:0o600});throw e;
 }
 await writeFile('.local/reviews/new-consoles-2026-12-09/index-progress.json',JSON.stringify({at:new Date().toISOString(),phase:'preparing',rows}),{mode:0o600});
}
await writeFile('.local/reviews/new-consoles-2026-12-09/index-progress.json',JSON.stringify({at:new Date().toISOString(),phase:'complete',rows}),{mode:0o600});
console.log(JSON.stringify({indicesPrepared:rows.length}));
