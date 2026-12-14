import {mkdir,writeFile,rename} from 'node:fs/promises';
import {createRequester} from './lib/provider-request.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Run on Acer only');
const repo='Sega_-_Naomi',request=createRequester({root:'.local/provider-cache',interval:7000}),base='https://api.github.com/repos/libretro-thumbnails/'+repo+'/git/trees/';
const root=await request(base+'main');if(root.truncated||!/^[a-f0-9]{40}$/.test(root.sha)||!Array.isArray(root.tree))throw Error('Invalid root index');
const directory=root.tree.find(x=>x.path==='Named_Boxarts'&&x.type==='tree');if(!directory||!/^[a-f0-9]{40}$/.test(directory.sha))throw Error('Missing cover directory');
const covers=await request(base+directory.sha);if(covers.truncated||covers.sha!==directory.sha||!Array.isArray(covers.tree)||covers.tree.length>100000)throw Error('Incomplete cover index');
const index={sha:root.sha,truncated:false,tree:covers.tree.map(x=>({...x,path:'Named_Boxarts/'+x.path}))};const count=index.tree.filter(x=>x.type==='blob'&&x.mode==='100644'&&/^Named_Boxarts\/[^/]+\.png$/i.test(x.path)).length;if(!count)throw Error('Empty cover index');
await mkdir('.local/provider-indices',{recursive:true});const path='.local/provider-indices/'+repo+'.json';await writeFile(path+'.next',JSON.stringify(index),{mode:0o600});await rename(path+'.next',path);console.log(JSON.stringify({repo,revision:index.sha,boxarts:count}));
