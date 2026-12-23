import {readFile,writeFile,rename} from 'node:fs/promises';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='.local',read=async p=>JSON.parse(await readFile(root+'/'+p,'utf8'));
const plan=await read('nas-import-plan.json'),base=await read('catalog-media/manifest.json'),extra=await read('catalog-media/supplemental-manifest.json'),index=await read('provider-indices/Sharp_-_X68000.json');
if(index.truncated||!/^[a-f0-9]{40}$/.test(index.sha))throw Error('invalid_x68000_index');
const covered=new Set([...base.items,...extra.items].map(x=>x.alias));
const entries=index.tree.filter(e=>e.type==='blob'&&e.mode==='100644'&&/^Named_Boxarts\/[^/]+\.png$/.test(e.path)&&e.size>0&&e.size<8388608);
const items=plan.candidates.filter(c=>c.platformCandidate==='Sharp X68000'&&!covered.has(c.legacyId)).map(c=>{
 const title=c.filename.replace(/\.zip$/i,'');
 const candidates=entries.filter(e=>e.path.startsWith('Named_Boxarts/'+title+' (')).map(e=>({path:e.path,sha:e.sha}));
 return {id:c.legacyId,filename:c.filename,reason:candidates.length?'Exact title; publisher, edition and artwork require review':'No exact title candidate; do not infer sequel, compilation or alias',candidates,approved:false};
});
const path=root+'/reviews/x68000-candidates.json';await writeFile(path+'.next',JSON.stringify({updatedAt:new Date().toISOString(),revision:index.sha,reviewOnly:true,romWrites:0,pending:items.length,withCandidates:items.filter(x=>x.candidates.length).length,items}),{mode:0o600});await rename(path+'.next',path);
console.log(JSON.stringify({x68000Pending:items.length,withCandidates:items.filter(x=>x.candidates.length).length,romWrites:0}));
