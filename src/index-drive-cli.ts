import {readFile,stat} from 'node:fs/promises';
import {parseConsoleSources,planDriveSources} from './downloads/drive-sources.js';
import {driveListing} from './downloads/rclone-reader.js';
const pathsFile=process.env.CONSOLE_SOURCES_FILE,configFile=process.env.RCLONE_CONFIG_FILE,snapshotFile=process.argv[2];
if(!pathsFile||!configFile||!snapshotFile||(await stat(snapshotFile)).size>32*1024*1024||(await stat(pathsFile)).size>65536)throw Error('Expected bounded private configuration and metadata snapshot');
const settings=parseConsoleSources(JSON.parse(await readFile(pathsFile,'utf8'))),snapshot=JSON.parse(await readFile(snapshotFile,'utf8'));
const sources=[];const consoles: {key:string;listed:number;sources:number;skipped:number}[]=[];let skipped=0,scanned=0;
for(const consoleConfig of settings.consoles.filter(c=>c.enabled))for(const root of consoleConfig.roots){
 const files=await driveListing(root,configFile);const plan=planDriveSources(consoleConfig,root,files,snapshot,process.env.OWNER_ID??'00000000-0000-4000-8000-000000000001');
 let row=consoles.find(r=>r.key===consoleConfig.key);if(!row){row={key:consoleConfig.key,listed:0,sources:0,skipped:0};consoles.push(row);}row.listed+=files.length;row.sources+=plan.sources.length;row.skipped+=plan.skipped;
 if(sources.length+plan.sources.length>25000)throw Error('Index limit of 25000 locations exceeded; enable fewer consoles per stage');
 sources.push(...plan.sources);skipped+=plan.skipped;scanned++;
}
const unique=[...new Map(sources.map(s=>[JSON.stringify(s),s])).values()];
console.log(JSON.stringify({version:1,sources:unique,report:{enabledConsoles:settings.consoles.filter(c=>c.enabled).map(c=>c.key),consoles,rootsScanned:scanned,sources:unique.length,skipped,remoteWrites:0}}));
