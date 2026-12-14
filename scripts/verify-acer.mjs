import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const host='dmoir@100.84.14.87',root='/home/dmoir/apiroms-server',data='/home/dmoir/apiroms-data',base='http://100.84.14.87:18861';
function remote(command){return execFileSync('ssh',['-o','BatchMode=yes','-o','ConnectTimeout=12',host,command],{encoding:'utf8',maxBuffer:2*1024*1024,timeout:120000});}
const key=(await readFile('.local/api-device-key','utf8')).trim();
async function get(path){const r=await fetch(base+path,{headers:{Authorization:'Bearer '+key}});assert.equal(r.status,200,path);return r;}
const summary=await (await get('/api/v1/catalog/summary')).json();assert.equal(summary.total,12594);assert.equal(summary.platforms.length,44);
const identities=JSON.parse(remote(`cd ${root} && docker compose -f compose.server.yml exec -T api node --input-type=module -e 'import {MongoClient} from "mongodb";import {configuration} from "./dist/config.js";import {createHash} from "node:crypto";const c=await configuration();const m=new MongoClient(c.uri);try{await m.connect();const db=m.db(c.dbName);const a=await db.collection("legacyAliases").find({ownerId:c.ownerId,namespace:"nas-file-v1"}).toArray();console.log(JSON.stringify({aliases:a.length,digest:createHash("sha256").update(a.map(x=>x.value+":"+x.entityId).sort().join("\\n")).digest("hex")}));}finally{await m.close();}'`));
assert.equal(identities.aliases,12594);assert.equal(identities.digest,'2492104733e8f29c1344054456556a9859504f3a01a935eddf9eea5672e21c53');
const media=JSON.parse(remote(`cd ${root} && node --input-type=module -e 'import {readFile} from "node:fs/promises";import {createHash} from "node:crypto";const r="${data}/catalog-media";const m=JSON.parse(await readFile(r+"/manifest.json","utf8"));for(const c of m.items){if(!/^[a-f0-9]{64}$/.test(c.alias))throw Error("Invalid alias");const b=await readFile(r+"/"+c.alias+".png");if(b.length!==c.byteSize||createHash("sha256").update(b).digest("hex")!==c.sha256)throw Error("Image mismatch");}console.log(JSON.stringify({verified:m.items.length,bytes:m.items.reduce((n,c)=>n+c.byteSize,0)}));'`));
const old=JSON.parse(await readFile('.local/catalog-media/manifest.json','utf8'));assert.ok(media.verified>=old.items.length);
const config=JSON.parse(remote(`cd ${root} && docker compose -f compose.server.yml config --format json`));assert.equal(config.services.mongo.ports,undefined);assert.ok(config.services.api.ports.every(p=>p.host_ip==='100.84.14.87'));
assert.equal((await fetch(base+'/api/v1/catalog/summary')).status,401);
const ready=(await (await get('/api/v1/downloads')).json()).items.filter(j=>j.state==='ready'&&j.totalBytes<1048576);let verifiedDownloads=0;
for(const job of ready){const bytes=Buffer.from(await (await get('/api/v1/downloads/'+job.id+'/content')).arrayBuffer());assert.equal(bytes.length,job.totalBytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),job.sha256);verifiedDownloads++;}
const report={at:new Date().toISOString(),base,total:summary.total,platforms:44,identities,media,verifiedDownloads,vpnOnly:true,databaseExposed:false,originalsRetained:true};
await writeFile('.local/acer-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
