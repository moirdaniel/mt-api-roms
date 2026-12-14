import {readFile} from 'node:fs/promises';
import {spawn,execFileSync} from 'node:child_process';
const base=process.env.APIROMS_BASE_URL??'http://100.84.14.87:18861';
if(!['http://127.0.0.1:18861','http://100.84.14.87:18861'].includes(base))throw Error('Untrusted catalog destination');
let grant;
if(base==='http://100.84.14.87:18861'){
 const code='const fs=require("node:fs");const key=fs.readFileSync("/run/secrets/api_device_key","utf8").trim();fetch("http://127.0.0.1:8080/api/v1/catalog/access",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:"{}"}).then(async r=>{if(!r.ok)throw Error("Access unavailable");console.log(JSON.stringify(await r.json()));}).catch(()=>process.exitCode=1);';
 grant=JSON.parse(execFileSync('ssh',['-o','BatchMode=yes','-o','ConnectTimeout=12','dmoir@100.84.14.87',"cd /home/dmoir/apiroms-server && docker compose -f compose.server.yml exec -T api node -e '"+code+"'"],{encoding:'utf8',timeout:30000,stdio:['ignore','pipe','pipe']}));
}else{
 const key=(await readFile(new URL('../.local/api-device-key',import.meta.url),'utf8')).trim();
 const r=await fetch(base+'/api/v1/catalog/access',{method:'POST',headers:{Authorization:'Bearer '+key,Origin:base,'Content-Type':'application/json'},body:'{}'});
 if(!r.ok)throw Error('Catalog access unavailable');grant=await r.json();
}
const {url}=grant;
if(!/^\/catalog\/enter\/[a-f0-9]{64}$/.test(url))throw Error('Unexpected access URL');
if(process.platform==='win32')spawn('powershell.exe',['-NoProfile','-Command',`Start-Process '${base+url}'`],{windowsHide:true,stdio:'ignore'});
else spawn('xdg-open',[base+url],{stdio:'ignore'});
console.log('Catálogo abierto; clave privada no mostrada.');
