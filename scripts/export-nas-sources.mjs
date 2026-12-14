import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {legacyAlias} from '../dist/domain.js';
import {importId} from '../dist/adapters/nas-import.js';
import {validateSource} from '../dist/downloads/transfer-file.js';
const owner='00000000-0000-4000-8000-000000000001';
const ssh=(command,input)=>execFileSync('ssh',['-o','BatchMode=yes','-o','ConnectTimeout=10','dmoir@100.84.14.87',command],{input,encoding:'utf8',timeout:60000,maxBuffer:32*1024*1024});
const sql=`BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
COPY (WITH libs AS (SELECT jsonb_array_elements(payload->'libraries') AS l FROM nas_state WHERE id=1)
SELECT json_build_object('library',l->>'name','libraryId',i.library_id,'fileId',i.file_id,'name',i.metadata->>'name','bytes',i.metadata->>'size','md5',i.metadata->>'md5Checksum')
FROM nas_index_items i JOIN nas_index_current c ON c.scan_id=i.scan_id AND c.library_id=i.library_id JOIN libs ON l->>'id'=i.library_id) TO STDOUT;
COMMIT;`;
const psql='docker exec -i moir-nas-acer-nas-db-1 psql -X -q -U nas_demo -d nas_demo -At -v ON_ERROR_STOP=1';
const rows=ssh(psql,sql).trim().split('\n').filter(Boolean).map(line=>JSON.parse(line));
const sources=new Map();let ambiguous=0,unsupported=0;
for(const [library,root] of [['NES','/exports/NES'],['SNES','/snes/SNES'],['Genesis','/genesis/Genesis']]){
 const files=ssh(`docker exec moir-nas-acer-nes-samba-1 find ${root} -type f -print`).trim().split('\n').filter(Boolean);
 const indexed=rows.filter(r=>r.library===library);const names=new Map();
 for(const r of indexed)names.set(r.name,[...(names.get(r.name)||[]),r]);
 for(const file of files){
  const path=file.slice(root.length+1),matches=names.get(path.split('/').at(-1))||[];
  if(matches.length!==1){ambiguous++;continue;}const r=matches[0];
  try{const source=validateSource({artifactId:importId(owner,'artifacts',legacyAlias(r.libraryId,r.fileId)),share:library,path,byteSize:Number(r.bytes),md5:r.md5});
   if(sources.has(source.artifactId))throw Error('Ambiguous physical location');sources.set(source.artifactId,source);
  }catch{unsupported++;}
 }
}
const prepared=ssh(psql,`BEGIN READ ONLY; COPY (SELECT json_build_object('libraryId',library_id,'fileId',file_id,'path',path,'bytes',file->>'size','md5',file->>'md5Checksum','sha256',sha256) FROM nas_demand_jobs WHERE status='completed' AND path LIKE 'available/%') TO STDOUT; COMMIT;`).trim().split('\n').filter(Boolean).map(line=>JSON.parse(line));
for(const r of prepared){try{const source=validateSource({artifactId:importId(owner,'artifacts',legacyAlias(r.libraryId,r.fileId)),share:'Descargas',path:r.path.slice('available/'.length),byteSize:Number(r.bytes),...(/^[a-f0-9]{64}$/.test(r.sha256)?{sha256:r.sha256}:{md5:r.md5})});sources.set(source.artifactId,source);}catch{unsupported++;}}
await writeFile('.local/nas-sources.json',JSON.stringify([...sources.values()],null,2),{mode:0o600});
const report={at:new Date().toISOString(),sources:sources.size,ambiguous,unsupported,sourceWrites:0};
await writeFile('.local/nas-sources-report.json',JSON.stringify(report,null,2),{mode:0o600});console.log(JSON.stringify(report));
