import {readFile,writeFile} from 'node:fs/promises';
import {exactCover,createCoverMatcher} from './lib/missing-covers.mjs';
const plan=JSON.parse(await readFile('.local/nas-import-plan.json','utf8')),manifest=JSON.parse(await readFile('.local/catalog-media/manifest.json','utf8')),covered=new Set(manifest.items.map(c=>c.alias));const rows=[];
for(const [name,key,repo]of [['NES','nes','Nintendo_-_Nintendo_Entertainment_System'],['SNES','snes','Nintendo_-_Super_Nintendo_Entertainment_System'],['GameCube','gc','Nintendo_-_GameCube'],['Wii','wii','Nintendo_-_Wii']]){
 const index=JSON.parse(await readFile('.local/provider-indices/'+repo+'.json','utf8')),entries=index.tree.filter(e=>e.mode==='100644'&&e.type==='blob'&&/^Named_Boxarts\/[^/]+\.png$/i.test(e.path)&&e.size<8388608),match=createCoverMatcher(entries),all=plan.candidates.filter(c=>c.platformCandidate===name),pending=all.filter(c=>!covered.has(c.legacyId));
 const matched=pending.map(c=>({c,m:match(c.filename,c.format,key)})).filter(x=>x.m);
 rows.push({name,total:all.length,covered:all.length-pending.length,eligibleNew:matched.length,pendingWithoutMatch:pending.length-matched.length,samples:matched.slice(0,4).map(({c,m})=>({filename:c.filename,cover:m.entry.path,evidence:m.evidence,referenceOnly:m.referenceOnly}))});
}
const report={at:new Date().toISOString(),romsRead:0,rows};await writeFile('.local/logs/cover-matching-audit.json',JSON.stringify(report,null,2),{mode:0o600});console.log(JSON.stringify(report));
