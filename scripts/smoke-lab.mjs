import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const base='http://127.0.0.1:18861';
const device=(await readFile(new URL('../.local/api-device-key',import.meta.url),'utf8')).trim();
for(const path of ['/health/live','/health/ready','/docs/','/openapi.json']){
  const response=await fetch(base+path);assert.equal(response.status,200,path);await response.arrayBuffer();
}
assert.equal((await fetch(base+'/api/v1/games')).status,401);
const catalog=await fetch(base+'/api/v1/games',{headers:{Authorization:'Bearer '+device}});assert.equal(catalog.status,200);const page=await catalog.json();
const config=JSON.parse(execFileSync('docker',['compose','-p','apiroms-lab','config','--format','json'],{encoding:'utf8'}));
assert.equal(config.services.mongo.ports,undefined);
assert.ok(config.services.api.ports.every(p=>p.host_ip==='127.0.0.1'));
const forbidden=JSON.stringify(config).match(/AuroraCloudGamer|\/mnt\/data|moir-nas-acer|100\.84\.14\.87|192\.168\.1\.170/);
assert.equal(forbidden,null);
const report={at:new Date().toISOString(),base,catalogItems:page.items.length,mongoHostPort:false,apiLoopbackOnly:true,productionMounts:false};
await writeFile(new URL('../.local/smoke.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify(report));
