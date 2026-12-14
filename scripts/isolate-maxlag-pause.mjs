import {readFile,writeFile,rename,copyFile,access} from 'node:fs/promises';
import {constants} from 'node:fs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
for(const path of ['.local/catalog-enrichment.lock','.local/catalog-enrichment-controller.lock'])try{await access(path);throw Error('Worker is active');}catch(e){if(e.code!=='ENOENT')throw e;}
const file='.local/catalog-media/metadata.json',data=JSON.parse(await readFile(file,'utf8')),cooldown=JSON.parse(await readFile('.local/provider-cache/wikimedia-cooldown.json','utf8'));
if(data.progress?.phase!=='paused'||data.progress.problem!=='provider_rate_limit'||cooldown.apiCode!=='maxlag')throw Error('Unexpected pause; manual inspection required');
for(const [source,target]of [[file,'.local/backups/metadata-before-task-isolation.json'],['.local/catalog-media/manifest.json','.local/backups/covers-before-task-isolation.json']])try{await copyFile(source,target,constants.COPYFILE_EXCL);}catch(e){if(e.code!=='EEXIST')throw e;}
data.taskPauses??={};data.taskPauses.descriptions={problem:'provider_rate_limit',apiCode:'maxlag',nextAttemptAt:cooldown.nextAttemptAt,updatedAt:new Date().toISOString()};
await writeFile(file+'.isolate-next',JSON.stringify(data),{mode:0o600});await rename(file+'.isolate-next',file);console.log('Wikidata pause retained; covers can continue');
