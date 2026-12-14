import {readFile,writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:18861',key=(await readFile(new URL('../.local/api-admin-key',import.meta.url),'utf8')).trim(),headers={Authorization:'Bearer '+key,'Content-Type':'application/json'};
const r=await fetch(base+'/api/v1/admin/platforms?limit=60',{headers});if(!r.ok)throw Error('Platform audit unavailable');const {items}=await r.json();
const report=[];
for(const body of [{slug:'ps-vita',name:'PS Vita',manufacturer:'Sony',extensions:['vpk','zip'],enabled:true},{slug:'virtual-boy',name:'Virtual Boy',manufacturer:'Nintendo',extensions:['vb','zip'],enabled:true}]){
 if(items.some(p=>p.slug===body.slug||p.name.toLowerCase()===body.name.toLowerCase()))continue;
 const result=await fetch(base+'/api/v1/admin/platforms',{method:'POST',headers,body:JSON.stringify(body)});if(result.status!==201)throw Error('Platform create failed');const p=await result.json();report.push({id:p.id,name:p.name,gamesAdded:0});
}
await writeFile('.local/console-platform-additions.json',JSON.stringify(report,null,2));console.log(JSON.stringify({added:report,romsModified:0}));
