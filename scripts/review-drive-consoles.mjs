import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const run=promisify(execFile);
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Run on Acer only');
async function list(id,files=false){
 if(!/^[A-Za-z0-9_-]+$/.test(id))throw Error('Invalid folder identifier');
 const args=['exec','apiroms-server-api-1','rclone','lsjson','cloud:',files?'--files-only':'--dirs-only',...(files?['--recursive']:[]),'--drive-root-folder-id',id,'--drive-scope','drive.readonly','--drive-skip-shortcuts','--drive-skip-gdocs','--config','/private/rclone/rclone.conf','--tpslimit','2','--checkers','1','--retries','1','--low-level-retries','1','--contimeout','15s','--timeout','60s'];
 try{const {stdout}=await run('docker',args,{timeout:180000,maxBuffer:24*1024*1024});const rows=JSON.parse(stdout);if(!Array.isArray(rows)||rows.length>100000)throw Error();return rows;}catch{throw Error('Read-only Drive listing failed');}
}
const root=await list('root'),emulation=root.find(x=>/^emulation$/i.test(x.Name));if(!emulation)throw Error('Emulation folder not found');
const children=await list(emulation.ID),roms=children.find(x=>/^roms$/i.test(x.Name));if(!roms)throw Error('ROMs folder not found');
const groups=await list(roms.ID),config=JSON.parse(await readFile('.local/secrets/console-sources.json','utf8')).consoles;
const plan=JSON.parse(await readFile('.local/nas-import-plan.json','utf8'));
const normalize=value=>{const key=value.toLowerCase().replace(/[^a-z0-9]/g,'');return ({gba:'gameboyadvanced',gameboyadvance:'gameboyadvanced',gb:'gameboy',gbc:'gameboycolor',gc:'gamecube',n64:'nintendo64',nds:'nds',ds:'nds','3ds':'n3ds',ps1:'playstation',psx:'playstation',ps2:'playstation2',ps3:'playstation3',psp:'psp',switch:'nintendoswitch',switch2:'nintendoswitch2'})[key]??key;};
const known=new Set(plan.candidates.map(c=>normalize(c.platformCandidate))),configured=new Set(config.flatMap(c=>c.roots.map(r=>r.rootFolderId))),folders=[];
for(const group of groups){for(const folder of await list(group.ID)){
 const present=known.has(normalize(folder.Name)),enabled=configured.has(folder.ID),row={path:'Emulation/ROMs/'+group.Name+'/'+folder.Name,name:folder.Name,configured:enabled,inExistingSnapshot:present};
 if(!present&&!enabled){const files=await list(folder.ID,true),formats={};let bytes=0;for(const f of files){const extension=f.Name?.includes('.')?f.Name.split('.').at(-1).toLowerCase():'no-extension';formats[extension]=(formats[extension]??0)+1;bytes+=Math.max(0,Number(f.Size)||0);}Object.assign(row,{files:files.length,bytes,formats,samples:files.slice(0,5).map(f=>f.Path)});}
 folders.push(row);console.log(JSON.stringify({folder:row.path,newCandidate:!present&&!enabled,files:row.files??null}));
}}
const report={at:new Date().toISOString(),readOnly:true,imported:false,folders,newCandidates:folders.filter(x=>!x.inExistingSnapshot&&!x.configured)};
await mkdir('.local/reviews',{recursive:true,mode:0o700});await writeFile('.local/reviews/drive-consoles-before-import.json',JSON.stringify(report,null,2),{mode:0o600});console.log(JSON.stringify({summary:true,totalFolders:folders.length,newCandidates:report.newCandidates}));
