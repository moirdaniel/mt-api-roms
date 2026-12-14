import test from 'node:test';import assert from 'node:assert/strict';
import {canonicalRomTitle,groupCatalogRows} from '../src/catalog/grouping.js';
const row=(id:string,label:string,name='NES',kind='original')=>({_id:id,label,format:'zip',p:{_id:name,name},g:{title:label},v:{kind}});
test('automatic display titles preserve group identities and manual title priority',()=>{
 const rows=[row('1','digdug.zip','FbNEO')],before=JSON.stringify(rows),base=groupCatalogRows(rows);
 const titles=new Map([['1','Dig Dug']]);const automatic=groupCatalogRows(rows,[],titles);
 assert.equal(automatic[0].title,'Dig Dug');assert.equal(automatic[0].id,base[0].id);assert.equal(JSON.stringify(rows),before);
 assert.equal(groupCatalogRows(rows,[{_id:'edit',version:1,artifactId:'1',displayTitle:'Mi titulo'}],titles)[0].title,'Mi titulo');
 assert.deepEqual(groupCatalogRows(rows,[],new Map()),base);
});
test('regional alternatives and revisions share a reversible group without changing IDs',()=>{
 const rows=[row('1','Game (USA).zip'),row('2','Game (Europe) (En,Es).zip'),row('3','Game 2 (USA).zip'),row('4','Game [hack].zip'),row('5','Game (USA).zip','SNES')];
 const groups=groupCatalogRows(rows);assert.equal(groups.length,4);assert.deepEqual(groups.find(g=>g.members.length===2)?.members.map(r=>r._id),['1','2']);assert.equal(rows[0].label,'Game (USA).zip');
 assert.equal(canonicalRomTitle('Game (Rev 1).zip','zip'),'Game');assert.equal(canonicalRomTitle('Game [Unverified patch].zip','zip'),null);
 assert.equal(groupCatalogRows([row('1','Game (Disc 1).zip'),row('2','Game (Disc 2).zip')]).length,1);
});
test('manual separation, merge, editorial fields and platform boundaries are respected',()=>{
 const rows=[row('1','A.zip'),row('2','B.zip'),row('3','A.zip','SNES')];
 const edit={_id:'e',version:1,artifactId:'1',groupWithArtifactId:'2',displayTitle:'My title'};
 const groups=groupCatalogRows(rows,[edit]);assert.equal(groups.length,2);assert.equal(groups.find(g=>g.members.length===2)?.title,'My title');
 assert.equal(groupCatalogRows(rows,[{...edit,groupWithArtifactId:'3'}]).length,2);
 assert.equal(groupCatalogRows([row('1','A (USA).zip'),row('2','A (Europe).zip')],[{...edit,separate:true}]).length,2);
 assert.equal(groupCatalogRows([row('1','A.zip','NES','mod'),row('2','A.zip')]).length,2);
});

test('cross-platform unions are explicit, reversible and preserve automatic regional groups',()=>{
 const rows=[row('1','Aladdin (USA).zip'),row('2','Aladdin (Europe).zip'),row('3','Aladdin (USA).zip','SNES'),row('4','Aladdin (USA).zip','GBA')];
 const before=JSON.stringify(rows),original=groupCatalogRows(rows),link={_id:'link',version:1,artifactId:'1',groupWithArtifactId:'3'};
 assert.equal(original.length,3);
 const joined=groupCatalogRows(rows,[link]);assert.equal(joined.length,2);assert.equal(joined.find(g=>g.members.length===3)?.members.length,3);
 assert.deepEqual(groupCatalogRows(rows,[{...link,groupWithArtifactId:null}]),original);
 assert.equal(groupCatalogRows(rows,[{...link,separate:true}]).length,4);
 assert.equal(groupCatalogRows(rows,[link,{_id:'b',version:1,artifactId:'3',groupWithArtifactId:'4'}]).length,1);
 assert.equal(groupCatalogRows(rows,[link,{_id:'b',version:1,artifactId:'3',groupWithArtifactId:'1'}]).length,2);
 assert.equal(groupCatalogRows(rows,[{...link,groupWithArtifactId:'missing'}]).length,3);
 assert.equal(JSON.stringify(rows),before);
});
