import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
const cwd='/home/dmoir/apiroms-server',root='/home/dmoir/apiroms-data';
if(process.cwd()!==cwd)throw Error('This task only runs on Acer');
const run=(command,args,quiet=false)=>new Promise((resolve,reject)=>{const p=spawn(command,args,{stdio:quiet?['ignore','ignore','ignore']:'inherit',shell:false});p.once('error',reject);p.once('close',code=>resolve(code));});
const code=await run('docker',['compose','-f','compose.server.yml','-f','compose.discovery.yml','run','--rm','--no-deps','-T','--name','apiroms-drive-discovery','-v',root+':/scan-data','-e','DISCOVERY_DATA_ROOT=/scan-data','api','node','dist/discover-drive-cli.js']);
if(code!==0)process.exitCode=1;
else{
 const m=JSON.parse(await readFile(root+'/catalog-media/metadata.json','utf8'));
 if(m.progress?.phase!=='paused'&&await run('systemctl',['--user','is-active','--quiet','apiroms-catalog-queue.service'],true)!==0)await run('systemctl',['--user','start','apiroms-catalog-queue.service']);
}
