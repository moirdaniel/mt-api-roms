import {readFile,writeFile,rename,mkdir,access} from 'node:fs/promises';
import {createRequester} from './lib/provider-request.mjs';
import {coverRepository} from './lib/missing-covers.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
for(const p of ['.local/catalog-enrichment.lock','.local/catalog-enrichment-controller.lock']){
 try{await access(p);throw Error('Worker active');}catch(e){if(e.code!=='ENOENT')throw e;}
}
const plan=JSON.parse(await readFile('.local/nas-import-plan.json','utf8'));
const repos=[...new Set(['Sony_-_PlayStation',...plan.candidates.map(c=>coverRepository(c.platformCandidate)).filter(Boolean)])];
const root='.local/provider-indices';await mkdir(root,{recursive:true,mode:0o700});
const request=createRequester({root:'.local/provider-cache',interval:7000});
for(const repo of repos){
 try{
  const base='https://api.github.com/repos/libretro-thumbnails/'+repo+'/git/trees/';
  const parent=await request(base+'master?refresh='+new Date().toISOString().slice(0,10));
  const box=parent.tree?.find(e=>e.path==='Named_Boxarts'&&e.type==='tree');
  if(parent.truncated||!/^[a-f0-9]{40}$/.test(parent.sha)||!/^[a-f0-9]{40}$/.test(box?.sha))throw Error('Invalid root index');
  const tree=await request(base+box.sha+'?recursive=1');
  if(tree.truncated||!Array.isArray(tree.tree)||tree.tree.length>30000)throw Error('Incomplete index');
  const index={sha:parent.sha,truncated:false,tree:tree.tree.map(e=>({...e,path:'Named_Boxarts/'+e.path}))};
  const path=root+'/'+repo+'.json';
  await writeFile(path+'.refresh',JSON.stringify(index),{mode:0o600});await rename(path+'.refresh',path);
  console.log(JSON.stringify({repo,entries:index.tree.length,phase:'refreshed'}));
 }catch(e){
  console.log(JSON.stringify({repo,phase:'preserved-existing',problem:e.message,nextAttemptAt:e.nextAttemptAt??null}));
  if(/rate_limit|unavailable/.test(e.message))break;
 }
}
