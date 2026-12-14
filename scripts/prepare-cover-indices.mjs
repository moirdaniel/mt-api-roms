import {readFile,writeFile,mkdir,rename,access} from 'node:fs/promises';
import {createRequester} from './lib/provider-request.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer-only preparation');
for(const path of ['.local/catalog-enrichment.lock','.local/catalog-enrichment-controller.lock']){try{await access(path);throw Error('Wait for the active metadata worker before index preparation');}catch(e){if(e.code!=='ENOENT')throw e;}}
const root='.local/provider-indices';await mkdir(root,{recursive:true,mode:0o700});
const request=createRequester({root:'.local/provider-cache',interval:7000});
for(const repo of ['Nintendo_-_Nintendo_Entertainment_System','Nintendo_-_Super_Nintendo_Entertainment_System','Nintendo_-_GameCube','Nintendo_-_Wii']){
 let index;try{index=JSON.parse(await readFile(root+'/'+repo+'.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(!index)try{index=JSON.parse(await readFile('/home/dmoir/aurora-artwork-worker/output/real-catalog/provider/'+repo+'.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(!index){
  const base='https://api.github.com/repos/libretro-thumbnails/'+repo+'/git/trees/';
  const parent=await request(base+'master'),box=parent.tree?.find(e=>e.path==='Named_Boxarts'&&e.type==='tree');
  if(parent.truncated||!/^[a-f0-9]{40}$/.test(parent.sha)||!/^[a-f0-9]{40}$/.test(box?.sha))throw Error('Invalid boxart tree');
  const subtree=await request(base+box.sha+'?recursive=1');if(subtree.truncated||!Array.isArray(subtree.tree)||subtree.tree.length>30000)throw Error('Incomplete boxart subtree');
  index={sha:parent.sha,truncated:false,tree:subtree.tree.map(e=>({...e,path:'Named_Boxarts/'+e.path}))};
 }
 if(index.truncated||!/^[a-f0-9]{40}$/.test(index.sha)||!Array.isArray(index.tree))throw Error('Invalid index');
 await writeFile(root+'/'+repo+'.json.next',JSON.stringify(index),{mode:0o600});await rename(root+'/'+repo+'.json.next',root+'/'+repo+'.json');
 console.log(JSON.stringify({repo,entries:index.tree.length,complete:true}));
}
