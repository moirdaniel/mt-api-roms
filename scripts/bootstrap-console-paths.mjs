import {execFileSync} from 'node:child_process';
import {writeFile,readFile} from 'node:fs/promises';
const sql="BEGIN READ ONLY; SELECT json_build_object('id',l->>'id','name',l->>'name','sources',l->'sources') FROM (SELECT jsonb_array_elements(payload->'libraries') AS l FROM nas_state WHERE id=1) x WHERE l->>'name' IN ('NES','SNES','Genesis'); COMMIT;";
const result=execFileSync('ssh',['-o','BatchMode=yes','-o','ConnectTimeout=10','dmoir@100.84.14.87','docker exec -i moir-nas-acer-nas-db-1 psql -X -q -U nas_demo -d nas_demo -At -v ON_ERROR_STOP=1'],{input:sql,encoding:'utf8',timeout:30000});
const rows=result.trim().split('\n').filter(Boolean).map(line=>JSON.parse(line));
const consoles=rows.map(r=>({key:r.name.toLowerCase(),enabled:r.name==='NES',libraryId:r.id,roots:r.sources.map(s=>({remote:'cloud',rootFolderId:s.folderId,path:'',recursive:true}))}));
try{const previous=JSON.parse(await readFile('.local/console-sources.json','utf8'));if(previous.version!==1||!Array.isArray(previous.consoles)||previous.consoles.length)throw Error('Configured consoles already exist; refusing to overwrite');}catch(e){if(e.code!=='ENOENT')throw e;}
await writeFile('.local/console-sources.json',JSON.stringify({version:1,consoles},null,2),{mode:0o600});
console.log(JSON.stringify({consoles:consoles.map(c=>({key:c.key,enabled:c.enabled,roots:c.roots.length})),sourceWrites:0}));
