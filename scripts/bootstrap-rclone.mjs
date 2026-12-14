import {execFileSync} from 'node:child_process';
import {mkdir,writeFile,access} from 'node:fs/promises';
const root=new URL('../.local/rclone/',import.meta.url);await mkdir(root,{recursive:true,mode:0o700});
const target=new URL('rclone.conf',root);
try{await access(target);throw Error('Private config already exists; refusing to overwrite');}catch(e){if(e.code!=='ENOENT')throw e;}
// Capture privately; never forward credentials or command output to the terminal.
let config;try{config=execFileSync('ssh',['-o','BatchMode=yes','-o','ConnectTimeout=10','dmoir@100.84.14.87','docker exec moir-nas-acer-nes-samba-1 cat /block-secrets/ps2.conf'],{encoding:'utf8',timeout:30000});}catch{throw Error('Cannot privately read existing Drive-only configuration');}
const sections=[...config.matchAll(/^\[([A-Za-z0-9_-]+)\]\s*$/gm)].map(m=>m[1]);
if(sections.length!==1||!/^type\s*=\s*drive\s*$/m.test(config))throw Error('Expected one Drive-only configuration');
await writeFile(target,config,{flag:'wx',mode:0o600});
console.log(JSON.stringify({privateConfigCreated:true,remoteName:sections[0],credentialsPrinted:false,sourceWrites:0}));
