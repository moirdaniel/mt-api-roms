import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {importId} from '../dist/adapters/nas-import.js';
import {legacyAlias} from '../dist/domain.js';
import {switchRole} from '../dist/catalog/organization.js';
const rows=JSON.parse(await readFile('.local/nas-real.json','utf8')),owner='00000000-0000-4000-8000-000000000001',layout=[];
for(const r of rows){if(r.library!=='Nintendo Switch')continue;const parts=r.path.replaceAll('\\','/').split('/');if(parts.length<3)continue;const folder=parts.at(-2),parent=parts.slice(0,-1).join('/');layout.push({artifactId:importId(owner,'artifacts',legacyAlias(r.libraryId,r.fileId)),folder,group:createHash('sha256').update(JSON.stringify([r.libraryId,parent])).digest('hex'),role:switchRole(r.name),evidence:'filename'});}
await writeFile('.local/catalog-media/layout.json',JSON.stringify(layout,null,2),{mode:0o600});console.log(JSON.stringify({files:layout.length,folders:new Set(layout.map(x=>x.group)).size,romsRead:0}));
