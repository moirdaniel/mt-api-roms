import {spawn,execFileSync} from 'node:child_process';
import {pipeline} from 'node:stream/promises';
import {readFile,writeFile} from 'node:fs/promises';
const host='dmoir@100.84.14.87',code='/home/dmoir/apiroms-server',data='/home/dmoir/apiroms-data';
const sshArgs=['-o','BatchMode=yes','-o','ConnectTimeout=12',host];
function remote(command){return execFileSync('ssh',[...sshArgs,Array.isArray(command)?command.join('\n'):command],{encoding:'utf8',maxBuffer:4*1024*1024,timeout:600000});}
function local(args){return execFileSync('docker',args,{encoding:'utf8',timeout:180000,maxBuffer:1024*1024});}
async function copy(exe,args,command){
 const source=spawn(exe,args,{stdio:['ignore','pipe','pipe']}),target=spawn('ssh',[...sshArgs,command],{stdio:['pipe','pipe','pipe']});
 source.stderr.resume();target.stderr.resume();target.stdout.resume();
 const done=child=>new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',c=>c===0?resolve():reject(Error('Migration stream failed')));});
 await Promise.all([pipeline(source.stdout,target.stdin),done(source),done(target)]);
}
const key=(await readFile('.local/api-device-key','utf8')).trim();
const response=await fetch('http://127.0.0.1:18861/api/v1/downloads',{headers:{Authorization:'Bearer '+key}});if(!response.ok)throw Error('Local download audit failed');
if((await response.json()).items.some(j=>['queued','downloading','verifying'].includes(j.state)))throw Error('Active downloads: migration not started');
console.log(remote([`test ! -e ${code}/.migration-complete || exit 12`,'umask 077',`mkdir -p ${code} ${data}/secrets ${data}/mongo ${data}/downloads ${data}/backups ${data}/logs`,`chmod 700 ${code} ${data} ${data}/secrets ${data}/backups`,`df -h ${data}`]));
console.log('Copying source code, preserving local checkout');
await copy('tar',['-cf','-','Dockerfile','.dockerignore','package.json','package-lock.json','tsconfig.json','compose.server.yml','src','web','test','deploy','scripts'],`tar -xf - -C ${code}`);
console.log('Copying private configuration and media, no ROM sources read');
const secrets=['mongo-root-user','mongo-root-password','mongo-app-password','mongo-uri','api-admin-key','api-device-key','nas-sources.json','console-sources.json','gdrive-sources.json'];
await copy('tar',['-C','.local','-cf','-',...secrets],`tar -xf - -C ${data}/secrets && chmod 600 ${data}/secrets/* && chmod 644 ${data}/secrets/mongo-root-user ${data}/secrets/mongo-root-password ${data}/secrets/mongo-app-password`);
await copy('tar',['-C','.local','-cf','-','catalog-media','rclone'],`tar -xf - -C ${data} && chmod -R go-rwx ${data}/catalog-media ${data}/rclone`);
console.log('Building isolated server and initializing its database');
console.log(remote([`cd ${code}`,'docker compose -f compose.server.yml build api','docker compose -f compose.server.yml up -d --wait mongo']));
console.log('Copying verified local cache and freezing local API for snapshot');
await copy('docker',['compose','-p','apiroms-lab','exec','-T','api','tar','-C','/downloads','-cf','-','.'],`tar -xf - -C ${data}/downloads`);
local(['compose','-p','apiroms-lab','stop','api']);
try{
 const dump='exec mongodump --archive --gzip --db apiroms_lab --authenticationDatabase admin --username "$(cat /run/secrets/mongo_root_user)" --password "$(cat /run/secrets/mongo_root_password)"';
 await copy('docker',['compose','-p','apiroms-lab','exec','-T','mongo','sh','-c',dump],`dd of=${data}/backups/migration.archive.gz status=none`);
 console.log('Restoring catalog with original identifiers');
 const restore='docker compose -f compose.server.yml exec -T mongo sh -c \'exec mongorestore --archive=/backups/migration.archive.gz --gzip --nsInclude="apiroms_lab.*" --authenticationDatabase admin --username "$(cat /run/secrets/mongo_root_user)" --password "$(cat /run/secrets/mongo_root_password)"\'';
 console.log(remote([`cd ${code}`,restore,'docker compose -f compose.server.yml up -d --wait api']));
 const r=await fetch('http://100.84.14.87:18861/api/v1/catalog/summary',{headers:{Authorization:'Bearer '+key}});if(!r.ok)throw Error('Remote API failed');const summary=await r.json();if(summary.total!==12594||summary.platforms.length!==44)throw Error('Catalog counts differ');
 await writeFile('.local/acer-migration.json',JSON.stringify({at:new Date().toISOString(),host,code,data,total:summary.total,covered:summary.covered,described:summary.described,localFilesRetained:true},null,2));
 console.log(JSON.stringify({remoteReady:true,total:summary.total,covered:summary.covered,described:summary.described,localFilesRetained:true}));
}catch(error){local(['compose','-p','apiroms-lab','up','-d','api']);throw error;}
